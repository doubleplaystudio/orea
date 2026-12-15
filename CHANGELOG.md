# Changelog

## 1.0.2 – 2026-12-15
- Skizze: Fortschritt als Maßkette unter der Skizze (Skizze · Farbe · Entwurf).
  Abschnitte so lang wie die Phasen, Linie zeichnet sich synchron mit, verblasst in der
  Entwurfsphase mit der Farbe (kein Sprung beim Neustart). Bewegt sich mit der Kamera.
  Farbe über `--orea-sketch-ink` am Embed-div änderbar (Standard Nachtpetrol #0D2127).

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
