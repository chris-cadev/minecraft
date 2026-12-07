#!/usr/bin/env python3
"""Prefill de metadata desde templates TOML (copy/templates/, sin redes).

Uso:
  prefill.py NOMBRE.mp4                      → JSON {title, description, tags, privacy}
  prefill.py ARCHIVO.mp4 --write [--template T] [--force]
      genera <nombre>.meta.toml junto al mp4 (no sobrescribe sin --force)
  prefill.py ARCHIVO.mp4 --check              → valida que no queden {{...}}
  prefill.py --check ARCHIVO.meta.toml        → valida un sidecar existente

Sin --template se usa la serie del nombre (si hay template para ella, si no base).
"""
import argparse
import json
import sys
from pathlib import Path

import re as _re

from meta import (BODY_MARKER, SERIES_LABEL, build_metadata, check_metadata,
                  load_sidecar, parse_name, selectable_templates, unresolved,
                  with_game_context)

CHANNEL_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent


def clean_stem(stem: str) -> str:
    """Limpia nombres sin convención: quita [tags], sufijos '| ...' y '- ...', dígitos."""
    s = _re.sub(r"\[[^\]]*\]", " ", stem)
    s = s.split("|")[0]
    s = _re.sub(r"\s+-\s+[a-zA-Z][a-zA-Z ]{1,40}$", " ", s)  # sufijo " - Otro Server"
    s = _re.sub(r"\d{4,8}", " ", s)
    s = _re.sub(r"[_\-]+", " ", s)
    s = _re.sub(r"\s+", " ", s).strip(" -.")
    return " ".join(w.capitalize() for w in s.split()) if s else stem


def resolve_chapters(origen: str, about: str = "", trace_dir: str = "") -> list[tuple[str, str]]:
    """Origen = .txt (importa) o video (autodetecta con chapters.py)."""
    src = Path(origen)
    if not src.exists():
        print(f"Error: no existe {origen}", file=sys.stderr)
        sys.exit(1)
    sys.path.insert(0, str(SCRIPTS_DIR))
    if src.suffix.lower() == ".txt":
        if trace_dir:
            print("aviso: --trace-dir solo aplica con video (importar txt no corre detección ni VLM); se ignora.",
                  file=sys.stderr)
        from chapters import parse_txt, fmt_ts
        bounds = parse_txt(src)
        if not bounds:
            print(f"Error: sin capítulos legibles en {origen}", file=sys.stderr)
            sys.exit(1)
        return [(fmt_ts(t), title) for t, title in bounds]
    import subprocess as _sp
    import json as _json
    cmd = [sys.executable, str(SCRIPTS_DIR / "chapters.py"), str(src), "--format", "json"]
    if about:
        cmd += ["--about", about]
    if trace_dir:
        cmd += ["--trace", trace_dir]
    r = _sp.run(cmd, capture_output=True, text=True, timeout=900)
    if r.returncode != 0:
        print(f"Error: chapters.py falló: {r.stderr.strip()[-300:]}", file=sys.stderr)
        sys.exit(1)
    try:
        data = _json.loads(r.stdout or "{}")
    except ValueError:
        print("Error: chapters.py devolvió JSON inválido.", file=sys.stderr)
        sys.exit(1)
    return [(c["label"], c["title"]) for c in data.get("chapters", [])]


def sidecar_for(src: Path) -> Path:
    return src.parent / f"{src.stem}.meta.toml"


def parse_args(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("file", nargs="?", default="",
                   help="mp4 en videos/exports/ o .meta.toml para --check")
    p.add_argument("--template", default="", help="nombre del template hijo (default: serie del archivo)")
    p.add_argument("--write", action="store_true", help="genera el .meta.toml junto al mp4")
    p.add_argument("--out", default="", help="ruta de salida explícita del .meta.toml")
    p.add_argument("--force", action="store_true", help="sobrescribe el .meta.toml existente")
    p.add_argument("--check", action="store_true", help="valida placeholders sin resolver")
    p.add_argument("--edit", action="store_true",
                   help="abre el .meta.toml en nvim (o $EDITOR/vi) tras generarlo")
    p.add_argument("--chapters", default="",
                   help=".txt con capítulos o video para autodetectar (solo con --write)")
    p.add_argument("--trace-dir", default="",
                   help="directorio de traza (se reenvía a chapters.py, solo con video)")
    p.add_argument("--about", default="",
                   help="de qué trata el video (pista para titular; default: título/serie del nombre)")
    p.add_argument("--list-templates", dest="list_templates", action="store_true",
                   help="lista templates seleccionables (selectable/) en JSON")
    return p.parse_args(argv)


def die(msg: str) -> int:
    print(f"Error: {msg}", file=sys.stderr)
    return 1


def main(argv=None) -> int:
    args = parse_args(argv)

    if args.list_templates:
        print(json.dumps({"templates": selectable_templates()}, ensure_ascii=False))
        return 0

    if not args.file:
        return die("falta el archivo (mp4 o .meta.toml)")

    src = Path(args.file)

    # --check sobre un sidecar ya existente
    if src.suffix == ".toml" and args.check and not args.write:
        if not src.exists():
            return die(f"no existe: {src}")
        meta = load_sidecar(src)
        missing = check_metadata(meta)
        if missing:
            return die(f"placeholders sin resolver en {src}: {', '.join(missing)}")
        print(json.dumps({"ok": True, "file": str(src)}, ensure_ascii=False))
        return 0

    info = parse_name(src.stem)
    if args.template:
        # --template explícito manda sobre el nombre (serie y etiqueta).
        info["serie"] = args.template
        info["serie_label"] = SERIES_LABEL.get(args.template, args.template.upper())
    if not info["fecha"]:
        # Sin fecha real: no se inventa con mtime (no es fecha de grabación).
        info["fecha_real"] = False
        info["titulo"] = clean_stem(src.stem)
    else:
        info["fecha_real"] = True
    existing = sidecar_for(src) if src.suffix.lower() == ".mp4" else None

    # Sin --write ni --template: si ya hay sidecar, ese manda (lo editado a mano gana).
    if existing is not None and existing.exists() and not args.write and not args.template:
        meta = load_sidecar(existing)
        print(json.dumps({"title": meta["title"], "description": meta["description"],
                          "tags": ", ".join(meta["tags"]), "privacy": meta["privacy"],
                          "from": str(existing)}, ensure_ascii=False))
        return 0

    tpl = args.template or (info["serie"] if info["serie"] in selectable_templates() else "base")
    if args.about:
        about = args.about
    else:
        # Auto-inferido (título/serie o stem limpio) + ancla del juego, nunca prompts.
        base = (f'{info["titulo"]} ({info["serie_label"].lower()})' if info["fecha"]
                else clean_stem(src.stem))
        about = with_game_context(base)
    chapters = resolve_chapters(args.chapters, about, args.trace_dir) if args.chapters else None
    try:
        meta = build_metadata(tpl, info, chapters=chapters)
    except (FileNotFoundError, ValueError) as e:
        return die(str(e))

    if args.check and not args.write:
        missing = check_metadata({**meta, "description": meta["description"].replace(BODY_MARKER, "")})
        # El marcador de cuerpo es esperado al generar; --check valida el resto (título/tags/estructura)
        if missing:
            return die(f"placeholders sin resolver: {', '.join(missing)}")
        print(json.dumps({"ok": True, "template": tpl}, ensure_ascii=False))
        return 0

    if args.write:
        out = Path(args.out) if args.out else (src.parent / f"{src.stem}.meta.toml" if src.suffix == ".mp4"
                                                else src.parent / f"{src.name}.meta.toml")
        if out.exists() and not args.force:
            return die(f"ya existe {out} (edítalo a mano o usa --force)")
        from meta import dump_sidecar, open_in_editor
        out.write_text(dump_sidecar(meta))
        if args.edit:
            open_in_editor(out)
        result: dict = {"ok": True, "file": str(out), "template": tpl}
        if args.chapters and args.trace_dir:
            result["trace"] = args.trace_dir
        print(json.dumps(result, ensure_ascii=False))
        return 0

    print(json.dumps({"title": meta["title"], "description": meta["description"],
                      "tags": ", ".join(meta["tags"]), "privacy": meta["privacy"]},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
