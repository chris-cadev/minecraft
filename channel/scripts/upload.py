#!/usr/bin/env python3
"""Sube un video a YouTube (resumable, con reintentos). Imprime la URL al final.

Uso: upload.py ARCHIVO --title T --description D --tags a,b --privacy private|unlisted|public [--category 20]
     upload.py ARCHIVO --from-file ARCHIVO.meta.toml
La TUI lo invoca; el humano casi nunca lo corre a mano.
"""
import argparse
import sys
import time
from pathlib import Path

from meta import check_metadata, load_sidecar
from yt import die, get_service, api_call


def parse_args(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("file", help="mp4 en videos/exports/")
    p.add_argument("--title", default="")
    p.add_argument("--description", default="")
    p.add_argument("--tags", default="")
    p.add_argument("--privacy", default="private", choices=["private", "unlisted", "public"])
    p.add_argument("--category", default="20", help="20 = Gaming")
    p.add_argument("--from-file", dest="from_file", default="",
                   help=".meta.toml generado por prefill.py --write (tiene prioridad)")
    return p.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    path = Path(args.file)
    if not path.exists():
        die(f"no existe el archivo: {path}")
    if path.suffix.lower() != ".mp4":
        die("solo .mp4 (lo que sale de exports/)")

    title, description, tags, privacy, category = (
        args.title, args.description, args.tags, args.privacy, args.category)
    if args.from_file:
        meta = load_sidecar(Path(args.from_file))
        missing = check_metadata(meta)
        if missing:
            die(f"{args.from_file} trae placeholders sin resolver: {', '.join(missing)} (edítalo primero)")
        title, description = meta["title"], meta["description"]
        tags = ", ".join(meta["tags"])
        privacy, category = meta["privacy"], meta["category"]
    if not title:
        die("falta --title (o usa --from-file con un .meta.toml)")
    if privacy not in ("private", "unlisted", "public"):
        die(f"privacidad inválida: {privacy}")

    from googleapiclient.http import MediaFileUpload

    service = get_service()
    body = {
        "snippet": {
            "title": title,
            "description": description,
            "tags": [t.strip() for t in tags.split(",") if t.strip()],
            "categoryId": category,
        },
        "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False},
    }
    media = MediaFileUpload(str(path), mimetype="video/mp4", resumable=True, chunksize=8 * 1024 * 1024)
    req = service.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    retries = 0
    while response is None:
        try:
            status, response = req.next_chunk()
            if status:
                print(f"progreso: {int(status.progress() * 100)}%", file=sys.stderr, flush=True)
        except Exception as e:  # red, cuota, corte: reintenta 5 veces con backoff
            retries += 1
            if retries > 5:
                die(f"subida fallida tras reintentos: {e}")
            time.sleep(2 ** retries)
    video_id = response["id"]
    print(f"https://www.youtube.com/watch?v={video_id}")
    return video_id


if __name__ == "__main__":
    main()
