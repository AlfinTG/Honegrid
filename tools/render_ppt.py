#!/usr/bin/env python3
"""Render a .pptx to PNG images for visual overflow checks (Spire.Presentation, free edition).

Setup notes for this VM (no root, no LibreOffice):
- pip install Spire.Presentation
- libfontconfig.so.1 / libfreetype.so.6 / libpng16.so.16 were extracted from Debian debs into
  ~/syslibs and exposed with LD_LIBRARY_PATH (Skia needs fontconfig to start).
- Carlito (metric-compatible with Calibri) in ~/.fonts, mapped from Calibri by a local
  FONTCONFIG_FILE (~/fontsconf/fonts.conf).
- FONTCONFIG_FILE=~/fontsconf/fonts.conf LD_LIBRARY_PATH=~/syslibs/usr/lib/x86_64-linux-gnu
  python3 tools/render_ppt.py docs/Realms-2.0-Idea-PPT-Team-Zero.pptx docs/render
The free edition adds a small evaluation band at the top-left; layout and text are valid.
"""
import os
import sys
from spire.presentation import Presentation


def main(src, outdir):
    os.makedirs(outdir, exist_ok=True)
    pres = Presentation()
    pres.LoadFromFile(src)
    try:
        pres.SetCustomFontsFolder(os.path.expanduser('~/.fonts'))
    except Exception as e:  # noqa: BLE001
        print('font folder warning:', e)
    print('slides:', pres.Slides.Count)
    for i in range(pres.Slides.Count):
        img = pres.Slides[i].SaveAsImageByWH(1600, 900)
        path = os.path.join(outdir, f'slide-{i + 1}.png')
        img.Save(path)
        img.Dispose()
        print('wrote', path)
    pres.Dispose()


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
