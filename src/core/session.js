// ReadingSession state machine per SDDD 3.2.
// IDLE -> CAPTURING -> PRE-CHECK -> DETECTING -> VERIFYING -> RESULT
import { events } from "./events.js";
import { SessionError } from "./errors.js";

export const SessionState = Object.freeze({
  IDLE: "IDLE",
  CAPTURING: "CAPTURING",
  PRECHECK: "PRECHECK",
  DETECTING: "DETECTING",
  VERIFYING: "VERIFYING",
  RESULT: "RESULT",
  ERROR: "ERROR",
});

class ReadingSession {
  constructor() {
    this.reset();
  }
  reset() {
    this.state = SessionState.IDLE;
    this.image = null;          // conditioned RGBA buffer { data, width, height }
    this.proposal = null;       // detection proposal (SDDD Table 3)
    this.verified = null;       // Verified State (SDDD Table 4)
    this.result = null;         // decoded trusted result
    this.error = null;
    events.emit("session:reset");
  }
  setState(next) {
    this.state = next;
    events.emit("session:state", next);
  }
  fail(error) {
    if (!(error instanceof SessionError)) {
      error = new SessionError("RuntimeError", "Unexpected error.", error?.message);
    }
    this.error = error;
    this.state = SessionState.ERROR;
    events.emit("session:error", error);
  }
}

export const session = new ReadingSession();
