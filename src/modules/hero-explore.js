/* OREA – Hero „Explore“ (Modul, unter dem Preloader-Code)
   Nur Desktop (Maus/Trackpad). Auf Touch-Geräten passiert nichts.

   1) Cursor-Label: In der Hero hängt „Explore“ am Mauszeiger – nur solange
      die Maus bewegt wird; steht sie still, skaliert es weg.
   2) Über einem Wort der Headline blendet das passende Bild über das Video
      und füllt den ganzen Hintergrund. Wie in der technischen Zeichnung im
      Preloader: Am aktiven Wort zeichnen sich Hilfslinien (Versalhöhe,
      Grundlinie, Anschlagstriche), die anderen Wörter werden zur Kontur.

   Attribute:
     data-hero-explore                  → auf die Hero-Section
     data-hero-explore-text="Explore"   → optional: Label-Text
     data-hero-explore-idle="0.8"       → optional: Sekunden ohne Bewegung,
                                          bis das Label ausblendet
     data-hero-words                    → auf die H1 (Wörter = Hover-Ziele;
                                          funktioniert mit split-letter)
     data-hero-links="/a|/b|/c"         → optional, auf der H1: Link je Wort
     data-hero-image="1"                → auf jedes Bild (1 = erstes Wort …).
                                          Das Script legt die Bilder direkt über
                                          das Video, so laufen sie in der
                                          Parallax mit.
*/
export function initHeroExplore() {
  if (typeof gsap === "undefined") return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return; // nur Desktop

  const hero = document.querySelector("[data-hero-explore]");
  if (!hero) return;
  const head = hero.querySelector("[data-hero-words]:not(img)") || document.querySelector("[data-hero-words]:not(img)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = (s) => (reduce ? 0.01 : s);

  /* ---------- Bilder über das Video legen ---------- */
  const video = hero.querySelector("video");
  const media = video ? video.parentElement : null;
  const images = {};
  hero.querySelectorAll("img[data-hero-image]").forEach((img) => {
    const i = parseInt(img.getAttribute("data-hero-image"), 10) - 1;
    if (media) media.appendChild(img);           // gleiche Fläche + gleiche Parallax wie das Video
    img.loading = "eager";
    images[i] = img;
  });
  if (media) media.classList.add("orea-hero-media");

  /* ---------- Cursor-Label ---------- */
  const label = document.createElement("div");
  label.className = "orea-cursor";
  label.setAttribute("aria-hidden", "true");
  label.textContent = hero.getAttribute("data-hero-explore-text") || "Explore";
  document.body.appendChild(label);

  const OFFSET = 18;
  const moveX = gsap.quickTo(label, "x", { duration: T(0.45), ease: "power3.out" });
  const moveY = gsap.quickTo(label, "y", { duration: T(0.45), ease: "power3.out" });
  let mx = 0, my = 0, active = -1;
  const place = (instant) => {
    const w = label.offsetWidth, h = label.offsetHeight;
    let x = mx + OFFSET, y = my + OFFSET;
    if (x + w > window.innerWidth - 12) x = mx - OFFSET - w;   // rechts kein Platz → links
    if (y + h > window.innerHeight - 12) y = my - OFFSET - h;  // unten kein Platz → oben
    if (instant) gsap.set(label, { x, y });
    else { moveX(x); moveY(y); }
  };

  /* ---------- Sichtbarkeit: nur bei Bewegung ---------- */
  const IDLE = (parseFloat(hero.getAttribute("data-hero-explore-idle")) || 0.8) * 1000;
  let inside = false, visible = false, idleTimer = 0;
  const show = () => {
    if (visible) return;
    visible = true;
    gsap.to(label, { opacity: 1, scale: 1, duration: T(.35), ease: "back.out(2)", overwrite: "auto" });
  };
  const hide = () => {
    if (!visible) return;
    visible = false;
    gsap.to(label, { opacity: 0, scale: .4, duration: T(.3), ease: "power2.in", overwrite: "auto" });
  };

  hero.addEventListener("pointermove", (e) => {
    mx = e.clientX; my = e.clientY;
    place(!inside); // erster Kontakt: sofort an den Zeiger
    inside = true;
    show();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(hide, IDLE);
  });
  hero.addEventListener("pointerleave", () => {
    inside = false;
    clearTimeout(idleTimer);
    setActive(-1);
    hide();
  });
  window.addEventListener("scroll", () => {
    if (inside && hero.getBoundingClientRect().bottom < 0) hero.dispatchEvent(new PointerEvent("pointerleave"));
  }, { passive: true });

  /* ---------- Technische Zeichnung ----------
     Wie im Preloader:
     - inaktive Wörter: Füllung weg, nur noch Kontur (Buchstabe für Buchstabe
       von links nach rechts)
     - aktives Wort: Hilfslinien auf Versalhöhe und Grundlinie, die sich über
       das Wort hinaus zeichnen, und Anschlagstriche an den Enden */
  const INK = "rgba(220, 228, 215, .85)";   // Konturfarbe (Salbei Hell)
  const metrics = (w) => {
    // Versalhöhe und Grundlinie aus der echten Schrift messen
    const cs = getComputedStyle(w);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText("H");
    const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * .9;
    const desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * .25;
    const lh = w.offsetHeight;
    const base = (lh - (asc + desc)) / 2 + asc;                 // Grundlinie ab Oberkante
    const cap = base - (m.actualBoundingBoxAscent || asc * .72); // Versalhöhe ab Oberkante
    return { base, cap, lh };
  };
  const guides = new Map();
  const getGuides = (w) => {
    if (guides.has(w)) return guides.get(w);
    const { base, cap, lh } = metrics(w);
    const mk = (cls, css) => { const d = document.createElement("span"); d.className = "orea-guide " + cls; d.setAttribute("aria-hidden", "true"); Object.assign(d.style, css); w.appendChild(d); return d; };
    const g = {
      h: [mk("orea-guide--h", { top: cap + "px" }), mk("orea-guide--h", { top: base + "px" })],
      v: [mk("orea-guide--v", { left: "0px", top: (cap - 10) + "px", height: (base - cap + 20) + "px" }),
          mk("orea-guide--v", { right: "0px", top: (cap - 10) + "px", height: (base - cap + 20) + "px" })],
    };
    guides.set(w, g);
    return g;
  };
  // Neu messen, wenn sich die Schriftgröße ändert (Fit Text); aktive Linien sofort wieder zeigen
  window.addEventListener("resize", () => {
    guides.forEach((g, w) => {
      (g.tweens || []).forEach((t) => t.kill()); [...g.h, ...g.v].forEach((d) => d.remove());
      guides.delete(w);
      if (w.dataset.guides === "1") { const n = getGuides(w); gsap.set(n.h, { scaleX: 1 }); gsap.set(n.v, { scaleY: 1 }); }
    });
  });

  // Kontur an/aus (inaktive Wörter)
  // Robust bei schnellem Wechsel: Jedes Wort merkt sich seine laufenden Tweens
  // und beendet sie, bevor ein neuer startet (killTweensOf erwischt gestaffelte
  // Tweens nicht zuverlässig). Die Konturbreite bleibt dauerhaft gesetzt, nur
  // die Farben wechseln – so kann kein Buchstabe ohne Füllung UND ohne Kontur
  // hängen bleiben.
  const NO_INK = "rgba(220, 228, 215, 0)";
  const lettersOf = (w) => {
    if (w._letters) return w._letters;
    const chars = w.querySelectorAll(":scope > div:not(.orea-guide)");
    w._letters = chars.length ? Array.from(chars) : [w];
    w._fill = getComputedStyle(w).color;
    gsap.set(w._letters, { webkitTextStrokeWidth: "1px", webkitTextStrokeColor: NO_INK });
    return w._letters;
  };
  const outline = (w, on) => {
    const letters = lettersOf(w);
    if (w._outlineTween) w._outlineTween.kill();
    w._outlineTween = gsap.to(letters, {
      webkitTextFillColor: on ? "rgba(0, 0, 0, 0)" : w._fill,
      webkitTextStrokeColor: on ? INK : NO_INK,
      duration: T(.35), stagger: T(on ? .025 : .015), ease: "power2.out",
    });
  };
  // Hilfslinien an/aus (aktives Wort) – ebenfalls erst die eigenen laufenden
  // Tweens beenden, sonst kann ein verzögertes Einblenden nach dem Ausblenden
  // noch starten
  const guideLines = (w, on) => {
    if (reduce) return;
    const g = on ? getGuides(w) : guides.get(w);
    if (!g) return;
    (g.tweens || []).forEach((t) => t.kill());
    if (on) {
      gsap.set(g.h, { transformOrigin: "0% 50%" });
      g.tweens = [
        gsap.to(g.h, { scaleX: 1, duration: .8, stagger: .12, ease: "power3.inOut" }),
        gsap.to(g.v, { scaleY: 1, duration: .5, stagger: .1, delay: .35, ease: "power2.out" }),
      ];
    } else {
      gsap.set(g.h, { transformOrigin: "100% 50%" });
      g.tweens = [
        gsap.to(g.h, { scaleX: 0, duration: T(.4), ease: "power2.in" }),
        gsap.to(g.v, { scaleY: 0, duration: T(.25), ease: "power2.in" }),
      ];
    }
  };
  let draftTimer = 0;

  /* ---------- Wörter ↔ Hintergrundbild ---------- */
  const words = () => (head ? Array.from(head.querySelectorAll(".line > div")) : []);
  const indexOf = (target) => {
    const w = target.closest && target.closest(".line > div");
    return w && head && head.contains(w) ? words().indexOf(w) : -1;
  };
  const links = head ? (head.getAttribute("data-hero-links") || "").split("|").map(s => s.trim()) : [];

  function setActive(i) {
    if (i === active) return;
    active = i;
    const on = i >= 0;

    // Wörter: aktives bekommt Hilfslinien, die anderen werden zur Kontur
    clearTimeout(draftTimer);
    if (on) head.classList.add("is-drafting");
    else draftTimer = setTimeout(() => head.classList.remove("is-drafting"), 600);
    words().forEach((w, k) => {
      const outlined = on && k !== i, guided = k === i;
      if (outlined !== (w.dataset.outline === "1")) { w.dataset.outline = outlined ? "1" : ""; outline(w, outlined); }
      if (guided !== (w.dataset.guides === "1")) { w.dataset.guides = guided ? "1" : ""; guideLines(w, guided); }
    });

    // Hintergrund: passendes Bild über das Video blenden, sonst wieder Video
    Object.keys(images).forEach((k) => gsap.to(images[k], {
      opacity: +k === i ? 1 : 0, duration: T(.7), ease: "power2.out", overwrite: "auto",
    }));
  }

  if (!head) return;
  // Zwischen den Wörtern (Leerraum) das aktive Wort halten – kein Flackern
  head.addEventListener("pointermove", (e) => {
    const i = indexOf(e.target);
    if (i >= 0) setActive(i);
  });
  head.addEventListener("pointerleave", () => setActive(-1));
  head.addEventListener("click", (e) => {
    const i = indexOf(e.target);
    if (i >= 0 && links[i]) window.location.href = links[i];
  });
}
