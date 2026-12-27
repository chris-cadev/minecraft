#!/usr/bin/env python3
"""Subida programada directa del canal Otro Server.

TOML = intención legible por el humano (publish_at + timezone bajo [video]).
YouTube guarda el video en privado y lo hace público en publishAt: no hay
base local ni estado pendiente que mantener.

Uso:
  upload_queue.py check-date "YYYY-MM-DD HH:mm" --timezone <IANA>
  upload_queue.py schedule ARCHIVO.mp4 [--from-file META.toml]
  upload_queue.py doctor [--mp4 ARCHIVO.mp4]
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import tomllib
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

CHANNEL_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = CHANNEL_DIR.parent
DEFAULT_TIMEZONE = "America/Tijuana"
VIDEO_ID = re.compile(r"(?:^|watch\?v=|youtu\.be/|=|Video ID:\s*)([A-Za-z0-9_-]{11})(?:\b|$)", re.MULTILINE)
DATE_NAIVE = re.compile(r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$")
DATE_ISO_OFFSET = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$")


def die(msg: str, code: int = 1):
    print(f"channel: {msg}", file=sys.stderr)
    raise SystemExit(code)


def _resolve(value: str, base: Path) -> Path:
    p = Path(value)
    return p if p.is_absolute() else (base / p)


def load_config() -> dict:
    path = _resolve(os.environ.get("QUEUE_CONFIG", str(CHANNEL_DIR / "queue" / "config.toml")), REPO_DIR)
    data = {}
    if path.exists():
        try:
            with path.open("rb") as f:
                data = tomllib.load(f)
        except (OSError, tomllib.TOMLDecodeError) as e:
            die(f"config inválida en {path}: {e}")
    q = data.get("queue", {}) if isinstance(data.get("queue"), dict) else {}
    u = data.get("uploader", {}) if isinstance(data.get("uploader"), dict) else {}
    return {
        "config_path": path,
        "default_timezone": str(q.get("default_timezone", DEFAULT_TIMEZONE)),
        "runner": os.environ.get("QUEUE_RUNNER", str(u.get("runner", "docker"))),
        "image": str(u.get("image", "mc-channel-upload:1.26.0")),
        "compose": str(u.get("compose_file", "channel/docker-compose.yml")),
        "service": str(u.get("service", "channel-upload")),
        "binary": str(u.get("binary", "channel/.bin/youtubeuploader")),
    }


def secrets_dir() -> Path:
    return _resolve(os.environ.get("QUEUE_SECRETS_DIR", str(CHANNEL_DIR / ".secrets")), REPO_DIR)


def videos_dir() -> Path:
    return _resolve(os.environ.get("QUEUE_VIDEOS_DIR", str(CHANNEL_DIR / "videos")), REPO_DIR).resolve()


def parse_publish(value: str, tzname: str) -> datetime:
    raw = (value or "").strip()
    if not raw:
        die("publish_at está vacío: pon una fecha en el .meta.toml (YYYY-MM-DD HH:mm)")
    try:
        if DATE_NAIVE.match(raw):
            naive = datetime.strptime(raw.replace("T", " "), "%Y-%m-%d %H:%M")
            try:
                zone = ZoneInfo(tzname)
            except (ZoneInfoNotFoundError, ValueError):
                die(f"zona horaria desconocida: {tzname} (usa una zona IANA, p. ej. America/Tijuana)")
            return naive.replace(tzinfo=zone)
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            try:
                dt = dt.replace(tzinfo=ZoneInfo(tzname))
            except (ZoneInfoNotFoundError, ValueError):
                die(f"zona horaria desconocida: {tzname}")
        return dt
    except ValueError:
        die(f"fecha inválida: {raw!r} (usa YYYY-MM-DD HH:mm o ISO 8601 con offset)")


def load_meta(path: Path) -> dict:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from meta import load_sidecar
    return load_sidecar(path)


def check_date(value: str, tzname: str) -> dict:
    """Resuelve una fecha local en su zona IANA y verifica que sea futura."""
    raw = (value or "").strip()
    tz = (tzname or "").strip()
    if not tz:
        die("Falta la zona horaria: define timezone en el .meta.toml")
    if not DATE_NAIVE.match(raw) and not DATE_ISO_OFFSET.match(raw):
        die("Fecha inválida: usa YYYY-MM-DD HH:mm")
    try:
        ZoneInfo(tz)
    except (ZoneInfoNotFoundError, ValueError):
        die(f"Zona horaria inválida: {tz}")
    try:
        dt = parse_publish(raw, tz)
    except SystemExit as e:
        if "zona horaria desconocida" in str(e):
            die(f"Zona horaria inválida: {tz}")
        die("Fecha inválida: revisa día y hora")
    if dt <= datetime.now().astimezone():
        die("La fecha ya pasó: elige una futura")
    off = dt.utcoffset() or timedelta()
    total = int(off.total_seconds())
    sign = "+" if total >= 0 else "-"
    total = abs(total)
    offset = f"{sign}{total // 3600:02d}:{(total % 3600) // 60:02d}"
    return {"iso": dt.isoformat(timespec="seconds"), "offset": offset}


def build_meta_json(job: dict, meta_path: Path, out_dir: Path) -> Path:
    meta = load_meta(meta_path)
    payload = {
        "title": meta.get("title", "") or job["stem"],
        "description": meta.get("description", ""),
        "tags": meta.get("tags", []),
        "categoryId": meta.get("category", "20"),
        "privacyStatus": "private",
        "publishAt": job["publish_at"],
        "madeForKids": False,
    }
    fd, name = tempfile.mkstemp(prefix="meta-", suffix=".json", dir=str(out_dir))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False)
    except Exception:
        os.unlink(name)
        raise
    return Path(name)


def container_path(file: Path) -> str:
    try:
        return "/videos/" + file.resolve().relative_to(videos_dir()).as_posix()
    except ValueError:
        die(f"el mp4 {file} está fuera de {videos_dir()}; el contenedor solo monta /videos")


def run_uploader(job: dict, meta_json: Path, cfg) -> subprocess.CompletedProcess:
    """Corre el uploader y re-emite su progreso como `progreso: N%`."""
    base = [
        "-filename", "", "-metaJSON", "", "-secrets", "", "-cache", "", "-notify=false",
    ]
    if cfg["runner"] == "docker":
        cmd = [
            "docker", "compose", "-f", str(_resolve(cfg["compose"], REPO_DIR)),
            "run", "--rm", "-T", "-v", f"{meta_json.parent}:/meta:rw", cfg["service"],
        ]
        base[base.index("-filename") + 1] = container_path(Path(job["file"]))
        base[base.index("-metaJSON") + 1] = "/meta/" + meta_json.name
        base[base.index("-secrets") + 1] = "/secrets/client_secrets.json"
        base[base.index("-cache") + 1] = "/secrets/youtubeuploader.token.json"
    else:
        binary = os.environ.get("YOUTUBEUPLOADER_BIN", str(_resolve(cfg["binary"], REPO_DIR)))
        cmd = [binary]
        base[base.index("-filename") + 1] = str(Path(job["file"]).resolve())
        base[base.index("-metaJSON") + 1] = str(meta_json)
        base[base.index("-secrets") + 1] = str(secrets_dir() / "client_secrets.json")
        base[base.index("-cache") + 1] = str(secrets_dir() / "youtubeuploader.token.json")
    proc = subprocess.Popen(
        cmd + base, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, bufsize=1,
    )
    collected: list[str] = []
    last_pct = -1
    buf = ""

    def emit(line: str):
        nonlocal last_pct
        line = line.strip()
        if not line:
            return
        m = re.search(r"Progress:.*?\((\d+(?:\.\d+)?)%\)", line)
        if m:
            pct = int(float(m.group(1)))
            if pct != last_pct:
                print(f"progreso: {pct}%", file=sys.stderr, flush=True)
                last_pct = pct
            return
        collected.append(line)
        print(line, file=sys.stderr, flush=True)

    with proc.stdout:
        while True:
            chunk = proc.stdout.read(4096)
            if not chunk:
                break
            buf += chunk
            while True:
                cuts = [i for i in (buf.find("\r"), buf.find("\n")) if i >= 0]
                if not cuts:
                    break
                i = min(cuts)
                emit(buf[:i])
                buf = buf[i + 1:]
        if buf.strip():
            emit(buf)
    code = proc.wait()
    return subprocess.CompletedProcess(cmd + base, code, stdout="\n".join(collected), stderr="")


def extract_video_id(text: str) -> str:
    m = VIDEO_ID.search(text or "")
    return m.group(1) if m else ""


def cmd_check_date(args, cfg):
    print(json.dumps(check_date(args.publish_at, args.timezone), ensure_ascii=False))


def cmd_schedule(args, cfg):
    file = Path(args.file).resolve()
    if not file.is_file():
        die(f"no existe el mp4: {file}")
    if file.suffix.lower() != ".mp4":
        die("solo se pueden programar archivos .mp4")
    meta_path = Path(args.from_file).resolve() if args.from_file else file.with_suffix(".meta.toml")
    if not meta_path.exists():
        die(f"no existe el sidecar: {meta_path} (genéralo con prefill.py --write)")
    meta = load_meta(meta_path)
    resolved = check_date(meta.get("publish_at", ""), meta.get("timezone", ""))
    job = {"stem": file.stem, "file": str(file), "publish_at": resolved["iso"]}

    with tempfile.TemporaryDirectory() as tmp:
        meta_json = build_meta_json(job, meta_path, Path(tmp))
        proc = run_uploader(job, meta_json, cfg)
    if proc.returncode != 0:
        err = (proc.stdout or proc.stderr or f"uploader salió con código {proc.returncode}").strip()
        die(f"falló la subida de {file.stem}: {err[-300:]}")
    vid = extract_video_id(proc.stdout) or extract_video_id(proc.stderr)
    print("progreso: 100%", file=sys.stderr, flush=True)
    if vid:
        print(f"OK: {file.stem} → https://www.youtube.com/watch?v={vid}")
    else:
        print(f"OK: {file.stem} (subido; revisa el ID en YouTube Studio)")


def cmd_doctor(args, cfg):
    problems = []
    if not cfg["config_path"].exists():
        problems.append(f"falta {cfg['config_path']}")
    if cfg["runner"] == "docker":
        import shutil
        if not shutil.which("docker"):
            problems.append("falta docker (o cambia uploader.runner a 'binary' en queue/config.toml)")
        else:
            built = subprocess.run(
                ["docker", "image", "inspect", cfg["image"]],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            if built.returncode != 0:
                problems.append(f"falta la imagen {cfg['image']}: constrúyela con docker compose -f channel/docker-compose.yml build")
    else:
        binary = _resolve(cfg["binary"], REPO_DIR)
        if not binary.is_file() or not os.access(binary, os.X_OK):
            problems.append(f"falta el binario {binary}: corre bash channel/scripts/install-uploader.sh")

    secrets_file = secrets_dir() / "client_secrets.json"
    if not secrets_file.exists():
        problems.append(f"falta {secrets_file}: sigue channel/checklists/api-setup.md")
    else:
        try:
            data = json.loads(secrets_file.read_text(encoding="utf-8"))
            kind = "web" if "web" in data else "installed" if "installed" in data else ""
            if not kind:
                problems.append(f"{secrets_file} no es un client de tipo 'web' ni 'installed'")
            else:
                redirects = data[kind].get("redirect_uris", [])
                if redirects and not any("localhost" in r or "127.0.0.1" in r for r in redirects):
                    problems.append(f"{secrets_file}: redirect no es loopback; el uploader necesita uno en localhost")
        except (OSError, json.JSONDecodeError) as e:
            problems.append(f"client_secrets.json inválido: {e}")
    token = secrets_dir() / "youtubeuploader.token.json"
    if not token.exists():
        problems.append(
            f"falta {token}: corre mise run channel:auth y luego mise run channel:token:export "
            "(usa el mismo client y el mismo refresh token)"
        )
    elif cfg["runner"] == "docker":
        readable = subprocess.run(
            ["docker", "compose", "-f", str(_resolve(cfg["compose"], REPO_DIR)),
             "run", "--rm", "-T", "--entrypoint", "sh", cfg["service"],
             "-c", "test -r /secrets/youtubeuploader.token.json"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        if readable.returncode != 0:
            problems.append(
                "el contenedor no puede leer /secrets/youtubeuploader.token.json: "
                "revisa UID/GID en channel/docker-compose.yml"
            )
    if args.mp4 and not Path(args.mp4).is_file():
        problems.append(f"no existe el mp4: {args.mp4}")

    if problems:
        for p in problems:
            print(f"channel: doctor: {p}", file=sys.stderr)
        raise SystemExit(1)
    print("OK: binario, secretos y videos en orden")


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Subida programada directa de Otro Server")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("check-date", help="valida una fecha local en su zona horaria")
    s.add_argument("publish_at", help="YYYY-MM-DD HH:mm o ISO 8601 con offset")
    s.add_argument("--timezone", dest="timezone", required=True, help="zona IANA del .meta.toml")
    s = sub.add_parser("schedule", help="sube un mp4 con publishAt desde su .meta.toml")
    s.add_argument("file")
    s.add_argument("--from-file", dest="from_file", default="", help="sidecar .meta.toml")
    s = sub.add_parser("doctor", help="comprueba binario, secretos y videos")
    s.add_argument("--mp4", default="", help="mp4 a comprobar")
    args = p.parse_args(argv)

    cfg = load_config()
    try:
        {"check-date": cmd_check_date, "schedule": cmd_schedule,
         "doctor": cmd_doctor}[args.cmd](args, cfg)
    except SystemExit:
        raise
    except Exception as e:  # nunca traceback en comandos de operación
        die(f"error inesperado: {e}")
    return 0


if __name__ == "__main__":
    main()
