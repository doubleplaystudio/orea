/* OREA – Großes Footer-Logo „Skizze“
   Embed: webflow/startseite/04-footer-logo-embed.html – nur ein leeres div mit
   data-orea-footer-logo. Das SVG kommt aus footer-logo-svg.js (Webflow-Embeds
   sind auf 10.000 Zeichen begrenzt, das Logo-SVG ist größer).

   Das Logo als feine Kontur, die nach unten ausläuft (Fade macht das SVG).
   Dieses Modul hält die Kontur bei jeder Breite ≈ 1 px fein und lässt sie
   sich beim Hineinscrollen einmal zeichnen.
   Ohne Script (oder bei „Bewegung reduzieren“) steht das fertige Bild da.
*/
import { FOOTER_LOGO_SVG } from "./footer-logo-svg.js";

export function initFooterLogo() {
  const wrap = document.querySelector("[data-orea-footer-logo]");
  if (!wrap) return;
  wrap.innerHTML = FOOTER_LOGO_SVG;   // ersetzt auch alten/abgeschnittenen Inhalt
  const svg = wrap.querySelector("svg");
  if (!svg) return;

  // Kontur ≈ 1 px, egal wie breit das Logo ist
  const vbW = svg.viewBox.baseVal.width || 375;
  const setStroke = () => {
    const px = svg.getBoundingClientRect().width;
    if (px) wrap.style.setProperty("--ofl-stroke", (vbW / px).toFixed(3));
  };
  setStroke();
  window.addEventListener("resize", setStroke, { passive: true });

  if (typeof gsap === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const out = wrap.querySelectorAll(".ofl-out");
  gsap.set(out, { strokeDasharray: 1, strokeDashoffset: 1 });

  // Beim Hineinscrollen zeichnet sich die Kontur Buchstabe für Buchstabe
  const play = () => {
    gsap.to(out, {
      strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut", stagger: .18,
      onComplete: () => gsap.set(out, { clearProps: "strokeDasharray,strokeDashoffset" }),
    });
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
  }, { rootMargin: "0px 0px -10% 0px" });
  io.observe(wrap);
}
