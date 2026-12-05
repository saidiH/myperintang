// Result screen per SDDD 6.6 — hero gauge, E-series card, contributions, reset.
import { session } from "../../core/session.js";
import { COLOURS } from "../../data/colours.js";
import { formatSeriesValue } from "../../decode/eseries.js";
import { navigate } from "../../router.js";

export function renderResult(app) {
  if (!session.result) { navigate("/"); return; }
  const r = session.result;

  app.innerHTML = `
    <div class="card card--dark">
      <div class="gauge-wrap">
        <div class="chip" style="background:var(--accent);color:#fff;">TRUSTED VALUE</div>
        <div class="gauge-value">${r.display}</div>
        <div class="gauge-unit">${r.tolerance} &nbsp;&middot;&nbsp; ${r.toleranceRange}</div>
        ${r.tempcoPpm ? `<div class="gauge-unit">${r.tempcoPpm} ppm/&deg;C</div>` : ""}
      </div>
    </div>
    <div class="card card--light">
      ${r.eseries?.warning
        ? `<div class="msg msg--error" style="background:rgba(200,60,50,0.12);color:#8C3B35;">This value is far from any standard E-series value. Please re-read the resistor.</div>`
        : `<div class="result-line"><span class="k">Nearest standard value</span><span class="v">${r.eseries?.nearest ? formatSeriesValue(r.eseries.nearest.value) : "\u2013"}</span></div>
           <div class="result-line"><span class="k">Series</span><span class="v">${r.eseries?.nearest?.series || "\u2013"}</span></div>`}
      <div class="result-line"><span class="k">Exact reading</span><span class="v">${r.display}</span></div>
    </div>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:12px;color:var(--text-on-card);">Band contributions</div>
      <table class="ref-table">
        <tr><th>Band</th><th>Colour</th><th>Role</th><th>Value</th></tr>
        ${r.contributions.map(c => `
          <tr>
            <td>${c.band}</td>
            <td><span class="swatch-dot" style="background:${COLOURS[c.colour]?.hex}"></span>${c.colour}</td>
            <td>${c.role.replace("_", " ").toLowerCase()}</td>
            <td>${c.text}</td>
          </tr>`).join("")}
      </table>
    </div>
    <button class="fab" id="rs-new" aria-label="New reading">&#128247;</button>
  `;
  document.getElementById("rs-new").onclick = () => { session.reset(); navigate("/capture"); };
}
