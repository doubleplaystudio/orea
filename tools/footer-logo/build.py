"""Baut das Code-Embed für das große Footer-Logo aus assets/orea-logo.svg.
Aufruf: python3 tools/footer-logo/build.py  → webflow/startseite/04-footer-logo-embed.html"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
svg = (root / "assets/orea-logo.svg").read_text()
paths = re.findall(r'<path d="([^"]+)"', svg)
assert len(paths) == 4, len(paths)

W, H = 351, 83
PAD_X, PAD_TOP, PAD_BOT = 12, 10, 14          # Platz für überstehende Hilfslinien
VB = f"{-PAD_X} {-PAD_TOP} {W + 2*PAD_X} {H + PAD_TOP + PAD_BOT}"
letters = [(0, 82.44), (98.57, 166.35), (180.67, 253.04), (273.68, 351)]   # o r e a (x von/bis)
rows = [1.3, 42.2, 81.7]                       # Oberkante, Mitte, Grundlinie

def line(x1, y1, x2, y2, kind):
    return f'<line class="ofl-guide ofl-guide--{kind}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'

guides = [line(-PAD_X, y, W + PAD_X, y, "h") for y in rows]
for a, b in letters:
    for x in (a, b):
        guides.append(line(round(x, 2), -PAD_TOP, round(x, 2), H + PAD_BOT, "v"))

fill = "".join(f'<path d="{d}"/>' for d in paths)
outline = "".join(f'<path class="ofl-out" pathLength="1" d="{d}"/>' for d in paths)
y0, y1 = -PAD_TOP, H + PAD_BOT
html = f'''<!-- =====================================================
   OREA – Großes Logo im Footer „Skizze“ (Code Embed)
   Oben gefüllt wie gewohnt, nach unten hin wird es zur technischen
   Zeichnung: Kontur + Hilfslinien wie im Preloader.
   Beim Hineinscrollen zeichnen sich Linien und Kontur, die Füllung
   läuft von oben ein (orea.min.js, Modul footer-logo).
   Farbe über CSS: color auf .orea-footer-logo (Standard: Salbei #F1F3EC).
   Übergang höher/tiefer: die offset-Werte der beiden Gradienten unten.
   Generiert mit tools/footer-logo/build.py
   ===================================================== -->
<div class="orea-footer-logo" data-orea-footer-logo aria-label="Orea" role="img">
  <svg viewBox="{VB}" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">
    <defs>
      <linearGradient id="ofl-grad" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y1}">
        <stop offset="0.30" stop-color="#fff"/><stop offset="0.78" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="ofl-grad-inv" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y1}">
        <stop offset="0.25" stop-color="#fff" stop-opacity="0"/><stop offset="0.70" stop-color="#fff"/>
      </linearGradient>
      <mask id="ofl-mask-fill" maskUnits="userSpaceOnUse" x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}"><rect x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}" fill="url(#ofl-grad)"/></mask>
      <mask id="ofl-mask-draw" maskUnits="userSpaceOnUse" x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}"><rect x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}" fill="url(#ofl-grad-inv)"/></mask>
    </defs>
    <g mask="url(#ofl-mask-draw)">
      <g class="ofl-guides">{"".join(guides)}</g>
      <g class="ofl-outline">{outline}</g>
    </g>
    <g class="ofl-fill" mask="url(#ofl-mask-fill)">{fill}</g>
  </svg>
</div>
'''
out = root / "webflow/startseite/04-footer-logo-embed.html"
out.write_text(html)
print(out, len(html))
