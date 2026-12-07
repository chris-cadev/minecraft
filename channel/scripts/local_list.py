#!/usr/bin/env python3
"""Lista videos/exports/ con metadata como JSON (lo consume la TUI).

Uso: local_list.py [DIR]   (DIR default: videos/exports/ vía symlink channel/videos)
Cada item: name, path, mtime, size, duration_s, width, height.
"""
import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DIR = CHANNEL_DIR / "videos" / "exports"

SERIES_LABEL = {"recopilacion": "RECOPILACIÓN", "gameplay": "GAMEPLAY", "tutorial": "TUTORIAL"}


def probe(path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json",
             "-show_format", "-show_streams", str(path)],
            capture_output=True, text=True, timeout=30)
        return json.loads(out.stdout or "{}")
    except Exception:
        return {}


def main(argv=None):
    d = Path((argv or [None])[0] or DEFAULT_DIR)
    if not d.is_dir():
        print(json.dumps({"error": f"no existe el directorio: {d}. ¿Montado /mnt/Persist?"}))
        return
    items = []
    for f in sorted(d.glob("*.mp4")):
        info = probe(f)
        fmt, streams = info.get("format", {}), info.get("streams", [])
        video = next((s for s in streams if s.get("codec_type") == "video"), {})
        st = f.stat()
        meta = f.parent / f"{f.stem}.meta.toml"
        items.append({
            "name": f.name,
            "path": str(f),
            "mtime": datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d %H:%M"),
            "size_mb": round(st.st_size / 1024 / 1024, 1),
            "duration_s": round(float(fmt.get("duration", 0) or 0)),
            "width": video.get("width", 0),
            "height": video.get("height", 0),
            "has_meta": meta.exists(),
            "meta_path": str(meta),
        })
    print(json.dumps({"items": items}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1:])
