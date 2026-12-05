// Verification screen per SDDD 6.5 — gauge card, band diagram, tiles, pills, swatches.
import { session, SessionState } from "../../core/session.js";
import { events } from "../../core/events.js";
import { config } from "../../core/config.js";
import { setBandColour, setBandCount, markAllConfirmed, checkConfirmable, createVerifiedState, Origin } from "../../verify/bandstate.js";
import { validate } from "../../decode/validate.js";
import { decode } from "../../decode/engine.js";
import { nearestSeries, formatSeriesValue } from "../../decode/eseries.js";
import { COLOURS, SWATCH_ORDER } from "../../data/colours.js";
import { navigate } from "../../router.js";

export function renderVerify(app) {
  // P5 pipeline: the capture screen seeds session.verified from the real
  // detection proposal. Keep a manual fallback for direct navigation.
  if (!session.verified) {
    session.setState(SessionState.VERIFYING);
    session.verified = createVerifiedState(4, ["brown", "black", "red", "gold"],
      [Origin.USER, Origin.USER, Origin.USER, Origin.USER]);
  }

  // Confidence/flag info from the proposal, if present (SDDD Table 3).
  const proposal = session.proposal;
  const confidenceFor = (i) => proposal?.bands?.[i]?.confidence;
  const flagsFor = (i) => proposal?.bands?.[i]?.flags || [];

  app.innerHTML = `
    <div class="header">
      <button class="icon-btn" id="vf-back" aria-label="Back">&#8592;</button>
      <button class="icon-btn" id="vf-reset" aria-label="Reset session">&#10005;</button>
    </div>
    <div class="card card--dark gauge-card">
      <div class="gauge-wrap">
        <div class="chip" id="vf-status" style="background:var(--accent-soft);color:var(--text-on-dark);">PROVISIONAL</div>
        <div class="gauge-value" id="vf-value">&ndash;</div>
        <div class="gauge-unit" id="vf-range"></div>
      </div>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Verify band colours</div>
      <div id="vf-propmsg" style="display:none;"></div>
      <svg class="band-diagram" id="vf-diagram" viewBox="0 0 260 70" aria-label="Resistor band diagram"></svg>
      <div class="tile-row" id="vf-tiles" style="margin-top:12px;"></div>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Bands</div>
      <div class="pill-row" id="vf-count"></div>
      <div style="font-weight:700;margin:14px 0 10px;color:var(--text-on-card);" id="vf-palette-title">Band 1 &ndash; choose colour</div>
      <div class="swatch-row" id="vf-swatches"></div>
      <div class="msg msg--info" id="vf-errors" style="margin-top:14px;display:none;"></div>
    </div>
    <button class="btn btn--accent" id="vf-confirm">Confirm and Read Value</button>
  `;

  // Detection transparency message (SRS C02 / BR-002): show what was detected.
  const propmsg = document.getElementById("vf-propmsg");
  if (proposal) {
    propmsg.style.display = "block";
    propmsg.className = "msg msg--info";
    propmsg.textContent = `Detected ${proposal.bandCount} bands automatically (${proposal.engineVersion}, ${proposal.processingMs} ms). Please verify every colour against the resistor.`;
  }

  let selectedBand = 0;
  // Focus the first flagged band so user attention goes there first (BR-008).
  if (proposal) {
    const firstFlagged = proposal.bands.findIndex(b => b.flags?.length);
    if (firstFlagged >= 0) selectedBand = firstFlagged;
  }

  const diagram = document.getElementById("vf-diagram");
  const tiles = document.getElementById("vf-tiles");
  const countRow = document.getElementById("vf-count");
  const swatches = document.getElementById("vf-swatches");
  const paletteTitle = document.getElementById("vf-palette-title");
  const errorsBox = document.getElementById("vf-errors");
  const confirmBtn = document.getElementById("vf-confirm");
  const statusChip = document.getElementById("vf-status");

  document.getElementById("vf-back").onclick = () => navigate("/capture");
  document.getElementById("vf-reset").onclick = () => { session.reset(); navigate("/"); };

  function draw() {
    const s = session.verified;

    // Diagram — band positions follow the verified count (evenly spread);
    // flagged bands carry a warning outline (BR-008).
    diagram.innerHTML = "";
    const lead = document.createElementNS("http://www.w3.org/2000/svg", "line");
    lead.setAttribute("x1", 0); lead.setAttribute("y1", 35); lead.setAttribute("x2", 40); lead.setAttribute("y2", 35);
    lead.setAttribute("stroke", "#B9B2A9"); lead.setAttribute("stroke-width", 4);
    diagram.appendChild(lead);
    const lead2 = lead.cloneNode();
    lead2.setAttribute("x1", 220); lead2.setAttribute("x2", 260);
    diagram.appendChild(lead2);
    const body = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    body.setAttribute("x", 40); body.setAttribute("y", 16);
    body.setAttribute("width", 180); body.setAttribute("height", 38);
    body.setAttribute("rx", 13); body.setAttribute("fill", "#D9CFC0");
    diagram.appendChild(body);
    const n = s.bandCount;
    s.bands.forEach((b, i) => {
      const x = 40 + 180 * (0.18 + 0.64 * (i / Math.max(1, n - 1)));
      const flagged = flagsFor(i).length > 0;
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", x - 7); rect.setAttribute("y", 16);
      rect.setAttribute("width", 14); rect.setAttribute("height", 38);
      rect.setAttribute("fill", COLOURS[b.colour]?.hex || "#999");
      if (flagged) rect.setAttribute("stroke", "#E05A3A");
      else rect.setAttribute("stroke", i === selectedBand ? "#E8823C" : "rgba(0,0,0,0.12)");
      rect.setAttribute("stroke-width", flagged || i === selectedBand ? 3 : 1);
      rect.setAttribute("data-band", i);
      rect.style.cursor = "pointer";
      rect.onclick = () => { selectedBand = i; draw(); };
      diagram.appendChild(rect);
      if (flagged) {
        const warn = document.createElementNS("http://www.w3.org/2000/svg", "text");
        warn.setAttribute("x", x); warn.setAttribute("y", 12);
        warn.setAttribute("text-anchor", "middle");
        warn.setAttribute("font-size", 12);
        warn.setAttribute("fill", "#E05A3A");
        warn.textContent = "!";
        diagram.appendChild(warn);
      }
    });

    // Tiles — include confidence when known and detected/user origin.
    tiles.innerHTML = "";
    s.bands.forEach((b, i) => {
      const t = document.createElement("button");
      t.className = "tile";
      t.style.border = i === selectedBand ? "3px solid var(--accent)" : "3px solid transparent";
      const conf = confidenceFor(i);
      const flagged = flagsFor(i).length > 0;
      const sub = b.origin === Origin.USER
        ? "you set"
        : `${(conf != null ? Math.round(conf * 100) : "?")}% sure${flagged ? " \u26a0" : ""}`;
      t.innerHTML = `<div class="tile-num"><span class="swatch-dot" style="background:${COLOURS[b.colour]?.hex}"></span>${i + 1}</div>
        <span style="font-size:11px;color:var(--text-on-card-muted);">${sub}</span>`;
      t.onclick = () => { selectedBand = i; draw(); };
      tiles.appendChild(t);
    });

    // Band count pills
    countRow.innerHTML = "";
    [3, 4, 5, 6].forEach(c => {
      const p = document.createElement("button");
      p.className = "pill" + (c === s.bandCount ? " pill--active" : "");
      p.textContent = c;
      p.onclick = () => { setBandCount(session.verified, c); selectedBand = 0; draw(); };
      countRow.appendChild(p);
    });

    // Swatch palette
    paletteTitle.textContent = `Band ${selectedBand + 1} \u2013 choose colour`;
    swatches.innerHTML = "";
    SWATCH_ORDER.forEach(colour => {
      const w = document.createElement("button");
      w.className = "swatch" + (s.bands[selectedBand]?.colour === colour ? " swatch--selected" : "");
      w.innerHTML = `<span class="swatch-chip" style="background:${COLOURS[colour].hex}"></span>
        <span class="swatch-label">${colour}</span>`;
      w.onclick = () => { setBandColour(session.verified, selectedBand, colour); draw(); };
      swatches.appendChild(w);
    });

    // Live value
    const check = checkConfirmable(s);
    if (check.confirmable) {
      const r = decode(s.bandCount, s.bands.map(b => b.colour));
      document.getElementById("vf-value").textContent = r.display;
      document.getElementById("vf-range").textContent =
        `${r.tolerance} (${r.toleranceRange})` + (r.tempcoPpm ? ` \u00b7 ${r.tempcoPpm} ppm/\u00b0C` : "");
      const es = nearestSeries(r.ohms);
      if (es.warning) {
        errorsBox.style.display = "block";
        errorsBox.textContent = "This value is far from any standard E-series value \u2013 please double-check the band colours.";
      } else if (!check.confirmable) { errorsBox.style.display = "none"; }
      else if (!check.confirmable === false && es.nearest) {
        errorsBox.style.display = "block";
        errorsBox.textContent = `Nearest standard value: ${formatSeriesValue(es.nearest.value)} (${es.nearest.series}).`;
      }
      statusChip.textContent = s.confirmationStatus === "CONFIRMED" ? "CONFIRMED" : "PROVISIONAL";
      confirmBtn.disabled = s.confirmationStatus !== "CONFIRMED" ? false : false;
      confirmBtn.disabled = false;
    } else {
      document.getElementById("vf-value").textContent = "\u2013";
      document.getElementById("vf-range").textContent = "";
      errorsBox.style.display = "block";
      errorsBox.textContent = check.errors.map(e => e.message).join(" ");
      confirmBtn.disabled = true;
    }
  }

  confirmBtn.onclick = () => {
    const check = checkConfirmable(session.verified);
    if (!check.confirmable) return;
    markAllConfirmed(session.verified);
    const colours = session.verified.bands.map(b => b.colour);
    const r = decode(session.verified.bandCount, colours);
    const es = nearestSeries(r.ohms);
    session.result = { ...r, eseries: es };
    session.setState(SessionState.RESULT);
    navigate("/result");
  };

  draw();
}
