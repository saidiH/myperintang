// Typed errors per SDDD Table 9 (Error Categories).
export class SessionError extends Error {
  constructor(category, userMessage, detail = "") {
    super(detail ? `${category}: ${detail}` : category);
    this.name = "SessionError";
    this.category = category;   // CaptureError | PrecheckError | DetectionError | ValidationError | RuntimeError
    this.userMessage = userMessage;
  }
}

export const PrecheckCodes = Object.freeze({
  TOO_SMALL: "TOO SMALL \u2013 move the camera closer.",
  TOO_CLOSE: "TOO CLOSE \u2013 move the camera back a little.",
  TOO_DARK: "TOO DARK \u2013 add more light.",
  NOT_VISIBLE: "NOT VISIBLE \u2013 align the resistor inside the outline.",
});
