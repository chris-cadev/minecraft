#!/usr/bin/env python3
"""Cola de subidas programadas del canal Otro Server.

TOML = intención legible por el humano. SQLite = estado de lo que ya pasó.
El MP4 lo sube youtubeuploader (binario fijado) con publishAt en el -metaJSON.

Uso:
  upload_queue.py list [--json]
  upload_queue.py add ARCHIVO.mp4 [--from-file META.toml] [--publish-at "YYYY-MM-DD HH:mm"] [--timezone America/Tijuana]
  upload_queue.py cancel STEM
  upload_queue.py status
  upload_queue.py tick
  upload_queue.py doctor
"""
import argparse
import json
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import tomllib
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

CHANNEL_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = CHANNEL_DIR.parent
DEFAULT_TIMEZONE = "America/Tijuana"
VIDEO_ID = re.compile(r"(?:^|watch\?v=|youtu\.be/|=|Video ID:\s*)([A-Za-z0-9_-]{11})(?:\b|$)", re.MULTILINE)
SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
    stem          TEXT PRIMARY KEY,
    file          TEXT NOT NULL,
    meta          TEXT NOT NULL,
    title         TEXT NOT NULL DEFAULT '',
    publish_local TEXT NOT NULL,
    timezone      TEXT NOT NULL,
    publish_at    TEXT NOT NULL,
    status        TEXT NOT NULL,
    video_id      TEXT,
    uploaded_at   TEXT,
    attempts      INTEGER NOT NULL DEFAULT 0,
    error         TEXT NOT NULL DEFAULT '',
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_status ON jobs(status);
"""


def die(msg: str, code: int = 1):
    print(f"channel: {msg}", file=sys.stderr)
    raise SystemExit(code)


def log(line: str):
    print(line, file=sys.stderr, flush=True)
    try:
        state_dir().mkdir(parents=True, exist_ok=True)
        with (state_dir() / "queue.log").open("a", encoding="utf-8") as f:
            f.write(f"{datetime.now().astimezone().isoformat(timespec='seconds')} {line}\n")
    except OSError:
        pass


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
        "lead_hours": int(q.get("lead_hours", 24)),
        "default_timezone": str(q.get("default_timezone", DEFAULT_TIMEZONE)),
        "runner": os.environ.get("QUEUE_RUNNER", str(u.get("runner", "docker"))),
        "image": str(u.get("image", "mc-channel-upload:1.26.0")),
        "compose": str(u.get("compose_file", "channel/docker-compose.yml")),
        "service": str(u.get("service", "channel-upload")),
        "binary": str(u.get("binary", "channel/.bin/youtubeuploader")),
    }


def state_dir() -> Path:
    return _resolve(os.environ.get("QUEUE_STATE_DIR", str(CHANNEL_DIR / ".state")), REPO_DIR)


def db_path() -> Path:
    return _resolve(os.environ.get("QUEUE_DB", str(state_dir() / "queue.sqlite")), REPO_DIR)


def secrets_dir() -> Path:
    return _resolve(os.environ.get("QUEUE_SECRETS_DIR", str(CHANNEL_DIR / ".secrets")), REPO_DIR)


def videos_dir() -> Path:
    return _resolve(os.environ.get("QUEUE_VIDEOS_DIR", str(CHANNEL_DIR / "videos")), REPO_DIR).resolve()


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(str(path))
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    con.execute("PRAGMA journal_mode=WAL")
    return con


def utcnow_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def parse_publish(value: str, tzname: str) -> datetime:
    raw = (value or "").strip()
    if not raw:
        die("publish_at está vacío: pon una fecha en el .meta.toml (YYYY-MM-DD HH:mm)")
    try:
        if re.match(r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$", raw):
            naive = datetime.strptime(raw.replace("T", " "), "%Y-%m-%d %H:%M")
            try:
                zone = ZoneInfo(tzname)
            except ZoneInfoNotFoundError:
                die(f"zona horaria desconocida: {tzname} (usa una zona IANA, p. ej. America/Tijuana)")
            return naive.replace(tzinfo=zone)
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            try:
                dt = dt.replace(tzinfo=ZoneInfo(tzname))
            except ZoneInfoNotFoundError:
                die(f"zona horaria desconocida: {tzname}")
        return dt
    except ValueError:
        die(f"fecha inválida: {raw!r} (usa YYYY-MM-DD HH:mm o ISO 8601 con offset)")


def set_sidecar_publish(path: Path, value: str, tzname: str):
    """Escribe la fecha y zona en [video] sin tocar el resto del sidecar."""
    lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
    in_video = False
    seen_pub = seen_tz = False
    insert_at = None
    for i, line in enumerate(lines):
        stripped = line.strip()
        if stripped.startswith("[") and stripped.endswith("]"):
            if in_video and insert_at is None:
                insert_at = i
            in_video = stripped == "[video]"
            continue
        if not in_video:
            continue
        if re.match(r"\s*publish_at\s*=", line):
            lines[i] = f'publish_at = "{value}"\n'
            seen_pub = True
        elif re.match(r"\s*timezone\s*=", line):
            lines[i] = f'timezone = "{tzname}"\n'
            seen_tz = True
    if insert_at is None:
        insert_at = len(lines)
    extra = []
    if not seen_pub:
        extra.append(f'publish_at = "{value}"\n')
    if not seen_tz:
        extra.append(f'timezone = "{tzname}"\n')
    if extra:
        lines[insert_at:insert_at] = extra
    path.write_text("".join(lines), encoding="utf-8")


def load_meta(path: Path) -> dict:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from meta import load_sidecar
    return load_sidecar(path)


def cmd_add(args, cfg):
    file = Path(args.file).resolve()
    if not file.exists():
        die(f"no existe el mp4: {file}")
    if file.suffix.lower() != ".mp4":
        die("solo se pueden programar archivos .mp4")
    meta_path = Path(args.from_file).resolve() if args.from_file else file.with_suffix(".meta.toml")
    if not meta_path.exists():
        die(f"no existe el sidecar: {meta_path} (genéralo con prefill.py --write)")
    meta = load_meta(meta_path)

    publish_local = (args.publish_at or meta.get("publish_at", "") or "").strip()
    tzname = (args.timezone or meta.get("timezone") or cfg["default_timezone"]).strip()
    if args.publish_at or args.timezone:
        if not publish_local:
            die("falta la fecha (--publish-at)")
        set_sidecar_publish(meta_path, publish_local, tzname)

    dt = parse_publish(publish_local, tzname)
    if dt <= datetime.now().astimezone():
        die("la fecha de publicación ya pasó: pon una fecha futura")
    iso = dt.isoformat(timespec="seconds")

    con = connect()
    stem = file.stem
    row = con.execute("SELECT status, video_id FROM jobs WHERE stem = ?", (stem,)).fetchone()
    if row and row["status"] == "uploaded":
        die(f"{stem} ya está subido (video {row['video_id']}); no se reprograma")
    if row:
        con.execute(
            "UPDATE jobs SET file=?, meta=?, title=?, publish_local=?, timezone=?, publish_at=?, "
            "status='pending', error='', updated_at=? WHERE stem=?",
            (str(file), str(meta_path), meta.get("title", ""), publish_local, tzname, iso, utcnow_iso(), stem),
        )
        action = "actualizado"
    else:
        now = utcnow_iso()
        con.execute(
            "INSERT INTO jobs (stem,file,meta,title,publish_local,timezone,publish_at,status,created_at,updated_at) "
            "VALUES (?,?,?,?,?,?,?,'pending',?,?)",
            (stem, str(file), str(meta_path), meta.get("title", ""), publish_local, tzname, iso, now, now),
        )
        action = "programado"
    con.commit()
    con.close()
    print(f"OK: {stem} {action} para {publish_local} ({tzname} → {iso})")


def cmd_list(args, cfg):
    con = connect()
    rows = con.execute("SELECT * FROM jobs ORDER BY publish_at, stem").fetchall()
    con.close()
    items = [
        {
            "stem": r["stem"], "file": r["file"], "title": r["title"],
            "publish_local": r["publish_local"], "timezone": r["timezone"],
            "publish_at": r["publish_at"], "status": r["status"],
            "video_id": r["video_id"], "uploaded_at": r["uploaded_at"],
            "attempts": r["attempts"], "error": r["error"],
        }
        for r in rows
    ]
    if args.json:
        print(json.dumps(items, ensure_ascii=False))
        return
    if not items:
        print("Sin videos programados.")
        return
    for it in items:
        extra = f" · {it['video_id']}" if it["video_id"] else ""
        err = f" · error: {it['error'][:80]}" if it["error"] else ""
        print(f"{it['stem']} · {it['publish_local']} {it['timezone']} · {it['status']}{extra}{err}")


def cmd_cancel(args, cfg):
    con = connect()
    cur = con.execute("DELETE FROM jobs WHERE stem=? AND status='pending'", (args.stem,))
    con.commit()
    count = cur.rowcount
    con.close()
    if count == 0:
        die(f"no hay una programación pendiente para {args.stem}")
    print(f"OK: programación de {args.stem} cancelada")


def cmd_status(args, cfg):
    con = connect()
    rows = con.execute("SELECT status, COUNT(*) AS n FROM jobs GROUP BY status").fetchall()
    counts = {r["status"]: r["n"] for r in rows}
    con.close()
    total = sum(counts.values())
    print(f"Cola: {total} video(s) · " + ", ".join(f"{k}={v}" for k, v in sorted(counts.items())) if total else "Cola vacía.")
    con = connect()
    soon = con.execute("SELECT stem, publish_local, publish_at FROM jobs WHERE status='pending' ORDER BY publish_at").fetchall()
    con.close()
    now = datetime.now().astimezone()
    horizon = now.timestamp() + cfg["lead_hours"] * 3600
    ready = [r for r in soon if datetime.fromisoformat(r["publish_at"]).timestamp() <= horizon]
    for r in ready:
        print(f"Listo para subir: {r['stem']} (se publica {r['publish_local']})")


def cmd_doctor(args, cfg):
    problems = []
    if not cfg["config_path"].exists():
        problems.append(f"falta {cfg['config_path']}")
    try:
        connect().close()
    except (OSError, sqlite3.Error) as e:
        problems.append(f"no se puede abrir la base {db_path()}: {e}")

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
                problems.append(f"falta la imagen {cfg['image']}: corre mise run channel:scheduler:start")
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
        # El archivo es 0600 del usuario host: verificar que el UID del compose
        # realmente puede leerlo dentro del contenedor.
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

    con = connect()
    for r in con.execute("SELECT stem, file, publish_at FROM jobs WHERE status='pending'"):
        if not Path(r["file"]).is_file():
            problems.append(f"falta el mp4 de {r['stem']}: {r['file']}")
        if datetime.fromisoformat(r["publish_at"]) <= datetime.now().astimezone():
            problems.append(f"{r['stem']} tiene la fecha vencida: reprograma con otra fecha")
    con.close()

    if problems:
        for p in problems:
            print(f"channel: doctor: {p}", file=sys.stderr)
        raise SystemExit(1)
    print("OK: binario, secretos, base y videos en orden")


def build_meta_json(job, meta_path: Path, out_dir: Path) -> Path:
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


def run_uploader(job, meta_json: Path, cfg) -> subprocess.CompletedProcess:
    """Corre el uploader y re-emite su progreso como `progreso: N%`.

    Ese es el mismo protocolo que ya usa upload.py, así que la barra de la TUI
    sirve igual para la subida manual y para la programada. El binario escribe
    `Progress: ... (42%) ...` en stdout cada segundo (con \\r cuando no es TTY);
    aquí lo traducimos a stderr sin duplicar porcentajes repetidos.
    """
    # Sin -quiet: con -quiet el binario no emite progreso periódico.
    base = [
        "-filename", "", "-metaJSON", "", "-secrets", "", "-cache", "", "-notify=false",
    ]
    if cfg["runner"] == "docker":
        cmd = [
            "docker", "compose", "-f", str(_resolve(cfg["compose"], REPO_DIR)),
            "run", "--rm", "-T", cfg["service"],
        ]
        idx = base.index("-filename") + 1
        base[idx] = container_path(Path(job["file"]))
        base[base.index("-metaJSON") + 1] = "/state/" + meta_json.name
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
        log(line)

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


def reconcile(cfg):
    """Recupera filas 'uploading' colgadas buscando el video por título exacto."""
    con = connect()
    stuck = con.execute("SELECT stem, title FROM jobs WHERE status='uploading'").fetchall()
    con.close()
    if not stuck:
        return
    log(f"Reconciliando {len(stuck)} fila(s) colgadas…")
    py = sys.executable
    proc = subprocess.run(
        [py, str(Path(__file__).resolve().parent / "manage.py"), "list", "--json"],
        capture_output=True, text=True,
    )
    if proc.returncode != 0:
        log(f"No se pudo reconciliar: {(proc.stderr or proc.stdout).strip()[:200]}")
        return
    try:
        remote = json.loads(proc.stdout or "[]")
    except json.JSONDecodeError:
        log("No se pudo reconciliar: manage.py devolvió JSON inválido")
        return
    by_title = {it.get("title", ""): it.get("id", "") for it in remote if isinstance(it, dict)}
    con = connect()
    for row in stuck:
        vid = by_title.get(row["title"], "")
        if vid:
            con.execute(
                "UPDATE jobs SET status='uploaded', video_id=?, uploaded_at=?, error='', updated_at=? WHERE stem=?",
                (vid, utcnow_iso(), utcnow_iso(), row["stem"]),
            )
            log(f"Reconciliado {row['stem']} → {vid}")
        else:
            con.execute(
                "UPDATE jobs SET status='failed', error=?, updated_at=? WHERE stem=?",
                ("subida colgada sin video encontrado; revisa el canal", utcnow_iso(), row["stem"]),
            )
    con.commit()
    con.close()


def cmd_tick(args, cfg):
    reconcile(cfg)
    con = connect()
    jobs = [dict(r) for r in con.execute("SELECT * FROM jobs WHERE status='pending' ORDER BY publish_at, stem")]
    con.close()
    if not jobs:
        print("No hay videos pendientes por subir.")
        return
    state = state_dir()
    state.mkdir(parents=True, exist_ok=True)
    for job in jobs:
        if datetime.fromisoformat(job["publish_at"]) <= datetime.now().astimezone():
            con = connect()
            con.execute(
                "UPDATE jobs SET status='failed', error=?, updated_at=? WHERE stem=?",
                ("la fecha de publicación ya venció; reprograma", utcnow_iso(), job["stem"]),
            )
            con.commit()
            con.close()
            log(f"{job['stem']}: fecha vencida, no se sube")
            continue
        con = connect()
        con.execute(
            "UPDATE jobs SET status='uploading', attempts=attempts+1, error='', updated_at=? WHERE stem=?",
            (utcnow_iso(), job["stem"]),
        )
        con.commit()
        con.close()
        log(f"Subiendo {job['stem']}…")
        meta_json = None
        try:
            meta_json = build_meta_json(job, Path(job["meta"]), state)
            proc = run_uploader(job, meta_json, cfg)
            vid = extract_video_id(proc.stdout) or extract_video_id(proc.stderr)
            if proc.returncode == 0 and vid:
                con = connect()
                con.execute(
                    "UPDATE jobs SET status='uploaded', video_id=?, uploaded_at=?, error='', updated_at=? WHERE stem=?",
                    (vid, utcnow_iso(), utcnow_iso(), job["stem"]),
                )
                con.commit()
                con.close()
                print("progreso: 100%", file=sys.stderr, flush=True)
                print(f"OK: {job['stem']} → https://www.youtube.com/watch?v={vid}")
            else:
                err = (proc.stdout or proc.stderr or f"uploader salió con código {proc.returncode}").strip()
                con = connect()
                con.execute(
                    "UPDATE jobs SET status='failed', error=?, updated_at=? WHERE stem=?",
                    (err[-400:], utcnow_iso(), job["stem"]),
                )
                con.commit()
                con.close()
                die(f"falló la subida de {job['stem']}: {err[-300:]}")
        finally:
            if meta_json is not None:
                meta_json.unlink(missing_ok=True)


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Cola de subidas programadas de Otro Server")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("list", help="lista la cola")
    s.add_argument("--json", action="store_true")
    s = sub.add_parser("add", help="programa un mp4 desde su .meta.toml")
    s.add_argument("file")
    s.add_argument("--from-file", dest="from_file", default="", help="sidecar .meta.toml")
    s.add_argument("--publish-at", dest="publish_at", default="", help="YYYY-MM-DD HH:mm (se escribe en el TOML)")
    s.add_argument("--timezone", dest="timezone", default="", help="zona IANA, default America/Tijuana")
    s = sub.add_parser("cancel", help="cancela una programación pendiente")
    s.add_argument("stem")
    sub.add_parser("status", help="resumen de la cola")
    sub.add_parser("tick", help="sube los videos pendientes ahora")
    sub.add_parser("doctor", help="comprueba binario, secretos, base y videos")
    args = p.parse_args(argv)

    cfg = load_config()
    try:
        {"add": cmd_add, "list": cmd_list, "cancel": cmd_cancel,
         "status": cmd_status, "doctor": cmd_doctor, "tick": cmd_tick}[args.cmd](args, cfg)
    except SystemExit:
        raise
    except Exception as e:  # nunca traceback en comandos de operación
        die(f"error inesperado: {e}")
    return 0


if __name__ == "__main__":
    main()
