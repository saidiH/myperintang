// Capture screen per SDDD 6.4 — camera preview card + alignment overlay + upload.
// Stream lifecycle hardened (SDIB P9 reliability): the screen owns one stream,
// stops it on navigation and on repeated captures, and the draw loop stops
// itself once the stream is gone so no rAF loop survives the screen.
import { session, SessionState } from "../../core/session.js";
import { SessionError, PrecheckCodes } from "../../core/errors.js";
import { config } from "../../core/config.js";
import { drawOverlay } from "../components/overlay.js";
import { conditionImage } from "../../capture/preconditioning.js";
import { navigate } from "../../router.js";

export function renderCapture(app) {
  // Hard reset of any previous session when entering capture.
  session.reset();

  app.innerHTML = `
    <div class="header">
      <button class="icon-btn" id="cap-back" aria-label="Back">&#8592;</button>
      <button class="icon-btn" id="cap-upload-btn" aria-label="Upload photo">&#11014;</button>
    </div>
    <div class="preview-card">
      <video id="cap-video" autoplay playsinline muted></video>
      <canvas class="preview-overlay" id="cap-overlay"></canvas>
      <div class="guide-chip" id="cap-guide">Align the resistor inside the outline</div>
      <input type="file" id="cap-file" accept="image/*" style="display:none" />
    </div>
    <div class="capture-controls">
      <button class="icon-btn" id="cap-flash" aria-label="Flashlight" hidden>&#9728;</button>
      <button class="capture-btn" id="cap-shot" aria-label="Capture"></button>
      <button class="icon-btn" id="cap-retake" aria-label="Retake" hidden>&#8635;</button>
    </div>
  `;

  const video = document.getElementById("cap-video");
  const overlay = document.getElementById("cap-overlay");
  const guide = document.getElementById("cap-guide");
  const fileInput = document.getElementById("cap-file");
  const retakeBtn = document.getElementById("cap-retake");
  let stream = null;
  let stopped = false;       // screen-lifetime flag: stops the draw loop
  let rafId = 0;
  let busy = false;          // one capture/detection at a time

  document.getElementById("cap-back").onclick = () => { cleanup(); navigate("/"); };
  document.getElementById("cap-upload-btn").onclick = () => fileInput.click();
  fileInput.onchange = () => {
    const file = fileInput.files?.[0];
    fileInput.value = ""; // allow re-selecting the same file
    if (file && !busy) handleImageFile(file);
  };

  startCamera();

  async function startCamera() {
    if (stopped) return;
    try {
      // Reuse the existing stream when retaking (repeat-capture freeze fix):
      // a stopped stream cannot be resumed, but an active one keeps feeding.
      if (!stream || !stream.active) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 } },
          audio: false,
        });
      }
      if (stopped) { stopStream(); return; }
      if (video.srcObject !== stream) video.srcObject = stream;
      await video.play().catch(() => { /* autoplay quirks: frame may still work */ });
      guide.textContent = "Align the resistor inside the outline";
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(drawLoop);
    } catch (err) {
      // Permission denied or no camera: route to upload fallback (SDDD 3.3).
      guide.textContent = "Camera unavailable \u2013 upload a photo instead";
      setTimeout(() => { if (!stopped && !busy) fileInput.click(); }, 600);
    }
  }

  function stopStream() {
    stream?.getTracks().forEach(t => t.stop());
    stream = null;
    video.srcObject = null;
  }

  function cleanup() {
    stopped = true;
    cancelAnimationFrame(rafId);
    stopStream();
  }

  function drawLoop() {
    if (stopped || !stream || !stream.active) return; // loop dies with the stream
    if (video.readyState >= 2) {
      overlay.width = video.clientWidth;
      overlay.height = video.clientHeight;
      drawOverlay(overlay.getContext("2d"), overlay.width, overlay.height);
    }
    rafId = requestAnimationFrame(drawLoop);
  }

  document.getElementById("cap-shot").onclick = () => {
    if (busy) return;
    if (stream && stream.active && video.readyState >= 2) {
      const frame = grabFrame(video);
      startProcessing(frame, /*fromCamera*/ true);
    }
  };

  async function handleImageFile(file) {
    if (busy) return;
    try {
      // EXIF-aware decode: phone photos carry orientation tags that drawImage
      // ignores, delivering rotated frames the detector cannot read.
      let bitmap;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch {
        bitmap = await new Promise((res, rej) => {
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = () => rej(new Error("decode failed"));
          im.src = URL.createObjectURL(file);
        });
      }
      const maxSide = Math.max(bitmap.width, bitmap.height);
      const sc = Math.min(1, 2000 / maxSide); // decode-scale huge photos
      const c = document.createElement("canvas");
      c.width = Math.round(bitmap.width * sc);
      c.height = Math.round(bitmap.height * sc);
      c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
      if (bitmap.close) bitmap.close();
      startProcessing(c, /*fromCamera*/ false);
    } catch (err) {
      guide.textContent = "Could not read that image \u2013 try another file.";
      busy = false;
    }
  }

  function grabFrame(v) {
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    return c;
  }

  async function startProcessing(canvas, fromCamera) {
    busy = true;
    cleanup(); // stop camera + loops for the whole processing phase
    // Upload path: show the selected photo in the preview card (fix for the
    // black-screen bug — the video element previously went black with no frame).
    video.replaceWith(showCapturedStill(canvas));
    session.reset();
    session.setState(SessionState.PRECHECK);
    guide.textContent = "Checking framing\u2026";
    const { image, precheck } = conditionImage(canvas, config.targetLongEdge);
    session.image = image;
    if (!precheck.pass) {
      guide.textContent = PrecheckCodes[precheck.code] || precheck.code;
      showRetake();
      busy = false;
      session.fail(new SessionError("PrecheckError", precheck.code, precheck.code));
      return;
    }
    session.setState(SessionState.DETECTING);
    guide.textContent = "Detecting bands\u2026";
    try {
      const { detectAsync } = await import("../../vision/engine.js");
      const proposal = await detectAsync(image);
      if (proposal.bandCount < 3 || !proposal.bands.length) {
        showDetectionFailed("Could not read the bands from this photo.");
        busy = false;
        return;
      }
      session.proposal = proposal;
      const { createVerifiedState, Origin } = await import("../../verify/bandstate.js");
      session.verified = createVerifiedState(
        proposal.bandCount,
        proposal.bands.map(b => b.colour),
        proposal.bands.map(() => Origin.DETECTED)
      );
      busy = false;
      session.setState(SessionState.VERIFYING);
      navigate("/verify");
    } catch (err) {
      if (err?.message === "cancelled") { busy = false; return; }
      showDetectionFailed("Detection failed \u2013 you can enter the colours manually instead.");
      busy = false;
    }
  }

  /**
   * Detection-failure fallback (SRS C01 spirit: the user is never stuck):
   * offer a retake OR manual colour entry — a fresh Verified State with all
   * bands user-set, decoded live on the Verify screen.
   */
  function showDetectionFailed(message) {
    guide.textContent = message;
    showRetake();
    // The manual-entry button sits BELOW the capture controls row so it
    // doesn't crowd the camera/flash/retake buttons.
    const manualBtn = document.createElement("button");
    manualBtn.className = "btn btn--accent";
    manualBtn.style.marginTop = "16px";
    manualBtn.textContent = "Enter Colours Manually";
    manualBtn.onclick = async () => {
      const { createVerifiedState, Origin } = await import("../../verify/bandstate.js");
      session.reset();
      session.proposal = null;
      session.verified = createVerifiedState(
        4,
        ["brown", "black", "red", "gold"],
        [Origin.USER, Origin.USER, Origin.USER, Origin.USER]
      );
      session.setState(SessionState.VERIFYING);
      navigate("/verify");
    };
    app.appendChild(manualBtn);
  }

  function showCapturedStill(canvas) {
    // Replace the <video> with a still <img> of the captured frame so the
    // preview card always shows what is being analysed.
    const still = document.createElement("img");
    still.src = canvas.toDataURL("image/jpeg", 0.85);
    still.alt = "Captured resistor";
    return still;
  }

  function showRetake() {
    retakeBtn.hidden = false;
    retakeBtn.onclick = () => navigate("/capture");
  }
}
