#!/usr/bin/env python3
"""Utilidades compartidas: templates TOML con herencia + placeholders {{var}}.

Templates: channel/copy/templates/*.toml con `inherits = "<padre>"`.
Solo stdlib (tomllib + re). Usado por prefill.py, upload.py y manage.py.
"""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
TEMPLATES = CHANNEL_DIR / "copy" / "templates"
SELECTABLE = TEMPLATES / "selectable"

SERIES_LABEL = {"recopilacion": "RECOPILACIÓN", "gameplay": "GAMEPLAY", "tutorial": "TUTORIAL"}
DEFAULT_TIMEZONE = "America/Tijuana"

PLACEHOLDER = re.compile(r"\{\{\s*(\w+)\s*\}\}")
BODY_MARKER = "[ESCRIBE AQUÍ qué pasa en este video]"


def parse_name(stem: str):
    m = re.match(r"(\d{4}-\d{2}-\d{2})_([a-z]+)_(.+)", stem)
    if not m:
        return {"serie": "recopilacion", "fecha": "", "slug": stem,
                "titulo": stem.replace("-", " ").replace("_", " ").strip().title() or stem,
                "serie_label": SERIES_LABEL["recopilacion"]}
    fecha, serie, slug = m.group(1), m.group(2), m.group(3)
    label = SERIES_LABEL.get(serie, serie.upper())
    titulo = " ".join(w.capitalize() for w in slug.split("-"))
    return {"serie": serie, "fecha": fecha, "slug": slug, "titulo": titulo, "serie_label": label}


def game_name() -> str:
    """Juego del canal para anclar vocabulario (default Minecraft, override por env)."""
    return (os.environ.get("CHAPTERS_GAME", "Minecraft") or "").strip()


def with_game_context(about: str) -> str:
    """Agrega el ancla del juego al contexto auto-inferido (nunca al explícito).

    Si ya menciona el juego o no hay juego configurado, lo deja tal cual.
    Si no hay contexto, devuelve solo el ancla.
    """
    game = game_name()
    if not game:
        return about
    if not about:
        return f"video de {game}"
    if game.lower() in about.lower():
        return about
    return f"{about} — video de {game}"


def _load_toml(path: Path) -> dict:
    import tomllib
    with open(path, "rb") as f:
        return tomllib.load(f)


def load_template(name: str) -> dict:
    """Resuelve herencia `inherits` y devuelve dict mergeado. Ciclos = ValueError."""
    seen: list[str] = []
    chain: list[dict] = []
    cur = name or "base"
    while True:
        if cur in seen:
            raise ValueError(f"herencia circular en templates: {' -> '.join([*seen, cur])}")
        seen.append(cur)
        p = TEMPLATES / f"{cur}.toml"
        if not p.exists():
            if cur == "base":
                raise FileNotFoundError(f"falta template base: {p}")
            cur = "base"  # serie desconocida → base
            continue
        data = _load_toml(p)
        chain.append(data)
        parent = data.get("inherits")
        if not parent:
            break
        cur = str(parent)
    merged: dict = {}
    for data in reversed(chain):
        for k, v in data.items():
            if k == "inherits":
                continue
            if isinstance(v, dict) and isinstance(merged.get(k), dict):
                merged[k] = {**merged[k], **v}
            else:
                merged[k] = v
    return merged


def selectable_templates() -> list[str]:
    if SELECTABLE.is_dir():
        return sorted(p.stem for p in SELECTABLE.glob("*.toml"))
    return sorted(p.stem for p in TEMPLATES.glob("*.toml") if p.stem != "base")


def render(text: str, variables: dict) -> str:
    def sub(m):
        key = m.group(1)
        return str(variables.get(key, m.group(0)))
    return PLACEHOLDER.sub(sub, text or "")


def build_metadata(template_name: str, info: dict, body: str | None = None,
                   chapters: list[tuple[str, str]] | None = None) -> dict:
    tpl = load_template(template_name)
    video = tpl.get("video", {})
    desc = tpl.get("description", {})
    fecha = info["fecha"]
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", fecha or "")
    fecha_corta = f"{m.group(3)}/{m.group(2)}/{m.group(1)}" if m else (fecha or "")
    variables = {
        "titulo": info["titulo"],
        "serie": info["serie"],
        "serie_label": info["serie_label"],
        "fecha": fecha,
        "fecha_corta": fecha_corta,
        "description": body if body is not None else BODY_MARKER,
    }
    title = render(str(video.get("title", "[{{serie_label}}] {{titulo}} | Otro Server")), variables)
    tags = video.get("tags", [])
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]
    header = render(str(desc.get("header", "")), variables)
    # body en el template puede ser literal "{{description}}" → se sustituye por el cuerpo real
    raw_body = str(desc.get("body", "{{description}}"))
    body_rendered = render(raw_body, variables)
    if chapters:
        body_rendered = inject_chapters(body_rendered, chapters)
    footer = render(str(desc.get("footer", "")), variables)
    if not info.get("fecha_real", True):
        # Sin fecha real de grabación: se omite en vez de inventarla con mtime.
        kept = []
        for line in footer.splitlines():
            # quita fragmento inline "... / Grabado el ..." o líneas dedicadas
            line = re.sub(r"\s*/\s*Grabado el.*$", "", line)
            if line.strip().lower().startswith("grabado el"):
                continue
            kept.append(line)
        footer = "\n".join(kept)
        # "Serie: X · Fecha: " (vacía) → "Serie: X"
        footer = re.sub(r"\s*·\s*Fecha:\s*(?=\n|$)", "", footer).strip()
    parts = [p.strip() for p in (header.strip(), body_rendered.strip(), footer.strip()) if p.strip()]
    # Evita duplicar el cuerpo si header ya lo incluye (caso base: header termina con {{description}})
    description = "\n\n".join(parts)
    return {
        "title": title,
        "description": description,
        "tags": list(tags),
        "privacy": str(video.get("privacy", "private")),
        "category": str(video.get("category", "20")),
    }


def unresolved(text: str) -> list[str]:
    return sorted(set(PLACEHOLDER.findall(text or "")))


def check_metadata(meta: dict) -> list[str]:
    found: list[str] = []
    for value in (meta.get("title", ""), meta.get("description", "")):
        text = str(value)
        found += unresolved(text)
        if "[ESCRIBE AQUÍ" in text:
            found.append("{{description}} sin rellenar")
    return sorted(set(found))


def _q(s: str) -> str:
    return s.replace("\\", "\\\\").replace('"""', '\\"\\"\\"')


def fmt_chapter_label(sec: float) -> str:
    sec = int(round(sec))
    m, s = divmod(sec, 60)
    h, m = divmod(m, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def inject_chapters(body: str, chapters: list[tuple[str, str]]) -> str:
    """Reemplaza el bloque de ejemplo 'Capítulos:...' por capítulos reales.

    chapters = [(label, title)] ya formateados. Si no hay bloque, lo agrega
    al final. Las guardas de formato las garantiza quien genera; aquí solo
    se sustituye texto.
    """
    block = "Capítulos:\n" + "\n".join(f"{label} {title}" for label, title in chapters)
    idx = body.find("Capítulos:")
    if idx == -1:
        return body.rstrip() + "\n\n" + block
    return body[:idx].rstrip() + "\n\n" + block


def dump_sidecar(meta: dict) -> str:
    tags = ", ".join(f'"{_q(t)}"' for t in meta.get("tags", []))
    return (
        "[video]\n"
        f'title = """{_q(meta.get("title", ""))}"""\n'
        f"tags = [{tags}]\n"
        f'privacy = "{_q(meta.get("privacy", "private"))}"\n'
        f'category = "{_q(meta.get("category", "20"))}"\n'
        f'publish_at = "{_q(meta.get("publish_at", ""))}"\n'
        f'timezone = "{_q(meta.get("timezone", DEFAULT_TIMEZONE))}"\n'
        "\n[description]\n"
        f'body = """{_q(meta.get("description", ""))}"""\n'
    )


def resolve_editor() -> list[str]:
    """nvim si está instalado, si no $EDITOR, si no vi. Nunca GUI."""
    if shutil.which("nvim"):
        return ["nvim"]
    editor = os.environ.get("EDITOR", "").strip()
    if editor:
        return editor.split()
    return ["vi"]


def open_in_editor(path: Path) -> int:
    """Abre path en el editor con la terminal heredada. Solo con TTY real."""
    if not sys.stdin.isatty():
        print(f"Ábrelo a mano: {path}")
        return 0
    cmd = resolve_editor()
    try:
        return subprocess.run([*cmd, str(path)]).returncode
    except FileNotFoundError:
        print(f"Error: no se encontró el editor {' '.join(cmd)} — ábrelo a mano: {path}")
        return 1


def load_sidecar(path: Path) -> dict:
    """Lee un .meta.toml generado (sección [video] + [description] body)."""
    data = _load_toml(path)
    video = data.get("video", {})
    desc = data.get("description", {})
    tags = video.get("tags", [])
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]
    description = desc.get("body", desc.get("header", ""))
    if isinstance(description, str) and not description and desc.get("header"):
        description = desc["header"]
    return {
        "title": str(video.get("title", "")),
        "description": str(description or ""),
        "tags": list(tags),
        "privacy": str(video.get("privacy", "private")),
        "category": str(video.get("category", "20")),
        "publish_at": str(video.get("publish_at", "") or "").strip(),
        "timezone": str(video.get("timezone", "") or DEFAULT_TIMEZONE).strip() or DEFAULT_TIMEZONE,
    }
