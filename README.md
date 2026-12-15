# Orea – Website-Relaunch

Custom Code für die Webflow-Seite von Orea (orea-living.com), gebaut auf dem
Double-Play-Framework [Baseline](https://github.com/doubleplaystudio/baseline).

Staging: https://orea-relaunch.webflow.io/

## Aufbau

```
webflow/startseite/     Code für die Startseite, genau so wie er in Webflow steht
  01-preloader-embed.html      Code Embed, erstes Element im Body
  01-preloader-footer.html     Page Settings → Before </body>
  02-hero-explore-footer.html  Page Settings → Before </body> (unter dem Preloader)
  03-skizze-embed.html         Code Embed, erstes Element in der Section „Mit Liebe zum Handwerk“
  03-skizze-footer.html        Page Settings → Before </body> (ganz unten)
assets/skizze/          Bilder für die Skizzen-Animation (liegen auch in den Webflow-Assets)
tools/skizze/           Skript, das die Zeichenreihenfolge erzeugt
prototypes/             Prototypen zum Anschauen und Weiterentwickeln
```

Die Reihenfolge im Footer der Startseite: Preloader → Hero „Explore“ → Skizze.
Alle drei brauchen GSAP, das über Baseline kommt.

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

WebGL-Shader, Loop ≈ 24,5 s, startet erst, wenn die Section im Bild ist:

1. Die Skizze entsteht Strich für Strich wie von Hand (Konstruktion → Einbauten → Details).
2. Farbe läuft fleckig ein (Aquarell, Pigment am Rand), Kontaktschatten am Boden.
3. Farbe zieht sich zurück, die Linien sinken in aufsteigendem Papiernebel auf
   eine blasse Vorzeichnung zurück.
4. Der Stift zieht die Skizze über der Vorzeichnung neu – kein leeres Blatt.

Gerendert wird nur, wenn sich ein Wert ändert; außerhalb des Viewports pausiert alles.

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

- `prototypes/skizze/` – die Skizzen-Animation mit lokalen Bildern
  (über einen lokalen Server öffnen, z. B. `npx serve .` im Repo-Ordner).
- `prototypes/logo-animation/` – Preloader-Animation als Einzelseite.
