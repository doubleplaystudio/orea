/* OREA – Preloader „Technische Zeichnung“ (Modul)
   Läuft nach Baseline (Seiten-Footer-Code steht unter dem Site-Footer-Code).
   Ablauf (≈ 5 s): Hilfslinien → Konturen → Füllung → Konstruktion aus
   → Buchstaben schieben sich aus der Maske → Loader fährt hoch.
   Beim Hochfahren: window.Baseline.preloaderDone() → H1 mit
   split-letter + trigger="preloader" läuft mit derselben Bewegung ein.
   Einmal pro Sitzung; Ausgang frühestens nach window.load.
*/
export function initPreloader() {
  const wrap = document.querySelector(".orea-loader[data-load-wrap]");
  if (!wrap) return;

  const done = () => {
    window.Baseline && window.Baseline.preloaderDone && window.Baseline.preloaderDone();
    // Für weitere Hero-Animationen (z. B. Bemaßung)
    window.__oreaHeroStarted = true;
    document.dispatchEvent(new Event("orea:hero-start"));
  };
  const skip = () => { wrap.style.display = "none"; done(); };

  // Einmal pro Sitzung
  const KEY = "orea-loader-seen";
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); } catch (e) {}
  if (seen || typeof gsap === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return skip();

  const NS = "http://www.w3.org/2000/svg";
  const svg = wrap.querySelector("svg");
  const C = svg.querySelector("[data-ol-construct]");
  const D = svg.querySelector("[data-ol-dims]");
  const letters = [...svg.querySelectorAll("[data-ol-letter]")].map(g => ({
    g, x: +g.dataset.x, y: +g.dataset.y, w: +g.dataset.w, h: +g.dataset.h,
    out: g.querySelector(".ol-out"), fill: g.querySelector(".ol-fill")
  }));

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  };
  const line = (x1, y1, x2, y2, p) => el("line", { x1, y1, x2, y2, class: "ol-ln" }, p);

  // Zeitachse in „Entwurfs-Sekunden“; S streckt auf 4 s Aufbau
  const S = 4 / 2.8;
  const build = gsap.timeline({ paused: true, defaults: { ease: "power3.inOut" } });
  const draw = (n, s, d, to = 1) => {
    // Als SVG-Attribut animieren: GSAP interpoliert die CSS-Eigenschaft bei pathLength nicht
    n.setAttribute("pathLength", 1);
    n.setAttribute("stroke-dasharray", "1 1");
    n.setAttribute("stroke-dashoffset", "1");
    gsap.set(n, { opacity: 0 });
    build.set(n, { opacity: to }, s * S).to(n, { attr: { "stroke-dashoffset": 0 }, duration: d * S }, s * S);
  };

  // Hilfslinien
  const TOP = 1.5, BASE = 99.1, MID = (TOP + BASE) / 2;
  [TOP, MID, BASE].forEach((y, i) => draw(line(-60, y, 480, y, C), i * .06, .6, .3));
  letters.forEach((L, i) => [L.x, L.x + L.w].forEach((x, j) => draw(line(x, -30, x, 130, C), .12 + i * .05 + j * .03, .55, .2)));
  draw(el("ellipse", { cx: 49.32, cy: 50.35, rx: 49.32, ry: 48.77, class: "ol-ln" }, C), .3, .7, .4);
  letters.forEach((L, i) => {
    const cx = L.x + L.w / 2, cy = L.y + L.h / 2;
    draw(line(cx - 8, cy, cx + 8, cy, C), .35 + i * .05, .2, .6);
    draw(line(cx, cy - 8, cx, cy + 8, C), .38 + i * .05, .2, .6);
  });

  // Bemaßungslinie unter dem Logo, beschriftet mit den Koordinaten des Standorts
  // (Schweizer Landeskoordinaten LV95, gerundet). Anderer Text: data-ol-label am Loader.
  const y = 122;
  draw(line(0, 104, 0, y + 4, D), .8, .3, .45);
  draw(line(420, 104, 420, y + 4, D), .82, .3, .45);
  draw(line(0, y, 420, y, D), .9, .45, .7);
  draw(line(-5, y + 5, 5, y - 5, D), 1.25, .12, .9);
  draw(line(415, y + 5, 425, y - 5, D), 1.28, .12, .9);
  const label = el("text", { x: 210, y: y + 22, "text-anchor": "middle", opacity: 0 }, D);   // unter der Maßlinie
  label.textContent = wrap.getAttribute("data-ol-label") || "E 2'680'844 · N 1'249'436";
  build.to(label, { opacity: .85, duration: .3 * S }, 1.2 * S);

  // Konturen, dann Füllung
  letters.forEach((L, i) => {
    draw(L.out, .4 + i * .12, .9, 1);
    build.to(L.fill, { opacity: 1, duration: .45 * S }, (1.45 + i * .07) * S);
  });

  // Konstruktion tritt zurück
  build.to(letters.map(L => L.out), { opacity: 0, duration: .4 * S }, 1.95 * S)
       .to(D, { opacity: 0, duration: .55 * S }, 2.0 * S)
       .to(C, { opacity: 0, duration: .6 * S }, 2.05 * S);

  // Ausgang: Buchstaben aus der Maske, Loader fährt hoch, Hero startet
  const exit = gsap.timeline({ paused: true });
  exit.to(letters.map(L => L.g), { y: "-=104", duration: .46, ease: "power4.in", stagger: .08 })
      .add("lift", .5)
      .call(done, null, "lift")
      .to(wrap.querySelector("[data-load-bg]"), { yPercent: -101, duration: .5, ease: "power3.inOut" }, "lift")
      .set(wrap, { display: "none" })
      .call(() => {
        window.lenis && window.lenis.start && window.lenis.start();
        // Safari Fix: Sticky & Scroll-Animationen neu berechnen
        requestAnimationFrame(() => { window.scrollTo(0, 0); window.ScrollTrigger && ScrollTrigger.refresh(); });
      });

  // Start
  window.lenis && window.lenis.stop && window.lenis.stop();
  const built = new Promise(r => build.eventCallback("onComplete", r));
  const loaded = document.readyState === "complete" ? Promise.resolve() : new Promise(r => window.addEventListener("load", r, { once: true }));
  build.play();
  Promise.all([built, loaded]).then(() => exit.play());
}
