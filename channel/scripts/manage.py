#!/usr/bin/env python3
"""Camino de vuelta: opera sobre videos ya publicados del canal.

Uso:
  manage.py list [--json]                 lista propios (50/pag)
  manage.py get VIDEO_ID [--json]         snippet+status actuales
  manage.py privacy VIDEO_ID private|unlisted|public
  manage.py metadata VIDEO_ID [--title T] [--description D] [--tags a,b]
  manage.py thumbnail VIDEO_ID IMAGEN     (valida 1280x720 <2MB antes de enviar)
  manage.py delete VIDEO_ID --confirm VIDEO_ID   (doble confirmación: la TUI pide la 1ª)

Nota API: videos.update exige el snippet COMPLETO. metadata siempre lee
primero con get y re-envía todo, para no borrar descripción/tags al
cambiar solo el título.
"""
import argparse
import json
import sys
from pathlib import Path

from yt import die, get_service, api_call


def parse_args(argv=None):
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("list")
    s.add_argument("--json", action="store_true")

    s = sub.add_parser("get")
    s.add_argument("video_id")
    s.add_argument("--json", action="store_true")

    s = sub.add_parser("privacy")
    s.add_argument("video_id")
    s.add_argument("value", choices=["private", "unlisted", "public"])

    s = sub.add_parser("metadata")
    s.add_argument("video_id")
    s.add_argument("--title")
    s.add_argument("--description")
    s.add_argument("--tags")
    s.add_argument("--from-file", dest="from_file", default="",
                   help=".meta.toml generado por prefill.py --write")

    s = sub.add_parser("thumbnail")
    s.add_argument("video_id")
    s.add_argument("image")

    s = sub.add_parser("delete")
    s.add_argument("video_id")
    s.add_argument("--confirm", help="repite el VIDEO_ID para confirmar (2ª confirmación)")
    return p.parse_args(argv)


def full_snippet(service, video_id):
    res = api_call(service.videos().list, part="snippet,status", id=video_id)
    items = res.get("items", [])
    if not items:
        die(f"video no encontrado: {video_id}")
    return items[0]


def cmd_list(service, args):
    out = []
    page = None
    while True:
        res = api_call(
            service.search().list,
            part="id,snippet", forMine=True, type="video",
            order="date", maxResults=50, pageToken=page,
        )
        for it in res.get("items", []):
            vid = it["id"]["videoId"]
            try:
                det = api_call(service.videos().list, part="status,statistics", id=vid)["items"]
            except SystemExit:
                continue  # error de API en un item: no tumbar toda la lista
            if not det:
                continue  # recién borrado/privado aún en índice de búsqueda
            st = det[0]
            out.append({
                "id": vid,
                "title": it["snippet"]["title"],
                "published": it["snippet"]["publishedAt"][:10],
                "privacy": st["status"]["privacyStatus"],
                "views": st["statistics"].get("viewCount", "0"),
            })
        page = res.get("nextPageToken")
        if not page:
            break
    if args.json:
        print(json.dumps(out, ensure_ascii=False))
    else:
        for v in out:
            print(f"{v['published']}  [{v['privacy']:<8}] {v['views']:>8} views  {v['title']}  ({v['id']})")


def cmd_get(service, args):
    item = full_snippet(service, args.video_id)
    if args.json:
        print(json.dumps(item, ensure_ascii=False))
    else:
        sn, st = item["snippet"], item["status"]
        print(f"titulo: {sn['title']}")
        print(f"privacidad: {st['privacyStatus']}")
        print(f"tags: {', '.join(sn.get('tags', []))}")
        print(f"descripcion:\n{sn.get('description', '')}")


def cmd_privacy(service, args):
    item = full_snippet(service, args.video_id)
    api_call(service.videos().update, part="status",
             body={"id": args.video_id, "status": {**item["status"], "privacyStatus": args.value}})
    print(f"OK: {args.video_id} ahora es {args.value}")


def cmd_metadata(service, args):
    item = full_snippet(service, args.video_id)
    sn = dict(item["snippet"])
    if args.from_file:
        from meta import check_metadata, load_sidecar
        meta = load_sidecar(Path(args.from_file))
        missing = check_metadata(meta)
        if missing:
            die(f"{args.from_file} trae placeholders sin resolver: {', '.join(missing)} (edítalo primero)")
        sn["title"] = meta["title"]
        sn["description"] = meta["description"]
        sn["tags"] = meta["tags"]
        if meta.get("category"):
            sn["categoryId"] = meta["category"]
    else:
        if args.title is not None:
            sn["title"] = args.title
        if args.description is not None:
            sn["description"] = args.description
        if args.tags is not None:
            sn["tags"] = [t.strip() for t in args.tags.split(",") if t.strip()]
    api_call(service.videos().update, part="snippet",
             body={"id": args.video_id, "snippet": sn})
    print(f"OK: metadata de {args.video_id} actualizada (snippet completo re-enviado)")


def validate_thumbnail(image):
    """Valida formato YouTube localmente, sin tocar la API. Muere con motivo si no."""
    img = Path(image)
    if not img.exists():
        die(f"no existe: {img}")
    if img.suffix.lower() not in (".png", ".jpg", ".jpeg"):
        die("thumbnail debe ser PNG o JPG")
    if img.stat().st_size > 2 * 1024 * 1024:
        die(f"pesa {img.stat().st_size} bytes (>2MB). Exporta de brand/thumbnails/ a JPG 85-90.")
    try:
        from PIL import Image
        with Image.open(img) as im:
            if im.size != (1280, 720):
                die(f"mide {im.size[0]}x{im.size[1]}, debe ser 1280x720")
    except ImportError:
        pass  # sin Pillow no se valida medida; la API lo rechazaría con mensaje claro


def cmd_thumbnail(service, args):
    validate_thumbnail(args.image)
    api_call(service.thumbnails().set, videoId=args.video_id, media_body=str(args.image))
    print(f"OK: thumbnail de {args.video_id} actualizado")


def cmd_delete(service, args):
    api_call(service.videos().delete, id=args.video_id)
    print(f"OK: {args.video_id} borrado (irreversible)")


def main(argv=None):
    args = parse_args(argv)
    if args.cmd == "thumbnail":
        validate_thumbnail(args.image)  # local primero: sin credenciales también falla claro
    if args.cmd == "delete" and args.confirm != args.video_id:
        die("borrado cancelado: --confirm debe repetir el VIDEO_ID (2ª confirmación)")
    service = get_service()
    {"list": cmd_list, "get": cmd_get, "privacy": cmd_privacy,
     "metadata": cmd_metadata, "thumbnail": cmd_thumbnail,
     "delete": cmd_delete}[args.cmd](service, args)


if __name__ == "__main__":
    main()
