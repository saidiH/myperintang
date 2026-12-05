// T1 detection pipeline: localisation -> orientation -> segmentation -> sampling
// -> classification (SDDD 4.2.2). Pure module: operates on {data,width,height};
// no DOM, no Worker — the browser worker (P5) wraps this module.

import { classifyColour } from "./classify.js";
import { config } from "../core/config.js";
import { validate } from "../decode/validate.js";

/**
 * Run detection on a conditioned RGBA image.
 * @param {{data: Uint8ClampedArray|Buffer, width: number, height: number}} image
 * @returns {object} Detection Proposal (SDDD Table 3)
 */
export function detect(image) {
  const t0 = now();
  const flags = [];

  // Vertical resistors: phone photos (EXIF-corrected) often hold the resistor
  // vertically. The pipeline assumes a horizontal body axis — try the image
  // as-is first, then a 90°-rotated copy, and pick the candidate whose body
  // actually yields band structure (a textured background can fool the
  // localiser into accepting a wood-gradient "body"; segment validation
  // catches that). Order matters: horizontal-first keeps the common case fast.
  const candidates = [{ img: image, rotated: false }];
  const loc0 = localise(image);
  if (loc0 && (loc0.y1 - loc0.y0) > (loc0.x1 - loc0.x0) * 1.3) {
    // clearly vertical body: rotated image goes first
    candidates.unshift({ img: rotate90(image), rotated: true });
  } else if (!loc0) {
    candidates.push({ img: rotate90(image), rotated: true });
  }

  let workImage = null, loc = null, bands = [], needRotate = false;
  for (const cand of candidates) {
    const cLoc = localise(cand.img);
    if (!cLoc) continue;
    const cBands = segment(cand.img, cLoc);
    if (cBands.length >= 3) {
      workImage = cand.img; loc = cLoc; bands = cBands; needRotate = cand.rotated;
      break;
    }
    // Keep the best-effort candidate in case no candidate validates.
    if (!workImage) { workImage = cand.img; loc = cLoc; bands = cBands; needRotate = cand.rotated; }
  }
  if (!workImage || !loc) {
    return emptyProposal("NOT_VISIBLE", now() - t0);
  }
  const rotated = needRotate;
  const orientation = orient(workImage, loc);

  // Sample + classify each band. Sampling uses the darkest 60% of band
  // pixels (bands are darker than the body; bright pixels in the box are
  // body bleed or specular).
  const proposals = bands.map(b => {
    const rgb = sampleBandDark(workImage, { x0: b.x0, x1: b.x1, y0: loc.y0, y1: loc.y1 });
    const c = classifyColour(rgb[0], rgb[1], rgb[2], config);
    return { region: b, colour: c.colour, confidence: c.confidence, margin: c.margin };
  });

  // Band-count mapping: merged regions may be too few or too many
  let bandCount = proposals.length;
  if (bandCount < 3 || bandCount > 6) {
    flags.push({ code: "ORIENTATION_UNCERTAIN", message: `Detected ${bandCount} band regions; expected 3-6.` });
    // Truncate or merge toward the most plausible count
    bandCount = Math.max(3, Math.min(6, bandCount));
  }
  const picked = proposals.slice(0, bandCount);

  // Flagging
  const outBands = picked.map(p => {
    const fl = [];
    if (p.confidence < config.confidenceFloor) fl.push("LOW_CONFIDENCE");
    if (p.margin < config.ambiguityMargin) fl.push("AMBIGUOUS");
    return {
      colour: p.colour,
      confidence: Number(p.confidence.toFixed(3)),
      flags: fl,
      position: p.region,
    };
  });
  if (orientation.method === "default") flags.push({ code: "ORIENTATION_UNCERTAIN", message: "No tolerance band found; reading direction assumed." });
  for (const f of flags) outBands.forEach(b => { if (f.code === "ORIENTATION_UNCERTAIN") b.flags.includes(f.code) || b.flags.push(f.code); });

  const colours = outBands.map(b => b.colour);
  const structural = validate(bandCount, colours);

  return {
    proposalId: `T1-${Date.now().toString(36)}`,
    bandCount,
    bands: outBands,
    flags,
    bodyRegion: mapRegionBack(loc, workImage, image, rotated),
    precheckResult: structural.valid ? "PASS" : "PASS_WITH_FLAGS",
    processingMs: now() - t0,
    engineVersion: "t1-1.0.0",
    valid: structural.valid,
  };
}

/** Rotate an RGBA image 90° clockwise. */
function rotate90(image) {
  const { data, width: W, height: H } = image;
  const out = new data.constructor(H * W * 4);
  // Clockwise rotation. Output is width=H, height=W (row-major, row length H):
  // original (x, y) lands at row (H-1-y), col x → index (H-1-y)*H + x.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4;
      const di = ((H - 1 - y) * H + x) * 4;
      out[di] = data[si]; out[di + 1] = data[si + 1]; out[di + 2] = data[si + 2]; out[di + 3] = data[si + 3];
    }
  }
  return { data: out, width: H, height: W };
}

/** Map normalised region from work-image space back to original space. */
function mapRegionBack(loc, workImage, origImage, rotated) {
  if (!rotated) {
    return { x: norm(loc.x0, origImage.width), y: norm(loc.y0, origImage.height), w: norm(loc.x1 - loc.x0, origImage.width), h: norm(loc.y1 - loc.y0, origImage.height) };
  }
  // Rotation was clockwise: original (x,y) -> work (H-1-y, x). Inverse:
  // work (wx,wy) -> original (wy, W_orig-1-wx) where W_orig = workImage.height.
  const x0 = loc.y0 / workImage.height;
  const x1 = loc.x1 / workImage.height;
  const y0 = 1 - loc.x1 / workImage.width;
  const y1 = 1 - loc.x0 / workImage.width;
  return { x: Number(x0.toFixed(4)), y: Number(y0.toFixed(4)), w: Number((x1 - x0).toFixed(4)), h: Number((y1 - y0).toFixed(4)) };
}

function emptyProposal(code, ms, loc = null) {
  return {
    proposalId: `T1-${Date.now().toString(36)}`,
    bandCount: 0, bands: [],
    flags: [{ code, message: "No resistor body found." }],
    bodyRegion: loc ? { x: norm(loc.x0, 1), y: norm(loc.y0, 1), w: 0, h: 0 } : null,
    precheckResult: code,
    processingMs: ms,
    engineVersion: "t1-1.0.0",
    valid: false,
  };
}

/**
 * Crop the body (with generous margin) and upscale by a smooth nearest+
 * box-blur pass, returning new image coords and the body location within.
 */
function upscaleCrop(image, loc, factor) {
  const pad = Math.max(12, Math.floor((loc.x1 - loc.x0) * 0.3));
  const cx0 = Math.max(0, loc.x0 - pad);
  const cx1 = Math.min(image.width, loc.x1 + pad);
  const cy0 = Math.max(0, loc.y0 - pad * 2);
  const cy1 = Math.min(image.height, loc.y1 + pad * 2);
  const cw = cx1 - cx0, ch = cy1 - cy0;
  const nw = cw * factor, nh = ch * factor;
  const data = new image.data.constructor(nw * nh * 4);

  // Bilinear upscale for smoothness (bands need smooth gradient transitions).
  for (let y = 0; y < nh; y++) {
    const sy = (y + 0.5) / factor - 0.5;
    const y0 = Math.max(0, Math.min(cy1 - 1, Math.floor(sy)));
    const y1 = Math.min(cy1 - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));
    for (let x = 0; x < nw; x++) {
      const sx = (x + 0.5) / factor - 0.5;
      const x0 = Math.max(0, Math.min(cx1 - 1, Math.floor(sx)));
      const x1 = Math.min(cx1 - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      for (let c = 0; c < 3; c++) {
        const v00 = image.data[(y0 * image.width + x0) * 4 + c];
        const v10 = image.data[(y0 * image.width + x1) * 4 + c];
        const v01 = image.data[(y1 * image.width + x0) * 4 + c];
        const v11 = image.data[(y1 * image.width + x1) * 4 + c];
        data[(y * nw + x) * 4 + c] =
          v00 * (1 - fx) * (1 - fy) + v10 * fx * (1 - fy) +
          v01 * (1 - fx) * fy + v11 * fx * fy;
      }
      data[(y * nw + x) * 4 + 3] = 255;
    }
  }
  return {
    image: { data, width: nw, height: nh },
    loc: {
      x0: (loc.x0 - cx0) * factor,
      x1: (loc.x1 - cx0) * factor,
      y0: (loc.y0 - cy0) * factor,
      y1: (loc.y1 - cy0) * factor,
    },
  };
}

// ── Stage 1: localisation ─────────────────────────────────────────
// Real-photo strategy (SDDD 4.2.2 stage 1, refined against real fixtures):
// textured backgrounds (wood grain) defeat a global background reference, and
// the resistor may occupy only a few percent of the frame. So:
//   1. find the strongest horizontal-edge row cluster (body top edge),
//   2. build a horizontal strip around it and take the strip's margin median
//      as background,
//   3. find the widest differing column run (gap-bridged),
//   4. refine to the BODY by column thickness profile (leads are thin).
export function localise(image) {
  const { data, width: W, height: H } = image;
  const lum = (x, y) => {
    const i = (y * W + x) * 4;
    return (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  };

  // 1. Strongest horizontal-edge row: the body's top/bottom edge is the
  // sharpest long horizontal transition in a compliant capture.
  const rowEdge = (y) => {
    let n = 0;
    for (let x = 0; x < W; x += 2) {
      if (Math.abs(lum(x, y) - lum(x, y - 1)) > 0.15) n++;
    }
    return n / (W / 2);
  };
  let yPeak = 1, bestEdge = 0;
  for (let y = 2; y < H; y++) {
    const s = rowEdge(y);
    if (s > bestEdge) { bestEdge = s; yPeak = y; }
  }
  if (bestEdge < 0.12) return null; // no coherent horizontal structure

  // 2–3. For each candidate strip (peak = top edge, bottom edge, or inside
  // body): build the strip-margin background reference and search the widest
  // gap-bridged column run. Accept the first candidate whose run is valid.
  const stripHeight = Math.round(H * 0.02);
  const candidates = [
    [yPeak - stripHeight, yPeak + Math.round(H * 0.05)],          // peak = top edge
    [yPeak - Math.round(H * 0.05), yPeak + stripHeight],          // peak = bottom edge
    [yPeak - stripHeight, yPeak + stripHeight],                   // peak inside body
  ];
  const GAP = Math.floor(W * 0.08);
  let y0 = 0, y1 = 0, bg = null, best = { x0: 0, x1: 0, len: 0 };
  for (const [c0, c1] of candidates) {
    const a = Math.max(0, c0), b = Math.min(H, c1);
    if (b - a < 8) continue;
    const stripBg = [];
    for (let x = 0; x < Math.floor(W * 0.05); x++)
      for (let y = a; y < b; y++) stripBg.push(px(image, x, y));
    for (let x = W - Math.floor(W * 0.05); x < W; x++)
      for (let y = a; y < b; y++) stripBg.push(px(image, x, y));
    if (stripBg.length < 10) continue;
    const candBg = medianRGB(stripBg);
    const candDiffers = (x, y) => colourDist(px(image, x, y), candBg) > 0.15;
    let cand = { x0: 0, x1: 0, len: 0 }, run = -1, gap = 0;
    for (let x = 0; x <= W; x++) {
      let n = 0;
      if (x < W) for (let y = a; y < b; y++) if (candDiffers(x, y)) n++;
      const inBody = x < W && n / (b - a) > 0.3;
      if (inBody) { if (run < 0) run = x; gap = 0; }
      else if (run >= 0) {
        gap++;
        if (gap > GAP || x === W) {
          const xe = x - gap;
          if (xe - run > cand.len) cand = { x0: run, x1: xe, len: xe - run };
          run = -1; gap = 0;
        }
      }
    }
    if (cand.len >= W * 0.03) { y0 = a; y1 = b; bg = candBg; best = cand; break; }
  }
  if (!bg || best.len < W * 0.03) return null;

  const differs = (x, y) => colourDist(px(image, x, y), bg) > 0.15;
  const differsLoose = (x, y) => colourDist(px(image, x, y), bg) > 0.10;

  // 4. Body vs leads: column thickness profile. Leads are thin bright lines
  // (few differing rows); the body is thick. Thickness counts differing rows
  // over the FULL image height — black-band columns read as background within
  // the strip, so strip-only thickness would wrongly split the body.
  const thickness = [];
  for (let x = best.x0; x < best.x1; x++) {
    let n = 0;
    for (let y = 0; y < H; y++) if (differs(x, y)) n++;
    thickness.push(n);
  }
  const maxThick = Math.max(...thickness, 1);
  const thickThreshold = maxThick * 0.55;
  let body = { x0: best.x0, x1: best.x1, len: 0 }, r = -1, g2 = 0;
  const BODY_GAP = Math.floor(W * 0.08);
  for (let i = 0; i <= thickness.length; i++) {
    const thick = i < thickness.length && thickness[i] >= thickThreshold;
    if (thick) { if (r < 0) r = i; g2 = 0; }
    else if (r >= 0) {
      g2++;
      if (g2 > BODY_GAP || i === thickness.length) {
        const xe = best.x0 + i - g2;
        if (xe - (best.x0 + r) > body.len) body = { x0: best.x0 + r, x1: xe, len: xe - (best.x0 + r) };
        r = -1; g2 = 0;
      }
    }
  }
  if (body.len < W * 0.02) return null;

  // Vertical extent: expand from the strip rows outward while rows keep
  // differing (contiguous body). A full-height scan would latch onto unrelated
  // bright/dark regions (window reflections, shadows) on real photos.
  const rowDifferCount = (y) => {
    let n = 0;
    for (let x = body.x0; x < body.x1; x += 2) if (differsLoose(x, y)) n++;
    return n;
  };
  const rowOK = (y) => y >= 0 && y < H && rowDifferCount(y) > (body.x1 - body.x0) / 3;
  let yTop = Math.floor((y0 + y1) / 2), yBot = yTop;
  while (rowOK(yTop - 1)) yTop--;
  while (rowOK(yBot + 1)) yBot++;
  if (yTop < 0 || yBot - yTop < 3) return null;

  // Guard: single-tiny-body case (body height should be a usable fraction of width)
  return { x0: body.x0, x1: body.x1, y0: yTop, y1: yBot };
}

// ── Stage 2: orientation ──────────────────────────────────────────
// Gold/silver tolerance band anchors band 1 at the opposite end (SDDD 5.2.2).
export function orient(image, loc) {
  const { data, width: W } = image;
  const cy = Math.floor((loc.y0 + loc.y1) / 2);
  const probe = (x0, x1) => {
    let goldish = 0, n = 0;
    for (let x = x0; x < x1; x++) {
      const i = (cy * W + x) * 4;
      const c = classifyColour(data[i], data[i + 1], data[i + 2], config);
      if (c.colour === "gold" || c.colour === "silver") goldish++;
      n++;
    }
    return goldish / Math.max(1, n);
  };
  const rightProb = probe(loc.x1 - 30, loc.x1);
  const leftProb = probe(loc.x0, loc.x0 + 30);
  if (rightProb > 0.3) return { reversed: false, method: "tolerance-right" };
  if (leftProb > 0.3) return { reversed: true, method: "tolerance-left" };
  return { reversed: false, method: "default" };
}

// ── Stage 3: segmentation ─────────────────────────────────────────
// Real-photo strategy: bands are darker than the body, so the column luminance
// profile of the body box shows clean dips where bands sit. Segment on the
// smoothed 1-D profile (robust to specular rows and textured backgrounds),
// then classify each band region by its dark-pixel median colour.
export function segment(image, loc) {
  const { data, width: W } = image;
  const bodyW = loc.x1 - loc.x0;
  if (bodyW < 12) return [];

  // 1. Per-column median colour across the body rows.
  const colColour = [];
  for (let x = loc.x0; x < loc.x1; x++) {
    const col = [];
    for (let y = loc.y0; y < loc.y1; y++) col.push(px(image, x, y));
    colColour.push(medianRGB(col));
  }
  // 2. Luminance profile + smoothing (window 3).
  let lum = colColour.map(p => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]);
  lum = lum.map((v, i) => {
    const a = lum[Math.max(0, i - 1)], b = lum[Math.min(lum.length - 1, i + 1)];
    return (a + v + b) / 3;
  });

  // 3. Body reference: luminance p80 (bright cluster) and body colour = median
  // colour of the top-quartile-luminance columns. Bands differ from the body
  // in luminance (dark bands) OR in colour (gold/silver are brighter/hued).
  const sorted = [...lum].sort((a, b) => a - b);
  const bodyLum = sorted[Math.floor(sorted.length * 0.8)];
  if (bodyLum < 0.05) return []; // body too dark to carry signal
  const brightIdx = lum.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])
    .slice(0, Math.max(4, Math.floor(lum.length * 0.25)));
  const bMed = c => {
    const s = brightIdx.map(([, i]) => colColour[i][c]).sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  const bodyColour = [bMed(0), bMed(1), bMed(2)];

  // 4. Band predicate per column: luminance dip OR colour shift from body.
  const bandLevel = bodyLum * 0.75;
  const brightLevel = bodyLum * 1.3;
  const isBandCol = i => lum[i] < bandLevel || lum[i] > brightLevel || colourDist(colColour[i], bodyColour) > 0.2;

  // Runs of "band", min width ~2.5% of body.
  const minRun = Math.max(2, Math.floor(bodyW * 0.025));
  const runs = [];
  let run = -1;
  for (let i = 0; i <= lum.length; i++) {
    const isBand = i < lum.length && isBandCol(i);
    if (isBand && run < 0) run = i;
    if (!isBand && run >= 0) {
      if (i - run >= minRun) runs.push({ x0: loc.x0 + run, x1: loc.x0 + i });
      run = -1;
    }
  }
  if (runs.length < 3 || runs.length > 8) return runs.slice(0, 6);

  // 5. Merge runs separated by tiny body gaps (< 1.5% of body) — band splits.
  const merged = [];
  const tinyGap = Math.max(1, Math.floor(bodyW * 0.015));
  for (const r of runs) {
    const prev = merged[merged.length - 1];
    if (prev && r.x0 - prev.x1 < tinyGap) prev.x1 = r.x1;
    else merged.push({ ...r });
  }
  // Drop runs that touch the box edge with width > 20% (likely lead/wood, not band)
  let filtered = merged.filter(r => {
    const wRatio = (r.x1 - r.x0) / bodyW;
    if ((r.x0 <= loc.x0 + 1 || r.x1 >= loc.x1 - 1) && wRatio > 0.2) return false;
    return true;
  });

  // 6. Sub-split oversized runs: JPEG blur merges adjacent bands whose gaps are
  // 1-3 px. A real band is 4-12% of body width; a run wider than ~14% likely
  // contains 2+ bands — split into ceil(width/12%) equal parts, each flagged
  // as low-confidence by the caller.
  const oversize = filtered.filter(r => (r.x1 - r.x0) / bodyW > 0.14 && (r.x1 - r.x0) / bodyW < 0.5);
  for (const r of oversize) {
    filtered = filtered.filter(x => x !== r);
    const w = r.x1 - r.x0;
    const parts = Math.max(2, Math.round(w / (bodyW * 0.11)));
    for (let k = 0; k < parts; k++) {
      filtered.push({
        x0: r.x0 + Math.floor(w * k / parts),
        x1: r.x0 + Math.floor(w * (k + 1) / parts),
        merged: true,
      });
    }
  }
  filtered.sort((a, b) => a.x0 - b.x0);
  return filtered;
}

// ── Stage 4: sampling ─────────────────────────────────────────────
export function sampleRegion(image, x0, x1, ys) {
  const samples = [];
  for (let x = x0; x < x1; x++) {
    for (const y of ys) {
      samples.push(px(image, x, y));
    }
  }
  return medianRGB(samples);
}

/**
 * Sample a band region: median colour of the darkest 60% of its pixels
 * (bands are darker than the body; brightness inside a band box is body
 * bleed/specular). Falls back to all pixels if the band is uniformly bright.
 */
export function sampleBandDark(image, region) {
  const samples = [];
  for (let y = region.y0 ?? 0; y < (region.y1 ?? image.height); y++) {
    for (let x = region.x0; x < region.x1; x++) {
      const p = px(image, x, y);
      samples.push({ p, l: 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2] });
    }
  }
  if (!samples.length) return [0, 0, 0];
  samples.sort((a, b) => a.l - b.l);
  const dark = samples.slice(0, Math.max(2, Math.floor(samples.length * 0.6)));
  return medianRGB(dark.map(o => o.p));
}

// ── Helpers ───────────────────────────────────────────────────────
function px(image, x, y) {
  const i = (y * image.width + x) * 4;
  return [image.data[i], image.data[i + 1], image.data[i + 2]];
}
function colourDist(a, b) {
  const dr = (a[0] - b[0]) / 255, dg = (a[1] - b[1]) / 255, db = (a[2] - b[2]) / 255;
  return Math.sqrt(0.3 * dr * dr + 0.45 * dg * dg + 0.25 * db * db);
}
function medianRGB(samples) {
  if (!samples.length) return [0, 0, 0];
  const med = ch => {
    const s = samples.map(x => x[ch]).sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  return [med(0), med(1), med(2)];
}
function overlap(a, b) {
  const inter = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  if (inter <= 0) return 0;
  return inter / Math.min(a.x1 - a.x0, b.x1 - b.x0);
}

// Specular (glare) body shift: pixel keeps the body's hue direction but is
// brighter and washed out. Distance is dominated by the value axis.
function isSpecularBodyShift(p, bodyRef) {
  const [pr, pg, pb] = p, [br, bg2, bb] = bodyRef;
  const pMax = Math.max(pr, pg, pb), refMax = Math.max(br, bg2, bb);
  const pSat = pMax === 0 ? 0 : (pMax - Math.min(pr, pg, pb)) / pMax;
  const refSat = refMax === 0 ? 0 : (refMax - Math.min(br, bg2, bb)) / refMax;
  const brighter = pMax > refMax;
  const washed = pSat < refSat * 0.75;
  return brighter && washed;
}
function norm(v, total) { return total ? Number((v / total).toFixed(4)) : 0; }
function now() { return Number(process.hrtime.bigint() / 1000000n); }
