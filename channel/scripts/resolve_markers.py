#!/usr/bin/env python3
"""Resolve Timeline Markers -> capítulos YouTube (stdlib, sin dependencias).

Port repo-local de /home/chris/Work/tools/resolve_edl_to_youtube.py:
convierte Timeline Markers to EDL y Edit Index .csv de DaVinci Resolve
a lista HH:MM:SS Título lista para inyectar al .meta.toml.

Uso:
  resolve_markers.py markers.edl --title "Mi video" [-o chapters.txt]
  resolve_markers.py edit-index.csv --title "Mi video"

Reglas (spec channel-resolve-markers):
- Hora siempre HH:MM:SS de 2 dígitos (no MM:SS aunque <1h).
- Offset auto: si todo >=1h se resta 1h (timeline típico 01:00:00:00).
- Frames truncados a segundo (nunca redondeo; :56 existe en 60fps pero no en 25).
- 00:00:00 = --title o stem del archivo; avisos stderr si <3 capítulos o alguno <10s.
- fps interno 25 (suficiente al truncar; sin flag expuesto).
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path

FPS = 25.0

EVENT_RE = re.compile(
    r"^(?P<num>\d{3})\s+\S+\s+[VA]+\s+[CDBWKM]\S*\s+"
    r"(?P<src_in>\S+)\s+(?P<src_out>\S+)\s+"
    r"(?P<rec_in>\S+)\s+(?P<rec_out>\S+)"
)
M_RE = re.compile(r"\|M:(.*?)(?:\||$)")
C_RE = re.compile(r"\|C:(?:ResolveColor)?(\w+)")
D_RE = re.compile(r"\|D:(.*?)(?:\||$)")
TC_RE = re.compile(r"^(\d+)[:;.,](\d{1,2})[:;.,](\d{1,2})[:;.,](\d{1,3})$")


def parse_tc_to_frames(tc: str, fps: float = FPS) -> int:
    m = TC_RE.match(tc.strip())
    if not m:
        raise ValueError(f"timecode inválido: {tc!r}")
    h, mi, s, _f = (int(x) for x in m.groups())
    total_seconds = h * 3600 + mi * 60 + s
    # Solo precisión de segundo: frames truncados (evita depender del fps exacto).
    return int(round(total_seconds * fps))


def frames_to_seconds(frames: int, fps: float = FPS) -> int:
    return int(frames // int(round(fps)) if fps.is_integer() else int(frames / fps))


def format_yt(total_seconds: int) -> str:
    total_seconds = max(0, total_seconds)
    h, rem = divmod(total_seconds, 3600)
    mi, s = divmod(rem, 60)
    return f"{h:02d}:{mi:02d}:{s:02d}"


def read_text(path: Path) -> str:
    for enc in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return path.read_text(encoding=enc)
        except (UnicodeDecodeError, ValueError):
            continue
    return path.read_text(encoding="latin-1", errors="replace")


def parse_edl(text: str) -> list[dict]:
    """Soporta 2 sabores: línea |C:|M:|D: moderna y nota libre vieja."""
    markers: list[dict] = []
    pending: dict | None = None
    note_lines: list[str] = []

    def flush() -> None:
        nonlocal pending, note_lines
        if not pending:
            note_lines = []
            return
        raw = " ".join(note_lines).strip()
        name, color = pending["name"], pending["color"]
        if raw:
            m = M_RE.search(raw)
            d = D_RE.search(raw)
            c = C_RE.search(raw)
            if m:
                name = m.group(1).strip() or name
            elif d and d.group(1).strip():
                name = re.sub(r"\s+", " ", d.group(1).strip())
            elif raw and not raw.startswith("|"):
                name = re.sub(r"\s+", " ", raw.lstrip("* ").strip())
            if c:
                color = c.group(1).strip()
        if not name:
            name = f"Marker {pending['num']}"
        markers.append({"tc": pending["tc"], "name": name, "color": color})
        pending, note_lines = None, []

    for line in text.splitlines():
        ev = EVENT_RE.match(line.strip())
        if ev:
            flush()
            pending = {
                "num": ev.group("num"),
                "tc": ev.group("rec_in"),
                "name": "",
                "color": "",
            }
            continue
        if pending is None:
            continue
        if line.strip() == "":
            continue
        note_lines.append(line.strip())
    flush()
    return markers


def parse_edit_index_csv(path: Path) -> list[dict]:
    """Edit Index .csv de Resolve: título en Notes (Name suele vacía)."""
    text = read_text(path)
    reader = csv.DictReader(text.splitlines())
    if not reader.fieldnames:
        raise ValueError("CSV sin cabecera")
    cols = {c.lower().strip(): c for c in reader.fieldnames}
    tc_candidates = [cols[k] for k in
                     ("record in", "source in", "timeline in", "in", "timecode", "start tc", "start")
                     if k in cols]
    name_candidates = [cols[k] for k in
                       ("notes", "comments", "comment", "name", "marker name", "title",
                        "edl clip name", "marker keywords")
                       if k in cols]
    color_col = next((cols[k] for k in ("color", "marker color") if k in cols), None)
    if not tc_candidates or not name_candidates:
        raise ValueError(f"CSV sin columnas reconocibles (hay: {reader.fieldnames})")
    out = []
    for row in reader:
        tc = next(((row.get(c) or "").strip() for c in tc_candidates if (row.get(c) or "").strip()), "")
        if not tc or not TC_RE.match(tc):
            continue
        name = next(((row.get(c) or "").strip() for c in name_candidates if (row.get(c) or "").strip()), "")
        out.append({"tc": tc, "name": name or "Capitulo",
                    "color": (row.get(color_col) or "").strip() if color_col else ""})
    return out


def to_chapters(raw: list[dict], title: str, min_gap: int = 10) -> list[tuple[int, str]]:
    """Aplica offset auto + 00:00:00=título + orden; avisa a stderr sin bloquear."""
    if not raw:
        raise ValueError("no se encontraron markers")
    frames = [(parse_tc_to_frames(m["tc"], FPS), m) for m in raw]
    frames.sort(key=lambda x: x[0])
    start_f = int(round(3600 * FPS)) if min(f for f, _ in frames) >= 3600 * FPS else 0
    chapters: list[tuple[int, str]] = []
    for f, m in frames:
        sec = frames_to_seconds(f - start_f, FPS)
        if sec < 0:
            print(f"aviso: marker '{m['name']}' antes del inicio, se fija a 0", file=sys.stderr)
            sec = 0
        chapters.append((sec, re.sub(r"\s+", " ", m["name"]).strip() or "Capitulo"))
    chapters.sort(key=lambda x: x[0])
    if chapters[0][0] != 0:
        chapters.insert(0, (0, title))
    else:
        chapters[0] = (0, title)
    if len(chapters) < 3:
        print("aviso: YouTube necesita mínimo 3 capítulos para mostrarlos.", file=sys.stderr)
    for (s1, _), (s2, t2) in zip(chapters, chapters[1:]):
        if s2 - s1 < min_gap:
            print(f"aviso: '{t2}' dura {s2 - s1}s (<{min_gap}s).", file=sys.stderr)
    return chapters


def convert(path: Path, title: str = "", min_gap: int = 10) -> list[tuple[str, str]]:
    """Punto de entrada para prefill.py: devuelve [(HH:MM:SS, título)]."""
    if path.suffix.lower() == ".csv":
        raw = parse_edit_index_csv(path)
    else:
        raw = parse_edl(read_text(path))
    video_title = title or path.stem
    return [(format_yt(s), t) for s, t in to_chapters(raw, video_title, min_gap)]


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Export de Resolve (.edl/.csv) -> capítulos YouTube")
    ap.add_argument("input", type=Path, help="markers.edl o Edit Index .csv de Resolve")
    ap.add_argument("-o", "--output", type=Path, default=None, help="archivo de salida (default: stdout)")
    ap.add_argument("--title", default=None, help="título para 00:00:00 (default: nombre del archivo)")
    ap.add_argument("--min-gap", type=int, default=10, help="aviso si un capítulo dura menos (YouTube pide >=10s)")
    args = ap.parse_args(argv)
    try:
        if args.input.suffix.lower() == ".csv":
            raw = parse_edit_index_csv(args.input)
        else:
            raw = parse_edl(read_text(args.input))
    except (ValueError, OSError) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    if not raw:
        print("Error: no se encontraron markers", file=sys.stderr)
        return 1
    try:
        chapters = to_chapters(raw, args.title or args.input.stem, args.min_gap)
    except ValueError as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    lines = [f"{format_yt(s)} {t}" for s, t in chapters]
    out = "\n".join(lines) + "\n"
    if args.output:
        args.output.write_text(out, encoding="utf-8")
        print(f"{len(lines)} capítulos -> {args.output}", file=sys.stderr)
    else:
        sys.stdout.write(out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
