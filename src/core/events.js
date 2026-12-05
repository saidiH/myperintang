// Minimal session event bus.
class EventBus {
  constructor() { this.listeners = new Map(); }
  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }
  off(event, fn) {
    const list = this.listeners.get(event);
    if (list) this.listeners.set(event, list.filter(f => f !== fn));
  }
  emit(event, payload) {
    (this.listeners.get(event) || []).forEach(fn => {
      try { fn(payload); } catch (e) { console.error(`event handler failed for ${event}`, e); }
    });
  }
}
export const events = new EventBus();
