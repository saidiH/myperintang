// Colour code reference screen per SDDD 6.7 — static teaching cards.
import { COLOURS, MULTIPLIERS, TOLERANCES } from "../../data/colours.js";
import { navigate } from "../../router.js";

export function renderReference(app) {
  const digits = Object.entries(COLOURS).filter(([k]) => "digit" in COLOURS[k]);
  app.innerHTML = `
    <div class="header">
      <button class="icon-btn" id="rf-back" aria-label="Back">&#8592;</button>
    </div>
    <h1 class="greeting">Colour Code</h1>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Significant digits</div>
      <table class="ref-table">
        <tr><th>Colour</th><th>Digit</th></tr>
        ${digits.map(([k, v]) => `<tr><td><span class="swatch-dot" style="background:${v.hex}"></span>${k}</td><td>${v.digit}</td></tr>`).join("")}
      </table>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Multipliers</div>
      <table class="ref-table">
        ${Object.entries(MULTIPLIERS).map(([k, m]) => `<tr><td><span class="swatch-dot" style="background:${COLOURS[k].hex}"></span>${k}</td>
          <td>&times; ${m >= 1 ? m.toLocaleString("en-US") : m}</td></tr>`).join("")}
      </table>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Tolerances</div>
      <table class="ref-table">
        ${Object.entries(TOLERANCES).map(([k, t]) => `<tr><td><span class="swatch-dot" style="background:${COLOURS[k].hex}"></span>${k}</td>
          <td>&plusmn; ${t}%</td></tr>`).join("")}
      </table>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:10px;color:var(--text-on-card);">Worked example</div>
      <div style="color:var(--text-on-card);font-size:15px;line-height:1.6;">
        <span class="swatch-dot" style="background:${COLOURS.yellow.hex}"></span>Yellow
        <span class="swatch-dot" style="background:${COLOURS.violet.hex}"></span>Violet
        <span class="swatch-dot" style="background:${COLOURS.red.hex}"></span>Red
        <span class="swatch-dot" style="background:${COLOURS.gold.hex}"></span>Gold<br/>
        4 &middot; 7 &times; 100 = <b>4.7 k&Omega;</b> &plusmn; 5%
      </div>
    </div>
  `;
  document.getElementById("rf-back").onclick = () => navigate("/");
}
