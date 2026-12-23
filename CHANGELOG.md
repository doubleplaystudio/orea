# Changelog

> 1.0.2 (Maßkette als Fortschritt) wurde wieder zurückgenommen.

## 1.0.16 – 2026-12-23
- Preloader: Maßlinie unter dem Logo entfernt (inkl. `data-ol-label`). Es bleiben die Hilfslinien um die Buchstaben.

## 1.0.15 – 2026-12-23
- Preloader: Koordinaten entfernt, nur noch die Maßlinie. Optional Text über `data-ol-label` am Loader.

## 1.0.14 – 2026-12-17
- Preloader: Koordinaten stehen unter der Maßlinie statt darüber.

## 1.0.13 – 2026-12-17
- Preloader: Bemaßung zeigt statt „420“ die Koordinaten des Standorts (LV95, gerundet):
  `E 2'680'844 · N 1'249'436`. Eigener Text über `data-ol-label` am Loader.
- (1.0.12 wurde als Tag ohne Änderungen angelegt und übersprungen.)

## 1.0.11 – 2026-12-17
- Skizze: Fortschrittskreis unten rechts (wie gessi.com), zeigt den Loop; Klick = Pause/Play.
  Abschalten mit `data-orea-progress="false"`, anpassbar über `--orea-progress-color/-size/-inset`.
- Footer-Logo aus dem Bundle genommen (Code bleibt im Repo).

## 1.0.10 – 2026-12-17
- Footer-Logo: Fade endet vor der Grundlinie, unten komplett ausgeblendet.

## 1.0.9 – 2026-12-17
- Footer-Logo nur noch als Kontur (Salbei 35 %), oben sichtbar, läuft nach unten aus.
  Keine Füllung, keine Hilfslinien. Beim Hineinscrollen zeichnet sich die Kontur. Farbe: `--ofl-line`.

## 1.0.8 – 2026-12-17
- Footer-Logo dunkel: Füllung 7 %, Kontur 16 %, Hilfslinien 9 % Salbei auf dem Footer-Grund.
  Anpassbar über `--ofl-fill`, `--ofl-line`, `--ofl-guide`.

## 1.0.7 – 2026-12-17
- Footer-Logo subtiler: nur noch Grundlinie + kurze Anschlagstriche, Linien 22 %, Kontur 50 %,
  Füllung bleibt bis knapp über die Mitte voll und läuft erst im unteren Drittel aus.

## 1.0.6 – 2026-12-17
- Footer-Logo: SVG kommt jetzt aus dem Bundle, das Embed ist nur noch ein leeres div.
  Grund: Webflow-Embeds sind auf 10.000 Zeichen begrenzt, das SVG wurde abgeschnitten.

## 1.0.5 – 2026-12-17
- Neu: Großes Footer-Logo „Skizze“ (Embed `04-footer-logo-embed.html`, `data-orea-footer-logo`).
  Oben gefüllt, nach unten Kontur + Hilfslinien wie im Preloader. Beim Hineinscrollen:
  Hilfslinien → Kontur zeichnet sich → Füllung läuft von oben ein. Kontur bei jeder Breite ≈ 1 px.

## 1.0.4 – 2026-12-17
- Fix: Bildwechsel in der Hero ging seit 1.0.3 nicht mehr (beim Auslagern des
  Cursor-Labels war die Variable für das aktive Wort mit entfernt worden).

## 1.0.3 – 2026-12-17
- Neu: Scroll-in „Maßlinie“ (`data-orea-reveal`). Hilfslinien zeichnen die Bildkanten
  (oben/unten als Maßlinien über das Bild hinaus), das Bild baut sich von unten im Rahmen
  auf (Zoom 1.08 → 1), Linien blenden aus, dann Headline und Tags. Blöcke einer Reihe
  starten versetzt (0,15 s). Bei „Bewegung reduzieren“ keine Animation.
- Cursor-Label als eigenes Modul (`data-orea-cursor="Explore"`), auf jedem Element nutzbar.
  Die Hero nutzt dasselbe Label.

## 1.0.1 – 2026-12-15
- Skizze: Rückweg ohne Zwischenstand mit harten Linien. Unter der noch voll deckenden
  Farbe gehen die Linien unsichtbar auf Vorzeichnungsstärke zurück, danach zieht sich
  die Farbe langsam (4,6 s) und gleichmäßig fleckig zurück und gibt direkt die blasse
  Vorzeichnung frei. Loop ≈ 25,5 s.

## 1.0.0 – 2026-12-15
- Erster Release als Bundle (`dist/orea.min.js`, `dist/orea.min.css`) für jsDelivr.
- Preloader „Technische Zeichnung“.
- Hero „Explore“: Bilder über dem Video, Hilfslinien am aktiven Wort, Kontur für die anderen;
  robust bei schnellem Wechsel (eigene Tweens statt `killTweensOf`).
- Skizzen-Animation: Strich für Strich, Aquarell, Rückweg über Papiernebel auf eine
  Vorzeichnung (nahtloser Loop); Hintergrund-Ebenen nur, wenn ein Bild hinterlegt ist.
