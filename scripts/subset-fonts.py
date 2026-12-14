import json
from pathlib import Path
from fontTools.subset import main as subset_main

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "fonts"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Collect exact character set from all messages, UI strings, punctuation, and ASCII basics
chars = set(
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    "abcdefghijklmnopqrstuvwxyz"
    "0123456789"
    " .,!?:;()'\"/@#%&*+\n\t"
)

source_json = ROOT / "content" / "people.source.json"
if source_json.exists():
    data = json.loads(source_json.read_text(encoding="utf-8"))
    for person in data:
        for field in (person["name"], person["charmCaption"], person["monoSubtitle"]):
            chars.update(field)
        for beat in person["beats"]:
            chars.update(beat)

ui_copy = ROOT / "src" / "copy" / "uiCopy.ts"
if ui_copy.exists():
    chars.update(ui_copy.read_text(encoding="utf-8"))

unicodes = ",".join(f"U+{ord(c):04X}" for c in sorted(chars) if ord(c) >= 32)

FONTS = [
    (
        ROOT / "node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2",
        OUT_DIR / "bricolage-grotesque-800.woff2",
    ),
    (
        ROOT / "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
        OUT_DIR / "instrument-serif-400-italic.woff2",
    ),
    (
        ROOT / "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2",
        OUT_DIR / "jetbrains-mono-500.woff2",
    ),
]

for src, dst in FONTS:
    if not src.exists():
        raise FileNotFoundError(f"Missing font source: {src}")
    subset_main([
        str(src),
        f"--unicodes={unicodes}",
        "--flavor=woff2",
        f"--output-file={dst}",
        "--layout-features=kern,liga,tnum",
    ])
    print(f"Subsetted {dst.name}: {dst.stat().st_size} bytes")
