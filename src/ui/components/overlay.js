// Alignment overlay renderer per SDDD 4.1.3 (normalised overlay-space coordinates).
// Body outline w=0.55 h=0.14 centred; leads 0.08; 6 band markers; gold dot right end.
const BAND_FRACTIONS = [0.20, 0.32, 0.44, 0.56, 0.68, 0.80];

export function drawOverlay(ctx, width, height) {
  const bodyW = width * 0.55;
  const bodyH = height * 0.14;
  const bx = (width - bodyW) / 2;
  const by = (height - bodyH) / 2;

  ctx.clearRect(0, 0, width, height);

  // Dim everything outside the alignment zone for focus.
  ctx.fillStyle = "rgba(20,19,18,0.45)";
  ctx.fillRect(0, 0, width, by);
  ctx.fillRect(0, by + bodyH, width, height - by - bodyH);

  // Lead stubs
  ctx.strokeStyle = "rgba(245,243,239,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx - width * 0.08, by + bodyH / 2);
  ctx.lineTo(bx, by + bodyH / 2);
  ctx.moveTo(bx + bodyW, by + bodyH / 2);
  ctx.lineTo(bx + bodyW + width * 0.08, by + bodyH / 2);
  ctx.stroke();

  // Body outline (rounded rect)
  ctx.setLineDash([]);
  roundRect(ctx, bx, by, bodyW, bodyH, bodyH / 2.6);
  ctx.strokeStyle = "rgba(245,243,239,0.95)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Band markers (faded dashed strips)
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "rgba(232,130,60,0.75)";
  ctx.lineWidth = 2;
  BAND_FRACTIONS.forEach(f => {
    const x = bx + bodyW * f;
    ctx.beginPath();
    ctx.moveTo(x, by + 4);
    ctx.lineTo(x, by + bodyH - 4);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Tolerance-end hint: gold dot at the right end
  ctx.beginPath();
  ctx.arc(bx + bodyW - bodyW * 0.08, by - 14, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#C9A227";
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
