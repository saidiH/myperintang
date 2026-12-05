// Settings screen per SDDD 6.1 — session-scoped preferences (theme selector).
import { navigate } from "../../router.js";

const THEMES = [
  { key: "dark", label: "Dark" },
  { key: "light", label: "Light" },
  { key: "system", label: "System" },
];

export function renderSettings(app) {
  app.innerHTML = `
    <div class="header">
      <button class="icon-btn" id="st-back" aria-label="Back">&#8592;</button>
    </div>
    <h1 class="greeting">Settings</h1>
    <div class="card card--light">
      <div style="font-weight:700;margin-bottom:12px;color:var(--text-on-card);">Theme</div>
      <div class="pill-row" id="st-theme">
        ${THEMES.map(t => `<button class="pill" data-theme="${t.key}">${t.label}</button>`).join("")}
      </div>
      <div class="result-line" style="margin-top:10px;"><span class="k">Language</span><span class="v">English</span></div>
      <div class="result-line"><span class="k">Version</span><span class="v">V1.0 &ndash; P9 build (worker-free)</span></div>
      <button class="btn" id="st-infaq" style="background:var(--accent-soft);color:var(--text-on-card);margin-top:12px;">&#128157;&nbsp; Infaq &amp; Support</button>
    </div>
    <div class="msg msg--info">MyPerintang stores nothing and sends nothing. All readings stay on your device.</div>
  `;
  document.getElementById("st-back").onclick = () => navigate("/");
  document.getElementById("st-infaq").onclick = () => navigate("/infaq");

  const row = document.getElementById("st-theme");
  const apply = (key) => {
    if (key === "system") {
      delete document.documentElement.dataset.theme; // let OS preference apply
    } else {
      document.documentElement.dataset.theme = key;
    }
    paint();
  };
  const paint = () => {
    const current = document.documentElement.dataset.theme || "system";
    row.querySelectorAll(".pill").forEach(p => p.classList.toggle("pill--active", p.dataset.theme === current));
  };
  row.querySelectorAll(".pill").forEach(p => {
    p.onclick = () => apply(p.dataset.theme);
  });
  paint();
}
