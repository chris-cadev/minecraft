#!/usr/bin/env python3
"""Prefill de metadata desde convenciones del repo (naming.md + copy/).

Uso: prefill.py NOMBRE_ARCHIVO.mp4   → JSON {title, description, tags, privacy}
Lee channel/copy/*. No hardcode: links salen de links.md, tags de keywords.txt.
"""
import json
import re
import sys
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
COPY = CHANNEL_DIR / "copy"

SERIES_LABEL = {"recopilacion": "RECOPILACIÓN", "gameplay": "GAMEPLAY", "tutorial": "TUTORIAL"}


def links():
    """Primeras 2 URLs https de links.md (web, discord)."""
    text = (COPY / "links.md").read_text()
    urls = re.findall(r"https://[^\s)|]+", text)
    web = next((u for u in urls if "mc.chrislabs.net" in u and "discord" not in u), "")
    discord = next((u for u in urls if "discord" in u), "")
    return web, discord


def main(argv=None):
    name = Path((argv or [""])[0] if argv else "").stem
    m = re.match(r"(\d{4}-\d{2}-\d{2})_([a-z]+)_(.+)", name)
    if not m:
        serie, slug, fecha = "recopilacion", name.replace("-", " "), ""
    else:
        fecha, serie, slug = m.group(1), m.group(2), m.group(3)
    label = SERIES_LABEL.get(serie, serie.upper())
    title = f"[{label}] {' '.join(w.capitalize() for w in slug.split('-'))} | Otro Server".strip()
    web, discord = links()
    tags = (COPY / "keywords.txt").read_text().strip()
    description = (
        f"{title} — Otro Server de Minecraft 🌵\n\n"
        f"Juega con nosotros 👉 {web}\n"
        f"Discord del grupo 👉 {discord}\n\n"
        f"Serie: {label} · Fecha: {fecha}\n\n"
        "#minecraft #otroserver #minecraftespañol"
    )
    print(json.dumps({"title": title, "description": description,
                       "tags": tags, "privacy": "private"}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1:])
