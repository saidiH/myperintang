// MyPerintang entry point. Bootstraps router and theme.
import { Router } from "./router.js";
import { session } from "./core/session.js";

const app = document.getElementById("app");
const router = new Router(app);

router.register("/", () => import("./ui/screens/home.js").then(m => m.renderHome(app, session)));
router.register("/capture", () => import("./ui/screens/capture.js").then(m => m.renderCapture(app, session)));
router.register("/verify", () => import("./ui/screens/verify.js").then(m => m.renderVerify(app, session)));
router.register("/result", () => import("./ui/screens/result.js").then(m => m.renderResult(app, session)));
router.register("/reference", () => import("./ui/screens/reference.js").then(m => m.renderReference(app)));
router.register("/settings", () => import("./ui/screens/settings.js").then(m => m.renderSettings(app)));
router.register("/infaq", () => import("./ui/screens/infaq.js").then(m => m.renderInfaq(app)));

window.addEventListener("popstate", () => router.route(location.pathname));
router.route(location.pathname);
