// Infaq & Support screen — adapted from the approved reference design
// (infaq_p1.jpeg / Infaq_p2.jpeg) to MyPerintang's dark card design language.
// Content mirrors the reference: DuitNow QR support card, fund-raising
// objectives, user feedback. Project-specific names replace the reference's.
import { navigate } from "../../router.js";
import duitnowQrUrl from "../../assets/duitnow-qr.png";

// The real DuitNow QR is bundled through Vite's asset pipeline (hashed URL,
// correct in dev and production regardless of page path).
const QR_PLACEHOLDER = false;

export function renderInfaq(app) {
  app.innerHTML = `
    <div class="header">
      <button class="icon-btn" id="inf-back" aria-label="Back">&#8592;</button>
      <button class="icon-btn" id="inf-settings" aria-label="Settings">&#9881;</button>
    </div>
    <div>
      <h1 class="greeting">Infaq, Crowd Funding &amp; Support</h1>
      <div class="subline">Public support to maintain operations, elevate infrastructure and advance continuous development of MyPerintang.</div>
    </div>

    <div class="card card--light" style="border:3px solid #E8B93C;">
      <div style="text-align:center;">
        <div class="chip" style="background:#E8B93C;color:#23211E;font-weight:700;">MAYBANK DUITNOW QR</div>
        <div style="font-size:20px;font-weight:700;color:var(--text-on-card);margin-top:12px;">Scan QR Code to Support</div>
        <div style="font-size:13px;color:var(--text-on-card-muted);margin-top:4px;">
          Compatible with MAE, Maybank2u, DuitNow &amp; all Malaysian banking apps
        </div>
        <div style="background:#fff;border-radius:var(--radius-md);padding:14px;margin:16px auto;max-width:280px;">
          ${QR_PLACEHOLDER ? `
            <svg viewBox="0 0 21 21" width="220" height="220" style="display:block;margin:0 auto;" aria-label="DuitNow QR placeholder">
              ${qrPlaceholderRects()}
            </svg>
            <div style="background:#D6336C;color:#fff;border-radius:8px;font-size:11px;font-weight:700;padding:6px;margin-top:10px;">
              MALAYSIA NATIONAL QR &mdash; PLACEHOLDER
            </div>
          ` : `
            <img src="${duitnowQrUrl}" alt="DuitNow QR" style="width:220px;display:block;margin:0 auto;" />
          `}
        </div>
        <div class="chip chip--on-card" style="margin-top:4px;">Asset: MAE / DuitNow QR Standard</div>
        <div style="margin-top:10px;">
          <span style="font-size:14px;color:var(--text-on-card-muted);">Transfer Reference: </span>
          <span style="font-size:14px;font-weight:700;color:var(--accent);">Infaq MyPerintang</span>
        </div>
      </div>
    </div>

    <div style="font-size:20px;font-weight:700;color:var(--text-on-dark);">Fund Raising &amp; Allocation Objectives</div>

    <div class="card card--light">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="badge" style="width:38px;height:38px;font-size:15px;flex-shrink:0;">A</div>
        <div>
          <div style="font-weight:700;color:var(--text-on-card);">Improve App Speed, Efficiency &amp; User Experience</div>
          <div style="font-size:14px;color:var(--text-on-card-muted);margin-top:4px;">Optimise band detection and interface responsiveness for a fast, effortless reading experience on all devices.</div>
        </div>
      </div>
    </div>

    <div class="card card--light">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="badge" style="width:38px;height:38px;font-size:15px;flex-shrink:0;">C</div>
        <div>
          <div style="font-weight:700;color:var(--text-on-card);">Improve Infrastructure for Speed &amp; Latency</div>
          <div style="font-size:14px;color:var(--text-on-card-muted);margin-top:4px;">Upgrade hosting and content delivery for instant app loads and sub-second detection on any network.</div>
        </div>
      </div>
    </div>

    <div class="card card--light">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="badge" style="width:38px;height:38px;font-size:15px;flex-shrink:0;">D</div>
        <div>
          <div style="font-weight:700;color:var(--text-on-card);">Improve Capacity &amp; Storage Utilization</div>
          <div style="font-size:14px;color:var(--text-on-card-muted);margin-top:4px;">Scale static hosting capacity and asset delivery to serve a growing community of users reliably.</div>
        </div>
      </div>
    </div>

    <div class="card card--light">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="badge" style="width:38px;height:38px;font-size:15px;flex-shrink:0;">E</div>
        <div>
          <div style="font-weight:700;color:var(--text-on-card);">Security &amp; Privacy Improvement</div>
          <div style="font-size:14px;color:var(--text-on-card-muted);margin-top:4px;">Continuous dependency audits, supply-chain hardening and privacy assurance — MyPerintang never sends your data anywhere.</div>
        </div>
      </div>
    </div>

    <div class="card card--light">
      <div style="display:flex;gap:12px;align-items:flex-start;">
        <div class="badge" style="width:38px;height:38px;font-size:15px;flex-shrink:0;">&#9993;</div>
        <div>
          <div style="font-weight:700;color:var(--text-on-card);">User Feedback &amp; Inquiries</div>
          <div style="font-size:13px;color:var(--text-on-card-muted);">Bicara Niaga</div>
        </div>
      </div>
      <div style="font-size:14px;color:var(--text-on-card);margin-top:12px;line-height:1.5;">
        We welcome user feedback, bug reports, feature suggestions and partnerships. Click the button below to send an email directly to our engineering team.
      </div>
      <button class="btn" id="inf-email" style="background:#1C2A44;color:#fff;margin-top:14px;">&#9993;&nbsp; SEND EMAIL</button>
    </div>
  `;

  document.getElementById("inf-back").onclick = () => navigate("/");
  document.getElementById("inf-settings").onclick = () => navigate("/settings");
  document.getElementById("inf-email").onclick = () => {
    window.location.href = "mailto:bitaralab@gmail.com?subject=" +
      encodeURIComponent("MyPerintang Feedback") +
      "&body=" + encodeURIComponent("Assalamualaikum / Hello,\n\nMy feedback about MyPerintang:\n\n");
  };
}

// Deterministic decorative QR pattern (placeholder only — NOT scannable).
function qrPlaceholderRects() {
  let rects = "";
  const finder = (cx, cy) => {
    rects += `<rect x="${cx}" y="${cy}" width="7" height="7" fill="#D6336C"/>`;
    rects += `<rect x="${cx+1}" y="${cy+1}" width="5" height="5" fill="#fff"/>`;
    rects += `<rect x="${cx+2}" y="${cy+2}" width="3" height="3" fill="#D6336C"/>`;
  };
  finder(0, 0); finder(14, 0); finder(0, 14);
  // pseudo-random data modules (deterministic seed)
  let seed = 42;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (inFinder) continue;
      if (rand() > 0.52) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#D6336C"/>`;
    }
  }
  return rects;
}
