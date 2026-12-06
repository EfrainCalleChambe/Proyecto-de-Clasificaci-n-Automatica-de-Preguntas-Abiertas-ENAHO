"""Vista previa local de la exportación con la misma ruta base de GitHub Pages."""

from __future__ import annotations

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


BASE_PATH = "/Proyecto-de-Clasificaci-n-Automatica-de-Preguntas-Abiertas-ENAHO"
SITE_DIR = Path(__file__).resolve().parents[1] / ".next-demo"


class PagesHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE_DIR), **kwargs)

    def translate_path(self, path: str) -> str:
        pathname = urlsplit(path).path
        if pathname != BASE_PATH and not pathname.startswith(BASE_PATH + "/"):
            return str(SITE_DIR / "__not_found__")
        return super().translate_path(pathname[len(BASE_PATH) :] or "/")


if __name__ == "__main__":
    if not (SITE_DIR / "index.html").exists():
        raise SystemExit("Primero ejecuta NEXT_PUBLIC_DEMO_MODE=true npm run build en frontend.")
    print(f"Vista previa: http://localhost:4173{BASE_PATH}/", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 4173), PagesHandler).serve_forever()
