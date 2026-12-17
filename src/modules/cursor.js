/* OREA – Cursor-Label (gemeinsam für Hero und alle anderen Elemente)
   Nur Desktop (Maus/Trackpad). Auf Touch-Geräten passiert nichts.

   Über einem Element hängt ein kleines Label am Mauszeiger – nur solange
   die Maus bewegt wird; steht sie still, skaliert es weg.

   Attribute:
     data-orea-cursor="Explore"        → auf jedes Element (z. B. .link-block),
                                         Wert = Label-Text
     data-orea-cursor-idle="0.8"       → optional: Sekunden ohne Bewegung,
                                         bis das Label ausblendet
   Die Hero nutzt dasselbe Label über attachCursor() (siehe hero-explore.js).
*/
let api = null;

function create() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = (s) => (reduce ? 0.01 : s);

  const label = document.createElement("div");
  label.className = "orea-cursor";
  label.setAttribute("aria-hidden", "true");
  document.body.appendChild(label);

  const OFFSET = 18;
  const moveX = gsap.quickTo(label, "x", { duration: T(0.45), ease: "power3.out" });
  const moveY = gsap.quickTo(label, "y", { duration: T(0.45), ease: "power3.out" });
  let mx = 0, my = 0, visible = false, idleTimer = 0, owner = null;

  const place = (instant) => {
    const w = label.offsetWidth, h = label.offsetHeight;
    let x = mx + OFFSET, y = my + OFFSET;
    if (x + w > window.innerWidth - 12) x = mx - OFFSET - w;   // rechts kein Platz → links
    if (y + h > window.innerHeight - 12) y = my - OFFSET - h;  // unten kein Platz → oben
    if (instant) gsap.set(label, { x, y });
    else { moveX(x); moveY(y); }
  };
  const show = () => {
    if (visible) return;
    visible = true;
    gsap.to(label, { opacity: 1, scale: 1, duration: T(.35), ease: "back.out(2)", overwrite: "auto" });
  };
  const hide = () => {
    clearTimeout(idleTimer);
    if (!visible) return;
    visible = false;
    gsap.to(label, { opacity: 0, scale: .4, duration: T(.3), ease: "power2.in", overwrite: "auto" });
  };

  // Ein Label für die ganze Seite; das zuletzt betretene Element bestimmt den Text.
  const attach = (el, text, idleSec) => {
    const IDLE = (idleSec || 0.8) * 1000;
    el.addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      const fresh = owner !== el;
      if (fresh) { owner = el; label.textContent = text; }
      place(fresh || !visible);          // erster Kontakt: sofort an den Zeiger
      show();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(hide, IDLE);
    });
    el.addEventListener("pointerleave", () => {
      if (owner === el) { owner = null; hide(); }
    });
  };

  // Beim Scrollen bewegt sich das Element unter der stehenden Maus weg
  window.addEventListener("scroll", () => {
    if (!owner) return;
    const r = owner.getBoundingClientRect();
    if (mx < r.left || mx > r.right || my < r.top || my > r.bottom) { owner = null; hide(); }
  }, { passive: true });

  return { attach, hide };
}

export function getCursor() {
  if (typeof gsap === "undefined") return null;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return null; // nur Desktop
  return api || (api = create());
}

export function attachCursor(el, text, idleSec) {
  const c = getCursor();
  if (c) c.attach(el, text, idleSec);
  return c;
}

export function initCursor() {
  if (!getCursor()) return;
  document.querySelectorAll("[data-orea-cursor]").forEach((el) => {
    attachCursor(el, el.getAttribute("data-orea-cursor") || "Explore",
      parseFloat(el.getAttribute("data-orea-cursor-idle")) || 0.8);
  });
}
