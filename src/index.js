/* =====================================================
   Orea – Custom Code für orea-living.com (Webflow)
   Lädt nach Baseline (braucht GSAP aus Baseline).
   Jedes Modul prüft selbst, ob seine Elemente auf der Seite sind.
   ===================================================== */
import { initPreloader } from "./modules/preloader.js";
import { initHeroExplore } from "./modules/hero-explore.js";
import { initSketch } from "./modules/sketch.js";
import { initCursor } from "./modules/cursor.js";
import { initReveal } from "./modules/reveal.js";
import { initFooterLogo } from "./modules/footer-logo.js";

const run = (name, fn) => {
  try { fn(); } catch (err) { console.error("[orea] " + name, err); }
};

// Reihenfolge wie bisher im Footer: Preloader zuerst (startet die Hero-Headline)
run("preloader", initPreloader);
run("hero-explore", initHeroExplore);
run("sketch", initSketch);
run("cursor", initCursor);
run("reveal", initReveal);
run("footer-logo", initFooterLogo);

window.Orea = { version: ORA_VERSION };   // beim Build aus package.json gesetzt
