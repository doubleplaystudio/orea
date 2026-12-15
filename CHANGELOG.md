# Changelog

> 1.0.2 (Maßkette als Fortschritt) wurde wieder zurückgenommen – Stand entspricht 1.0.1.
> Der nächste Release ist 1.0.3.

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
