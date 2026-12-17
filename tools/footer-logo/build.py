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
rows = [81.7]                                  # nur Grundlinie (subtil)

def line(x1, y1, x2, y2, kind):
    return f'<line class="ofl-guide ofl-guide--{kind}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>'

guides = [line(-PAD_X, y, W + PAD_X, y, "h") for y in rows]
for a, b in letters:
    for x in (a, b):
        guides.append(line(round(x, 2), 64, round(x, 2), H + PAD_BOT - 4, "v"))   # kurze Anschlagstriche an der Grundlinie

fill = "".join(f'<path d="{d}"/>' for d in paths)
outline = "".join(f'<path class="ofl-out" pathLength="1" d="{d}"/>' for d in paths)
y0, y1 = -PAD_TOP, H + PAD_BOT
svg_markup = f'''<svg viewBox="{VB}" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true"><defs><linearGradient id="ofl-grad" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y1}"><stop offset="0.52" stop-color="#fff"/><stop offset="0.86" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="ofl-grad-inv" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y1}"><stop offset="0.55" stop-color="#fff" stop-opacity="0"/><stop offset="0.85" stop-color="#fff"/></linearGradient><mask id="ofl-mask-fill" maskUnits="userSpaceOnUse" x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}"><rect x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}" fill="url(#ofl-grad)"/></mask><mask id="ofl-mask-draw" maskUnits="userSpaceOnUse" x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}"><rect x="{-PAD_X}" y="{y0}" width="{W + 2*PAD_X}" height="{y1 - y0}" fill="url(#ofl-grad-inv)"/></mask></defs><g mask="url(#ofl-mask-draw)"><g class="ofl-guides">{"".join(guides)}</g><g class="ofl-outline">{outline}</g></g><g class="ofl-fill" mask="url(#ofl-mask-fill)">{fill}</g></svg>'''
(root / "src/modules/footer-logo-svg.js").write_text(
    "// Generiert mit tools/footer-logo/build.py aus assets/orea-logo.svg – nicht von Hand ändern.\n"
    "// Übergang höher/tiefer: offset-Werte der Gradienten in build.py.\n"
    "export const FOOTER_LOGO_SVG = " + repr(svg_markup).replace("\\'", "'") + ";\n")
html = '''<!-- OREA – Großes Logo im Footer „Skizze“ (Code Embed)
     Das SVG fügt orea.min.js ein (Webflow-Embeds sind auf 10.000 Zeichen begrenzt). -->
<div class="orea-footer-logo" data-orea-footer-logo role="img" aria-label="Orea"></div>
'''
out = root / "webflow/startseite/04-footer-logo-embed.html"
out.write_text(html)
print(out, len(html))
