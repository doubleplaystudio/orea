/* OREA – Skizzen-Animation · Modul
      Braucht GSAP – kommt über Baseline.

   Ablauf im Loop (~24 s), startet, sobald die Section ins Bild kommt:
   1) Die Skizze entsteht Strich für Strich wie von Hand
      (Konstruktion → Einbauten → Details)
   2) Farbe läuft fleckig ins Papier, Kontaktschatten am Boden
   3) Unter der Farbe (unsichtbar) gehen die Linien auf Vorzeichnungsstärke
      zurück; dann zieht sich die Farbe langsam fleckig zurück und gibt
      direkt die blasse Vorzeichnung frei – ohne Zwischenstand mit harten Linien
   4) Der Stift zieht die Skizze über der Vorzeichnung neu → kein leeres Blatt
   Fortschritt: Unter der Skizze zeichnet sich eine Maßkette mit
   (Skizze · Farbe · Entwurf), wie die Bemaßung einer technischen Zeichnung.
   Tiefe: Die Kamera driftet langsam und folgt leicht der Maus
   (optional Horizont und frühere Entwürfe im Hintergrund, siehe Embed).
*/
export function initSketch() {
  const root = document.querySelector("[data-orea-sketch]");
  if (!root || typeof gsap === "undefined") return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const src = (k) => root.getAttribute("data-src-" + k);
  const DRAW_SECONDS = 11.6;   // Länge der Zeichnung laut Zeit-Karte (orea-skizze-reihenfolge.png)

  /* ---------- Ebenen aufbauen (Hintergrund nur, wenn ein Bild hinterlegt ist) ---------- */
  const layer = (name, key) => src(key)
    ? `<div class="orea-sketch__layer orea-sketch__${name}"><img alt="" src="${src(key)}"></div>` : "";
  root.innerHTML = `
    <div class="orea-sketch__world">
      ${layer("horizon", "horizon")}
      ${layer("draft1", "draft1")}
      ${layer("draft2", "draft2")}
      <div class="orea-sketch__layer orea-sketch__sheet"><canvas></canvas>${reduce ? "" : `
        <div class="orea-sketch__dim">
          <span class="orea-sketch__dim-base"></span>
          <span class="orea-sketch__dim-fill"></span>
        </div>`}</div>
    </div>`;
  const world = root.querySelector(".orea-sketch__world");
  const sheet = root.querySelector(".orea-sketch__sheet");
  const canvas = sheet.querySelector("canvas");
  const section = root.closest("section, .default-section") || root.parentElement;

  /* =========================================================
     WebGL-Shader für die Skizze
     - uDraw: Zeit-Karte (16 Bit in R/G): jedes Linien-Pixel weiß,
              wann der Stift dort ist
     - uWash: Farbe in Flecken, harte Kanten, Pigment am Rand,
              dazu ein Aquarell-Kontaktschatten am Boden
              (rückwärts: die Flecken ziehen sich wieder zusammen)
     - uFade: Papiernebel steigt von unten auf, die Linien sinken darin
              auf die Stärke der Vorzeichnung zurück
     - uTrace: blasse Vorzeichnung (Bleistiftspur) unter noch nicht
              gezeichneten Linien – ab dem zweiten Durchlauf
     Ausgabe mit Transparenz, damit die Ebenen dahinter durchscheinen.
     Gerendert wird nur, wenn sich ein Wert ändert.
     ========================================================= */
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true });
  if (!gl) return;
  const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }`;
  const FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    varying vec2 v;
    uniform sampler2D tLine, tColor, tOrder, tShadow;
    uniform float uDraw, uWash, uFade, uTrace;
    uniform vec2 uRes;
    uniform vec3 uPaper;

    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= .5; } return s; }
    float reveal(float field, float p, float soft){ float t = mix(-.1, 1.1, p); return 1. - smoothstep(t - soft, t, field); }

    void main(){
      vec2 uv = v;
      vec2 q = vec2(uv.x * uRes.x / uRes.y, uv.y);

      // Linien, Strich für Strich – über der blassen Vorzeichnung
      const float TRACE = .14;                                  // Stärke der Vorzeichnung
      float ink = 1. - texture2D(tLine, uv).r;
      vec2 o = texture2D(tOrder, uv).rg;
      float tPix = (o.r * 255. * 256. + o.g * 255.) / 65535.;
      float drawn = 1. - smoothstep(uDraw - .004, uDraw, tPix);
      // Nebel: steigt von unten auf, wolkiger Rand
      float fogField = .55 * (1. - uv.y) + .45 * fbm(q * 2.2 + 17.);
      float fog = reveal(fogField, uFade, .12);                 // unten zuerst
      float l = ink * max(drawn * mix(1., TRACE, fog), uTrace * TRACE);

      // Farbe
      vec3 col = texture2D(tColor, uv).rgb;
      float lum = dot(col, vec3(.299, .587, .114));
      col = mix(col, vec3(1.), smoothstep(.9, .97, lum));
      float w = .7 * fbm(q * 4.2 + 11.) + .3 * fbm(q * 1.3 + 2.);
      float mw = reveal(w, uWash, .018);
      float rim = mw * (1. - reveal(w, uWash - .035, .02));
      float gran = 1. - .05 * (1. - lum) * n(q * 260.);
      float pig = clamp((1. - lum) * 2.5, 0., 1.);
      vec3 wash = mix(vec3(1.), col * gran, mw) * (1. - .18 * rim * pig);

      // Kontaktschatten, kommt mit der Farbe
      float sh = 1. - texture2D(tShadow, uv).r;
      float ms = reveal(.6 * fbm(q * 3. + 5.) + .4 * uv.x, uWash * 1.1 - .05, .03);
      sh *= ms * (.45 + .55 * fbm(q * 7.)) * .7;
      vec3 shade = vec3(1.) - sh * vec3(.85, .75, .7);

      vec3 c = wash * shade * (1. - l * (1. - mw));
      float a = clamp(1. - min(c.r, min(c.g, c.b)), 0., 1.);
      gl_FragColor = vec4(uPaper * (c - 1. + a), a);
    }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error("[orea-sketch]", gl.getShaderInfoLog(o)); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (k) => gl.getUniformLocation(prog, k);

  const state = { draw: 0, wash: 0, fade: 0, trace: 0 };
  let ready = false, last = "";
  const render = () => {
    if (!ready) return;
    const key = [state.draw.toFixed(5), state.wash.toFixed(4), state.fade.toFixed(4), state.trace].join("|");
    if (key === last) return;
    last = key;
    gl.uniform1f(U("uDraw"), state.draw);
    gl.uniform1f(U("uWash"), state.wash);
    gl.uniform1f(U("uFade"), state.fade);
    gl.uniform1f(U("uTrace"), state.trace);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.offsetWidth * dpr); canvas.height = Math.round(canvas.offsetHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U("uRes"), canvas.width, canvas.height);
    const hex = (getComputedStyle(root).getPropertyValue("--orea-paper").trim() || "#F1F3EC").replace("#", "");
    gl.uniform3f(U("uPaper"), ...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
    last = ""; render();
  };
  const loadTex = (url, unit, name, nearest) => new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";               // Webflow-CDN: nötig für WebGL
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      const f = nearest ? gl.NEAREST : gl.LINEAR;   // Zeit-Karte nicht interpolieren
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.uniform1i(U(name), unit); res();
    };
    img.onerror = () => rej(new Error("[orea-sketch] Bild lädt nicht: " + url));
    img.src = url;
  });

  /* ---------- Kamera: langsame Drift + leichte Maus-Parallaxe ---------- */
  const cam = { rx: 0, ry: -1.3, mx: 0, my: 0 };
  const applyCam = () => {
    world.style.transform =
      `translateZ(-60px) rotateX(${(cam.rx + cam.my).toFixed(3)}deg) rotateY(${(cam.ry + cam.mx).toFixed(3)}deg)`;
  };
  const drift = [];
  if (!reduce) {
    drift.push(gsap.to(cam, { ry: 1.3, duration: 9, ease: "sine.inOut", yoyo: true, repeat: -1, onUpdate: applyCam, paused: true }));
    drift.push(gsap.to(cam, { rx: -1.4, duration: 7, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true }));
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const toX = gsap.quickTo(cam, "mx", { duration: 1.6, ease: "power3.out", onUpdate: applyCam });
      const toY = gsap.quickTo(cam, "my", { duration: 1.6, ease: "power3.out" });
      section.addEventListener("pointermove", (e) => {
        const r = section.getBoundingClientRect();
        toX(((e.clientX - r.left) / r.width - .5) * 5);
        toY(-((e.clientY - r.top) / r.height - .5) * 3);
      });
    }
  }
  applyCam();

  /* ---------- Loop: zeichnen → kolorieren → zurück auf die Vorzeichnung ----------
     Ende und Anfang sehen gleich aus (nur Vorzeichnung), daher keine Naht.
     Der erste Durchlauf startet auf leerem Papier, ab dem zweiten liegt die
     Vorzeichnung darunter (trace = 1, gesetzt beim Wiederholen).          */
  const tl = gsap.timeline({ paused: true, repeat: -1, onUpdate: render,
    onRepeat: () => { state.trace = 1; render(); } })
    .set(state, { draw: 0, fade: 0 })
    .to(state, { draw: 1.002, duration: DRAW_SECONDS, ease: "none" })           // Stift (Tempo steckt in der Zeit-Karte)
    .addLabel("farbe", "+=.7")
    .to(state, { wash: 1, duration: 4.8, ease: "power1.inOut" }, "farbe")       // Farbe läuft ein
    // Reset: solange die Farbe noch voll deckt, sind die gezeichneten Linien
    // unsichtbar (die Linien liefert der farbige Scan). Genau dann gehen sie
    // auf Vorzeichnungsstärke zurück – unbemerkt. Danach zieht sich die Farbe
    // langsam zurück und gibt direkt die blasse Vorzeichnung frei.
    .addLabel("entwurf", "+=2.8")
    .set(state, { fade: 1 }, "entwurf")
    // Farbe zieht sich langsam zurück – nur im Bereich, in dem die Flecken
    // tatsächlich wechseln (.70 → .33), damit es gleichmäßig über die Dauer läuft
    .fromTo(state, { wash: .70 }, { wash: .33, duration: 4.6, ease: "none", immediateRender: false })
    .set(state, { wash: 0 })
    .to({}, { duration: 1 });                                                   // kurz nur Vorzeichnung

  /* ---------- Fortschritt: Maßkette unter der Skizze ----------
     Drei Abschnitte, so lang wie die Phasen dauern. Die Grundlinie ist blass
     wie die Vorzeichnung, darüber zeichnet sich die Linie synchron zum Ablauf.
     In der Phase „Entwurf“ verblasst sie zusammen mit der Farbe – beim
     nächsten Durchlauf beginnt sie unsichtbar bei null, also ohne Sprung. */
  const dim = sheet.querySelector(".orea-sketch__dim");
  let updateDim = () => {};
  if (dim) {
    const T = tl.duration();
    const bounds = [0, tl.labels.farbe, tl.labels.entwurf, T];
    const names = ["Skizze", "Farbe", "Entwurf"];
    const pct = (t) => (t / T * 100).toFixed(3) + "%";
    // Anschlagstriche an jeder Grenze, schräge Maßstriche an den Enden
    bounds.forEach((b, i) => {
      const tick = document.createElement("span");
      tick.className = "orea-sketch__dim-tick" + (i === 0 || i === bounds.length - 1 ? " is-end" : "");
      tick.style.left = pct(b);
      dim.appendChild(tick);
    });
    const labels = names.map((n, i) => {
      const l = document.createElement("span");
      l.className = "orea-sketch__dim-label";
      l.textContent = n;
      l.style.left = pct((bounds[i] + bounds[i + 1]) / 2);
      dim.appendChild(l);
      return l;
    });
    const fill = dim.querySelector(".orea-sketch__dim-fill");
    let phase = -1;
    updateDim = () => {
      const t = tl.time();
      fill.style.transform = `scaleX(${(t / T).toFixed(4)})`;
      // In der Entwurfsphase mit der Farbe verblassen
      const out = t > bounds[2] ? (t - bounds[2]) / (T - bounds[2]) : 0;
      fill.style.opacity = (1 - Math.min(1, out * 1.15)).toFixed(3);
      const p = t < bounds[1] ? 0 : t < bounds[2] ? 1 : 2;
      if (p !== phase) { phase = p; labels.forEach((l, i) => l.classList.toggle("is-active", i === p)); }
    };
    tl.eventCallback("onUpdate", () => { render(); updateDim(); });
    updateDim();
  }

  /* ---------- Start erst, wenn die Section im Bild ist; außerhalb pausieren ---------- */
  let visible = false, started = false;
  const sync = () => {
    if (!ready) return;
    if (reduce) { Object.assign(state, { draw: 1.002, wash: 1, fade: 0, trace: 0 }); last = ""; return render(); }
    if (visible) {
      if (!started) { started = true; tl.play(0); } else tl.resume();
      drift.forEach((t) => t.resume());
    } else {
      tl.pause(); drift.forEach((t) => t.pause());
    }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: .25 }).observe(root);

  Promise.all([
    loadTex(src("lines"), 0, "tLine"),
    loadTex(src("color"), 1, "tColor"),
    loadTex(src("order"), 2, "tOrder", true),
    loadTex(src("shadow"), 3, "tShadow"),
  ]).then(() => { ready = true; resize(); sync(); })
    .catch((err) => console.error(err));
  new ResizeObserver(resize).observe(canvas);
}
