// Home screen per SDDD 6.3 — greeting card + primary photo card + tiles.
import { navigate } from "../../router.js";

export function renderHome(app) {
  app.innerHTML = `
    <div class="header">
      <div class="badge">MP</div>
      <button class="icon-btn" id="home-settings" aria-label="Settings">&#9881;</button>
    </div>
    <div>
      <h1 class="greeting">Read it in seconds.</h1>
      <div class="subline">Point, align and know your resistor.</div>
    </div>
    <button class="card card--light" id="home-read" style="border:none;text-align:left;cursor:pointer;">
      <div style="display:flex;align-items:center;justify-content:center;padding:26px 0;">
        <svg class="band-diagram" width="220" height="80" viewBox="0 0 220 80" aria-hidden="true">
          <line x1="0" y1="40" x2="46" y2="40" stroke="#B9B2A9" stroke-width="4"/>
          <line x1="174" y1="40" x2="220" y2="40" stroke="#B9B2A9" stroke-width="4"/>
          <rect x="46" y="18" width="128" height="44" rx="14" fill="#D9CFC0"/>
          <rect x="62" y="18" width="12" height="44" fill="#6B3F23"/>
          <rect x="82" y="18" width="12" height="44" fill="#C0392B"/>
          <rect x="102" y="18" width="12" height="44" fill="#E8823C"/>
          <rect x="150" y="18" width="12" height="44" fill="#C9A227"/>
        </svg>
      </div>
      <span class="chip chip--on-card">Read a Resistor</span>
    </button>
    <button class="card card--light" id="home-upload" style="border:none;text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;">
      <span style="font-weight:700;">Upload a Photo</span>
      <span class="icon-btn icon-btn--light" style="width:40px;height:40px;background:var(--accent-soft);color:var(--text-on-card);">&#8599;</span>
    </button>
    <div class="tile-row">
      <button class="tile" id="home-reference">
        <div class="tile-num">&#127912;</div>
        Colour Code
      </button>
      <button class="tile" id="home-infaq">
        <div class="tile-num">&#128157;</div>
        Infaq &amp; Support
      </button>
    </div>
    <button class="fab" id="home-fab" aria-label="Start reading">&#128247;</button>
  `;

  const go = (path) => () => navigate(path);
  document.getElementById("home-read").onclick = go("/capture");
  document.getElementById("home-fab").onclick = go("/capture");
  document.getElementById("home-upload").onclick = go("/capture?mode=upload");
  document.getElementById("home-reference").onclick = go("/reference");
  document.getElementById("home-infaq").onclick = go("/infaq");
  document.getElementById("home-settings").onclick = go("/settings");
}
