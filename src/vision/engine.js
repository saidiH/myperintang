// Engine interface per SDDD 5.1. v2 (simplified): detection runs INLINE on the
// main thread.
//
// Why the change (recorded in the change log): the original design ran the T1
// pipeline in a Web Worker, but some Android in-app browsers/WebViews lack
// module-worker support, which made every capture fail with "Detection
// failed". Measured detection time on conditioned images is 10-30 ms — far
// below the 5 s NFR-001 budget — so the worker's responsiveness benefit is
// negligible while its compatibility cost is real. The pipeline stays behind
// the same async interface, so a worker can be reintroduced without touching
// callers if image sizes ever grow.

import { detect } from "./t1.js";

let seq = 0;
let lastCancelled = null;

/**
 * Run detection on a conditioned image.
 * @param {{data: Uint8ClampedArray, width: number, height: number}} image
 * @returns {Promise<object>} Detection Proposal
 */
export function detectAsync(image) {
  const id = ++seq;
  const jobId = id;
  lastCancelled = { id, cancelled: false };
  const job = lastCancelled;

  return new Promise((resolve, reject) => {
    // Yield to the event loop so the UI paints "Detecting bands…" first.
    setTimeout(() => {
      try {
        const proposal = detect(image);
        proposal.jobId = jobId;
        if (job.cancelled) return reject(new Error("cancelled"));
        resolve(proposal);
      } catch (err) {
        reject(new Error(err?.message || "Detection failed."));
      }
    }, 30);
  });
}

export function cancelAll() {
  if (lastCancelled) lastCancelled.cancelled = true;
}

export function terminateWorker() { /* no worker in v2 — kept for API compat */ }
