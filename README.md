# Orea – Website-Relaunch

Custom Code für die Webflow-Seite von Orea (orea-living.com), gebaut auf dem
Double-Play-Framework [Baseline](https://github.com/doubleplaystudio/baseline).

Staging: https://orea-relaunch.webflow.io/

## Einbau in Webflow (Startseite)

Wie bei Baseline: Code liegt hier, Webflow lädt ihn über jsDelivr.

| Wo | Was |
|---|---|
| Page Settings → Inside `<head>` | `webflow/startseite/head.html` (orea.min.css) |
| Page Settings → Before `</body>` | `webflow/startseite/footer.html` (orea.min.js), Baseline muss vorher geladen sein |
| Code Embed, erstes Element im Body | `webflow/startseite/01-preloader-embed.html` (nur Markup) |
| Code Embed, erstes Element in der Section „Mit Liebe zum Handwerk“ | `webflow/startseite/03-skizze-embed.html` (nur Markup + Bild-Links) |

Die Hero „Explore“ braucht kein Embed, nur die Attribute (siehe unten).

## Entwickeln & Releases

```
src/index.js            Einstieg, startet die Module
src/modules/            preloader.js, hero-explore.js, sketch.js
src/css/                Styles je Modul (index.css bündelt sie)
dist/                   gebaute Dateien – nicht von Hand bearbeiten
```

1. Nur in `src/` arbeiten. `npm install` einmalig, dann `npm run build`
   (oder `npm run watch`). Nach dem Push auf `main` baut eine GitHub Action
   `dist/` automatisch, wenn es nicht schon gebaut ist.
2. Version in `package.json` hochzählen, committen und pushen.
3. Auf GitHub einen Release mit dem Tag anlegen (`v1.0.1` …) – **bevor** die neue
   Version irgendwo aufgerufen wird, sonst cached jsDelivr einen 404.
4. In Webflow die Versionsnummer in head.html und footer.html tauschen.
   jsDelivr cached feste Versionen dauerhaft – deshalb immer neue Version
   statt `@main`. Hängt trotzdem ein 404 im Cache:
   `https://purge.jsdelivr.net/gh/doubleplaystudio/orea@VERSION/dist/orea.min.js`
   (und dasselbe für `orea.min.css`) aufrufen.

Weitere Ordner: `assets/skizze/` (Bilder, liegen auch in den Webflow-Assets),
`tools/skizze/` (Zeichenreihenfolge erzeugen), `prototypes/` (zum Anschauen).

## 01 · Preloader „Technische Zeichnung“

Das Logo baut sich wie eine technische Zeichnung auf: Hilfslinien, Kreis,
Bemaßung, Konturen, Füllung (≈ 4 s). Danach schieben sich die Buchstaben aus
einer Maske nach oben, der Loader fährt hoch und `window.Baseline.preloaderDone()`
startet die Hero-Headline (`split-letter` + `trigger="preloader"`).
Einmal pro Sitzung (`sessionStorage`), bei reduzierter Bewegung übersprungen.

## 02 · Hero „Explore“ (nur Desktop)

- „Explore“-Label am Mauszeiger, nur solange sich die Maus bewegt.
- Über einem Wort der Headline blendet das passende Bild über das Video
  (die Bilder werden in den Video-Container gehängt und laufen in der Parallax mit).
- Das aktive Wort bekommt Hilfslinien (Versalhöhe, Grundlinie, Anschlagstriche),
  die anderen Wörter werden zur Kontur – wie im Preloader.

Attribute: `data-hero-explore` (Section), `data-hero-words` (H1),
`data-hero-image="1…n"` (Bilder), optional `data-hero-links="/a|/b|/c"`,
`data-hero-explore-text`, `data-hero-explore-idle`. Details im Dateikopf.

Hinweis: `gsap.killTweensOf()` beendet gestaffelte Tweens (`stagger`) in
GSAP 3.15 nicht zuverlässig. Das Script merkt sich deshalb seine Tweens
selbst und beendet sie gezielt.

## 03 · Skizzen-Animation „Mit Liebe zum Handwerk“

WebGL-Shader, Loop ≈ 25,5 s, startet erst, wenn die Section im Bild ist:

1. Die Skizze entsteht Strich für Strich wie von Hand (Konstruktion → Einbauten → Details).
2. Farbe läuft fleckig ein (Aquarell, Pigment am Rand), Kontaktschatten am Boden.
3. Unter der noch deckenden Farbe gehen die Linien unsichtbar auf eine blasse
   Vorzeichnung zurück; dann zieht sich die Farbe langsam fleckig zurück.
4. Der Stift zieht die Skizze über der Vorzeichnung neu – kein leeres Blatt.

Gerendert wird nur, wenn sich ein Wert ändert; außerhalb des Viewports pausiert alles.

Unten rechts zeigt ein Fortschrittskreis den Loop, Klick = Pause/Play. Abschalten mit
`data-orea-progress="false"` am Embed; Farbe/Größe/Abstand: `--orea-progress-color`,
`--orea-progress-size`, `--orea-progress-inset`.

### Assets

| Datei | Zweck |
|---|---|
| `orea-skizze-linien.png` | Linienfassung (Fineliner-Stil) |
| `orea-skizze-farbe.jpg` | kolorierte Skizze |
| `orea-skizze-reihenfolge.png` | Zeit-Karte: wann jedes Linien-Pixel gezeichnet wird (16 Bit in R/G) – **nie komprimieren oder in WebP umwandeln** |
| `orea-skizze-schatten.png` | Kontaktschatten unter der Insel |
| `orea-skizze-horizont.png`, `-entwurf-1/-2.png` | optionaler Hintergrund (aktuell aus) |

### Zeichenreihenfolge neu erzeugen

`tools/skizze/zeitkarte.py` zerlegt die Linienfassung in Striche, verbindet sie
an Kreuzungen, ordnet sie wie ein Zeichner und schreibt die Zeit-Karte.
Erwartet `img/s2-lines.png` im Arbeitsordner und schreibt `img/s2-order.png`;
die ausgegebene Gesamtdauer muss in `DRAW_SECONDS` im Footer-Code stehen (aktuell 11,6 s).

```
pip install opencv-python scikit-image numpy
python zeitkarte.py
```

## Prototypen

- `prototypes/skizze/` – die Skizzen-Animation mit lokalen Bildern und dem
  gebauten Bundle (über einen lokalen Server öffnen, z. B. `npx serve .` im Repo-Ordner).
- `prototypes/logo-animation/` – Preloader-Animation als Einzelseite.

## 04 · Scroll-in „Maßlinie“

Jeder Block wird erst vermessen, dann gebaut: Hilfslinien zeichnen die Bildkanten
(oben/unten ragen sie wie Maßlinien über das Bild hinaus), das Bild baut sich in diesem
Rahmen von unten auf, die Linien blenden aus, zuletzt kommen Headline und Tags.
Blöcke einer Reihe starten versetzt.

Attribute: `data-orea-reveal` (Block). Optional `data-orea-reveal-media` (Bild-Element,
Standard `.aspect-ratio`) und `data-orea-reveal-text` (Standard: Headlines + `.tag`).
Linienfarbe über `--orea-guide-color`.

## 05 · Cursor-Label

`data-orea-cursor="Explore"` auf jedes Element; optional `data-orea-cursor-idle="0.8"`.
Ein Label für die ganze Seite, die Hero nutzt dasselbe.

## 06 · Footer-Logo „Skizze“ (derzeit nicht im Bundle)

Code Embed `webflow/startseite/04-footer-logo-embed.html` (nur ein leeres div; das SVG liegt in `src/modules/footer-logo-svg.js`, generiert aus `assets/orea-logo.svg`
mit `tools/footer-logo/build.py`). Feine Kontur, oben sichtbar, läuft nach unten aus.
Beim Hineinscrollen zeichnet sie sich einmal. Farbe: `--ofl-line`.
