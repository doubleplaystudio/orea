/* OREA – Scroll-in „Maßlinie“
   Wie in der technischen Zeichnung: Jeder Block wird erst vermessen, dann
   gebaut. Beim Hineinscrollen zeichnen sich feine Hilfslinien entlang der
   Bildkanten (oben und unten etwas über das Bild hinaus, wie Maßlinien),
   das Bild baut sich in diesem Rahmen von unten nach oben auf, die Linien
   blenden aus, zuletzt kommen Headline und Tags.

   Attribute:
     data-orea-reveal                  → auf jeden Block (z. B. .link-block)
     data-orea-reveal-media            → optional: welches Element das Bild ist
                                         (Standard: .aspect-ratio, sonst das
                                         erste Bild-Elternelement)
     data-orea-reveal-text             → optional: welche Elemente nach dem Bild
                                         einblenden (Standard: Headlines + .tag)
   Blöcke, die gleichzeitig ins Bild kommen (eine Reihe), starten versetzt.
   Bei „Bewegung reduzieren“ bleibt alles sofort sichtbar.
*/
export function initReveal() {
  if (typeof gsap === "undefined") return;
  const blocks = [...document.querySelectorAll("[data-orea-reveal]")];
  if (!blocks.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const DRAW = 0.6;     // Hilfslinien
  const BUILD = 1.1;    // Bild
  const STAGGER = 0.15; // Versatz innerhalb einer Reihe

  const items = new Map();
  blocks.forEach((block) => {
    const media = block.querySelector("[data-orea-reveal-media]")
      || block.querySelector(".aspect-ratio")
      || block.querySelector("img")?.parentElement;
    if (!media) return;
    let text = [...block.querySelectorAll("[data-orea-reveal-text]")];
    if (!text.length) text = [...block.querySelectorAll("h1, h2, h3, h4, .tag")];
    const inner = media.firstElementChild || media;
    if (getComputedStyle(media).overflow !== "hidden") media.style.overflow = "hidden"; // Zoom bleibt im Bild

    // Bild und Zoom: geclippt wird das innere Element, damit der Rahmen sichtbar bleibt
    gsap.set(inner, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, transformOrigin: "50% 100%" });
    gsap.set(text, { autoAlpha: 0, y: 14 });
    items.set(block, { media, inner, text });
  });

  // Rahmen aus 4 Hilfslinien – liegt im Block über dem Bild und darf über die
  // Bildkanten hinausragen (oben/unten wie Maßlinien)
  const makeFrame = (block, media) => {
    if (getComputedStyle(block).position === "static") block.style.position = "relative";
    const b = block.getBoundingClientRect(), m = media.getBoundingClientRect();
    const frame = document.createElement("div");
    frame.className = "orea-reveal-frame";
    frame.setAttribute("aria-hidden", "true");
    Object.assign(frame.style, {
      left: m.left - b.left + "px", top: m.top - b.top + "px",
      width: m.width + "px", height: m.height + "px",
    });
    frame.innerHTML =
      '<i class="orea-reveal-line is-top"></i><i class="orea-reveal-line is-bottom"></i>' +
      '<i class="orea-reveal-line is-left"></i><i class="orea-reveal-line is-right"></i>';
    block.appendChild(frame);
    return frame;
  };

  const play = (block, delay) => {
    const it = items.get(block);
    if (!it) return;
    it.frame = makeFrame(block, it.media);
    [it.top, it.bottom, it.left, it.right] = it.frame.children;
    gsap.set([it.top, it.bottom], { scaleX: 0 });
    gsap.set([it.left, it.right], { scaleY: 0 });
    const tl = gsap.timeline({ delay, onComplete: () => {
      it.frame.remove();
      gsap.set(it.inner, { clearProps: "clipPath,transform,transformOrigin" });
    } });
    tl.to(it.top, { scaleX: 1, duration: DRAW, ease: "power2.inOut" }, 0)
      .to([it.left, it.right], { scaleY: 1, duration: DRAW, ease: "power2.inOut" }, DRAW * .35)
      .to(it.bottom, { scaleX: 1, duration: DRAW, ease: "power2.inOut" }, DRAW * .7)
      .to(it.inner, { clipPath: "inset(0% 0% 0% 0%)", duration: BUILD, ease: "power3.inOut" }, DRAW * .9)
      .to(it.inner, { scale: 1, duration: BUILD + .5, ease: "power2.inOut" }, DRAW * .9)
      .to(it.frame, { opacity: 0, duration: .5, ease: "power1.out" }, DRAW * .9 + BUILD * .75)
      .to(it.text, { autoAlpha: 1, y: 0, duration: .7, ease: "power3.out", stagger: .08 }, DRAW * .9 + BUILD * .55);
  };

  const io = new IntersectionObserver((entries) => {
    const hits = entries.filter((e) => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    hits.forEach((e, i) => { io.unobserve(e.target); play(e.target, i * STAGGER); });
  }, { rootMargin: "0px 0px -15% 0px", threshold: 0 });
  items.forEach((_, block) => io.observe(block));
}
