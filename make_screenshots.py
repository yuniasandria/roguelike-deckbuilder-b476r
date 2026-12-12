#!/usr/bin/env python3
"""Render the four staged scenes (?shot=1..4) with headless Chromium,
then store them as JPEGs under the 256 KiB screenshot cap."""
import io, pathlib, subprocess, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent
CHROME = pathlib.Path.home() / "workspace/chrome-cft/chrome-linux64/chrome"

for n in range(1, 5):
    url = (ROOT / "game/index.html").as_uri() + f"?shot={n}&seed=987654321"
    raw = ROOT / "screenshots" / f"shot{n}.png"
    subprocess.run(
        [str(CHROME), "--headless=new", "--disable-gpu", "--no-sandbox",
         "--hide-scrollbars", "--window-size=1280,720",
         "--virtual-time-budget=3000", f"--screenshot={raw}", url],
        check=True, capture_output=True, text=True)
    img = Image.open(raw).convert("RGB")
    out = ROOT / "screenshots" / f"shot{n}.jpg"
    for quality in (86, 80, 74, 68):
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=quality)
        if buf.tell() < 262144:
            break
    out.write_bytes(buf.getvalue())
    raw.unlink()
    print(out.name, out.stat().st_size)
    if out.stat().st_size >= 262144:
        sys.exit(f"{out} exceeds 256 KiB")
