"""
Genera tanto la carpeta limpia `skyward-crazygames/` (para subir directo a CrazyGames)
como el archivo `skyward-crazygames.zip` (para itch.io / otros portales HTML5).
"""
from pathlib import Path
import shutil
import zipfile

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT / "skyward-crazygames"
OUT_ZIP = ROOT / "skyward-crazygames.zip"

ROOT_FILES = [
    "index.html",
    "style.css",
    "manifest.json",
    "icon.svg",
    "sw.js",
]


def build_all():
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    (OUT_DIR / "src").mkdir(parents=True, exist_ok=True)

    for fname in ROOT_FILES:
        fpath = ROOT / fname
        if fpath.is_file():
            shutil.copy2(fpath, OUT_DIR / fname)

    for js_file in sorted((ROOT / "src").glob("*.js")):
        shutil.copy2(js_file, OUT_DIR / "src" / js_file.name)

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname in ROOT_FILES:
            fpath = ROOT / fname
            if fpath.is_file():
                zf.write(fpath, arcname=fname)
        for js_file in sorted((ROOT / "src").glob("*.js")):
            zf.write(js_file, arcname=f"src/{js_file.name}")

    size_kb = OUT_ZIP.stat().st_size / 1024.0
    print(f"OK -> {OUT_DIR} & {OUT_ZIP} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    build_all()
