#!/usr/bin/env python3
"""Traduce el token OAuth de yt.py al formato que lee youtubeuploader (Go).

Reutiliza el MISMO client_secrets.json y el MISMO refresh token: solo cambia
el nombre de las claves (`token` -> `access_token`) y elimina los campos que
el cliente de Go no entiende. No contacta a Google.

Uso: mise run channel:token:export
     export-uploader-token.py --in .secrets/token.json --out .secrets/youtubeuploader.token.json
"""
import argparse
import json
import os
import sys
import tempfile
from datetime import datetime
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
SCOPES_UPLOAD = {"https://www.googleapis.com/auth/youtube.upload"}


def main(argv=None) -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--in", dest="src", default=str(CHANNEL_DIR / ".secrets" / "token.json"))
    p.add_argument("--out", dest="dst", default=str(CHANNEL_DIR / ".secrets" / "youtubeuploader.token.json"))
    args = p.parse_args(argv)

    src = Path(args.src)
    dst = Path(args.dst)
    if not src.exists():
        print(f"channel: no existe {src}. Corre mise run channel:auth primero.", file=sys.stderr)
        return 1
    try:
        data = json.loads(src.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        print(f"channel: token inválido en {src}: {e}", file=sys.stderr)
        return 1

    access = data.get("access_token") or data.get("token") or ""
    refresh = data.get("refresh_token") or ""
    expiry = data.get("expiry") or ""
    if not access or not refresh:
        print("channel: al token le falta access_token o refresh_token; corre mise run channel:auth", file=sys.stderr)
        return 1
    if expiry:
        try:
            datetime.fromisoformat(expiry.replace("Z", "+00:00"))
        except ValueError:
            print(f"channel: expiry inválido ({expiry!r}); corre mise run channel:auth", file=sys.stderr)
            return 1

    scopes = set(data.get("scopes") or ([data["scope"]] if data.get("scope") else []))
    if scopes and not scopes <= SCOPES_UPLOAD:
        print(
            "channel: aviso: el token tiene scopes más amplios que youtube.upload "
            f"({', '.join(sorted(scopes))}); el uploader solo necesita youtube.upload",
            file=sys.stderr,
        )

    out = {
        "access_token": access,
        "token_type": "Bearer",
        "refresh_token": refresh,
        "expiry": expiry,
    }
    dst.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix="youtubeuploader-token-", dir=str(dst.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(out, f)
            f.write("\n")
        os.chmod(tmp, 0o600)
        os.replace(tmp, dst)
    except Exception:
        if tmp and os.path.exists(tmp):
            os.unlink(tmp)
        raise
    print(f"OK: {dst} listo para youtubeuploader (mismo client, mismo refresh token)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
