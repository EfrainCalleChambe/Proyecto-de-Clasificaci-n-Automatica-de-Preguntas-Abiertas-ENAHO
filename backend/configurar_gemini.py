"""Configura la clave institucional desde la terminal del servidor."""

import os
import sys
from getpass import getpass
from pathlib import Path

from dotenv import set_key


def main():
    if not sys.stdin.isatty():
        raise SystemExit("Ejecuta este comando desde una terminal interactiva.")
    key = getpass("Clave institucional de Gemini (entrada oculta): ").strip()
    if not key or any(char.isspace() for char in key):
        raise SystemExit("La clave debe ser un valor sin espacios. Se canceló el cambio.")

    env_file = Path(__file__).with_name(".env")
    encoding = "utf-8"
    if env_file.exists():
        with env_file.open("rb") as stream:
            if stream.read(3) == b"\xef\xbb\xbf":
                encoding = "utf-8-sig"
    set_key(env_file, "GEMINI_API_KEY", key, encoding=encoding)
    print("Clave guardada. Reinicia el backend para aplicarla.")
    if "GEMINI_API_KEY" in os.environ:
        print("La variable GEMINI_API_KEY del entorno tiene prioridad sobre el archivo .env.")


if __name__ == "__main__":
    main()
