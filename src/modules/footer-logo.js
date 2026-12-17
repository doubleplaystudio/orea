/* OREA – Großes Footer-Logo „Skizze“
   Embed: webflow/startseite/04-footer-logo-embed.html – nur ein leeres div mit
   data-orea-footer-logo. Das SVG kommt aus footer-logo-svg.js (Webflow-Embeds
   sind auf 10.000 Zeichen begrenzt, das Logo-SVG ist größer).

   Oben ist das Logo gefüllt, nach unten wird es zur technischen Zeichnung
   (Kontur + Hilfslinien wie im Preloader) – das macht das SVG allein.
   Dieses Modul hält die Kontur bei jeder Breite ≈ 1 px fein und spielt
   beim Hineinscrollen einmal den Aufbau ab:
   Hilfslinien → Kontur zeichnet sich → Füllung läuft von oben ein.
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

  const h = wrap.querySelectorAll(".ofl-guide--h");
  const v = wrap.querySelectorAll(".ofl-guide--v");
  const out = wrap.querySelectorAll(".ofl-out");
  const fill = wrap.querySelector(".ofl-fill");

  gsap.set(h, { scaleX: 0 });
  gsap.set(v, { scaleY: 0 });
  gsap.set(out, { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(fill, { clipPath: "inset(0% 0% 100% 0%)" });

  const play = () => {
    gsap.timeline()
      .to(h, { scaleX: 1, duration: 1.1, ease: "power2.inOut", stagger: .12 }, 0)
      .to(v, { scaleY: 1, duration: .9, ease: "power2.inOut", stagger: .05 }, .25)
      .to(out, { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", stagger: .15 }, .5)
      .to(fill, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "power3.inOut" }, 1.4)
      .add(() => gsap.set(out, { clearProps: "strokeDasharray,strokeDashoffset" }));
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
  }, { rootMargin: "0px 0px -10% 0px" });
  io.observe(wrap);
}
