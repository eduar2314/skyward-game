"""
Genera el paquete oficial `skyward-crazygames.zip` listo para subir a:
  - CrazyGames Developer Portal (https://developer.crazygames.com/)
  - Poki / itch.io / GameDistribution

Incluye únicamente los archivos frontend estáticos con `index.html` en la raíz
y rutas relativas limpias (POSIX forward slashes `/`).
"""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent
OUT_ZIP = ROOT / "skyward-crazygames.zip"

ROOT_FILES = [
    "index.html",
    "style.css",
    "manifest.json",
    "icon.svg",
    "sw.js",
]


def build_zip():
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fname in ROOT_FILES:
            fpath = ROOT / fname
            if fpath.is_file():
                zf.write(fpath, arcname=fname)
        src_dir = ROOT / "src"
        for js_file in sorted(src_dir.glob("*.js")):
            zf.write(js_file, arcname=f"src/{js_file.name}")

    size_kb = OUT_ZIP.stat().st_size / 1024.0
    print(f"OK -> {OUT_ZIP} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    build_zip()
