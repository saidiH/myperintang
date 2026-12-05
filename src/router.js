// Minimal hash-free router with history API.
export class Router {
  constructor(root) {
    this.root = root;
    this.routes = new Map();
  }
  register(path, loader) {
    this.routes.set(path, loader);
  }
  async route(path) {
    const loader = this.routes.get(path) || this.routes.get("/");
    this.root.innerHTML = "";
    const mount = await loader();
    if (typeof mount === "function") mount();
  }
  navigate(path) {
    history.pushState({}, "", path);
    this.route(path);
  }
}

export function navigate(path) {
  history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
