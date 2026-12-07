#!/usr/bin/env python3
"""Capítulos para un video en una sola pasada liviana + puntaje suave (stdlib).

Uso:
  chapters.py VIDEO.mp4 [--format txt|json] [--from-txt CAPS.txt] [--no-titles]
  chapters.py VIDEO.mp4 --titles-only   → solo titula (requiere --boundaries "0,62,...")

Sin --from-txt: una pasada ffmpeg (frames chicos a pipe + silencedetect en
stderr) → señales cambio-visual, bajón-audio, tiempo-desde-corte → motor
difuso → N fronteras (N del autobalance por duración). Los timestamps quedan
en el timeline del video dado, a segundo nativo, nunca redondeados a rejilla.
Con --from-txt: importa capítulos MM:SS/H:MM:SS existentes en vez de detectar.

Titulado: VLM OpenAI-compatible en un lote sobre los frames de frontera
(CHAPTERS_VLM_URL, default http://localhost:1234/v1; CHAPTERS_VLM_MODEL).
Sin backend → títulos [ESCRIBE AQUÍ ...] (los atora prefill --check).
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

MARKER = "[ESCRIBE AQUÍ el título]"
TARGET_LEN = 45.0      # largo objetivo por capítulo (autobalance)


def _profiles() -> dict:
    return {
        "es": {"name": "español (mexicano, Tijuana casual)",
               "in_lang": "en español",
               "search_lang": "en español",
               "no_mix": "todo en español, sin inglés",
               "max_words_desc": 8, "max_words_title": 6,
               "voice": ("primera persona del presente, verbo de acción al inicio "
                         "(como 'Reviso los cofres', 'Cruzo el lago', 'Las encierro'); "
                         "prohibidos imperativos al espectador, infinitivos sueltos, "
                         "ganchos de curiosidad y paréntesis de promesa")},
        "en": {"name": "English",
               "in_lang": "in English",
               "search_lang": "in English",
               "no_mix": "all in English, no Spanish",
               "max_words_desc": 8, "max_words_title": 6,
               "voice": ("first person present tense, action verb first "
                         "(like 'I check the chests', 'I cross the lake'); "
                         "no imperatives to the viewer, no bare infinitives, "
                         "no curiosity hooks, no promise parentheses")},
    }


def lang_profile() -> tuple[str, dict]:
    """Perfil de idioma desde CHAPTERS_LANG (default es). Fallback es + aviso."""
    lang = (os.environ.get("CHAPTERS_LANG", "es") or "es").strip().lower()
    profiles = _profiles()
    if lang not in profiles:
        print(f"aviso: CHAPTERS_LANG='{lang}' no soportado; uso 'es'.", file=sys.stderr)
        lang = "es"
    return lang, profiles[lang]


def get_profile(lang: str) -> dict:
    """Perfil por nombre ya validado (es/en). Desconocido → es."""
    return _profiles().get(lang, _profiles()["es"])


def infer_about(video: Path) -> str:
    """Contexto desde el nombre si sigue YYYY-MM-DD_serie_slug; si no, vacío.

    El --about explícito siempre gana; esto solo rellena cuando no lo hay.
    """
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from meta import parse_name
    info = parse_name(video.stem)
    if not info.get("fecha"):
        return ""
    return f'{info["titulo"]} ({info["serie_label"].lower()})'


def min_gap() -> float:
    """Mínimo por capítulo: CHAPTERS_MIN_GAP (default 30s; YouTube exige ≥10)."""
    try:
        return max(10.0, float(os.environ.get("CHAPTERS_MIN_GAP", "30")))
    except ValueError:
        return 30.0


MIN_TOTAL_RATIO = 3.0  # debajo de 3×GAP no caben 3 capítulos del mínimo
FRAME_FPS = 2.0        # resolución de análisis (0.5s; NO es rejilla de corte)
FRAME_W = 320          # ancho de análisis (alto se deduce)
FRAME_W = 320


def die(msg: str) -> int:
    print(f"Error: {msg}", file=sys.stderr)
    return 1


def probe_duration(path: Path) -> float:
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", str(path)],
            capture_output=True, text=True, timeout=60)
    except FileNotFoundError:
        die("falta ffprobe. Instala ffmpeg.")
        sys.exit(1)
    if out.returncode != 0:
        print(f"Error: ffprobe falló sobre {path}", file=sys.stderr)
        sys.exit(1)
    try:
        return float(json.loads(out.stdout or "{}").get("format", {}).get("duration", 0) or 0)
    except (ValueError, TypeError):
        print(f"Error: ffprobe devolvió duración inválida para {path}", file=sys.stderr)
        sys.exit(1)


def autobalance(duration: float) -> tuple[int, float]:
    """Devuelve (N capítulos, intervalo F de muestreo). N incluye el 00:00.

    N=0 cuando no caben 3 capítulos del mínimo (D < 3×GAP).
    """
    gap = min_gap()
    if duration < MIN_TOTAL_RATIO * gap:
        return 0, 0.0
    n = max(3, round(duration / TARGET_LEN))
    n = min(n, max(3, int(duration // gap)))
    f = duration / (n * 2)
    return n, f


# --- puntaje suave (triangular + centroide) ---

def tri(x: float, a: float, b: float, c: float) -> float:
    if x <= a or x >= c:
        return 0.0
    if x == b:
        return 1.0
    return (x - a) / (b - a) if x < b else (c - x) / (c - b)


def fuzzy_score(visual: float, silencio: float, espac: float) -> float:
    """visual/silencio en [0,1]; espac = (t-ultimo)/L. Sale puntaje [0,1]."""
    v_bajo = tri(visual, -0.1, 0.0, 0.35)
    v_medio = tri(visual, 0.15, 0.45, 0.75)
    v_alto = tri(visual, 0.55, 1.0, 1.1)
    s_no = tri(silencio, -0.1, 0.0, 0.5)
    s_si = tri(silencio, 0.4, 1.0, 1.1)
    e_corto = tri(espac, -0.1, 0.0, 0.6)
    e_medio = tri(espac, 0.4, 1.0, 1.6)
    e_largo = tri(espac, 1.2, 2.5, 3.0)

    # consecuentes singletons (agregación por máximo, tipo Sugeno)
    out: dict[float, float] = {}
    def regla(act: float, val: float):
        if act > 0:
            out[val] = max(out.get(val, 0.0), act)

    regla(min(v_alto, s_si), 0.95)      # cambio grande + silencio → frontera
    regla(min(v_alto, s_no), 0.75)      # cambio grande solo → probable
    regla(min(v_medio, s_si), 0.70)     # cambio medio + silencio → probable
    regla(min(v_medio, s_no, e_largo), 0.60)  # tardó + algo cambió → corta
    regla(min(v_bajo, e_largo), 0.45)   # tardó aunque esté plano → corta
    regla(min(v_medio, s_no, e_medio), 0.35)
    regla(min(v_medio, e_corto), 0.15)  # muy pegado al anterior → suprime
    regla(min(v_alto, e_corto), 0.30)   # cambio fuerte pero pegado → baja
    regla(min(v_bajo, e_corto), 0.05)   # nada + pegado → nada
    regla(min(v_bajo, s_no, e_medio), 0.10)
    if not out:
        return 0.0
    return sum(a * v for v, a in out.items()) / sum(out.values())


# --- una sola pasada ffmpeg ---

def analyze(path: Path, duration: float) -> tuple[list[float], list[float], list[float], list[float]]:
    """Devuelve (tiempos, cambio_visual[0,1], silencio[0,1], diff_crudo). Un solo decode."""
    cmd = ["ffmpeg", "-hide_banner", "-v", "error", "-i", str(path),
           "-vf", f"scale={FRAME_W}:-2,fps={FRAME_FPS}",
           "-f", "rawvideo", "-pix_fmt", "gray", "pipe:1",
           "-af", "silencedetect=noise=-35dB:d=1.0",
           "-vn", "-sn", "-dn", "-f", "null", "-"]
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=max(300, int(duration * 2)))
    except FileNotFoundError:
        print("Error: falta ffmpeg. Instálalo.", file=sys.stderr)
        sys.exit(1)
    if proc.returncode != 0:
        print(f"Error: ffmpeg falló analizando {path}: {proc.stderr[-400:].decode('utf-8', 'replace')}",
              file=sys.stderr)
        sys.exit(1)
    starts = [float(m.group(1)) for m in re.finditer(rb"silence_start:\s*([0-9.]+)", proc.stderr)]
    ends: list[tuple[float, float]] = [
        (float(m.group(1)), float(m.group(2)))
        for m in re.finditer(rb"silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)", proc.stderr)]
    sil: list[tuple[float, float]] = []
    ei = 0
    for s in starts:
        while ei < len(ends) and ends[ei][0] < s:
            ei += 1
        sil.append((s - 0.5, (ends[ei][0] + 0.5) if ei < len(ends) else (s + 60.0)))

    w = FRAME_W
    raw = proc.stdout
    total = len(raw)
    h_found = 0
    for hc in (180, 176, 200, 160, 240, 120, 90, 360, 320, 270, 272, 182, 178):
        if total % (w * hc) == 0 and total // (w * hc) > 0:
            h_found = hc
            break
    if not h_found:
        print("Error: no se pudo deducir el alto de los frames a pipe.", file=sys.stderr)
        sys.exit(1)
    step = w * h_found
    frames = [raw[i:i + step] for i in range(0, total - step + 1, step)]

    times = [i / FRAME_FPS for i in range(len(frames))]
    raw_diffs: list[float] = [0.0]
    for prev, cur in zip(frames, frames[1:]):
        acc = sum(abs(a - b) for a, b in zip(prev, cur))
        raw_diffs.append(acc / len(cur))
    # Normalización relativa al video: p95 de sus propios diffs (no /40 fijo).
    # Suelo anti-ruido para videos casi estáticos (equivale al /40 anterior).
    ordered = sorted(raw_diffs)
    p95 = ordered[min(len(ordered) - 1, int(len(ordered) * 0.95))]
    scale = max(p95, 5.0)
    diffs = [min(1.0, d / scale) for d in raw_diffs]
    sil_sig = [0.0] * len(times)
    for i, t in enumerate(times):
        for a, b in sil:
            if a <= t <= b:
                sil_sig[i] = 1.0
                break
    return times, diffs, sil_sig, raw_diffs


def pick_boundaries(times: list[float], visual: list[float], silencio: list[float],
                    n: int, duration: float, stats: dict | None = None,
                    raw: list[float] | None = None) -> list[float]:
    """N fronteras a picos reales (segundo nativo), nunca en rejilla.
    Dos fases: (1) score base + picos locales; (2) voraz por score donde el
    espaciamiento real vs el corte aceptado más cercano re-entra al puntaje suave.
    Las guardas crisp solo descartan, nunca mueven.
    """
    if n <= 1:
        return [0.0]
    mingap = min_gap()
    target = duration / n
    raw = raw if raw is not None else [0.0] * len(times)
    base: list[tuple[float, float, float, float, float]] = []  # t, visual, silencio, score, raw
    for i, t in enumerate(times):
        if t < 1.0:
            continue
        base.append((t, visual[i], silencio[i], fuzzy_score(visual[i], silencio[i], 1.0),
                     raw[i] if i < len(raw) else 0.0))
    base.sort(key=lambda e: e[0])
    peaks: list[tuple[float, float, float, float, float]] = []
    for k, (t, v, s, sc, r) in enumerate(base):
        prev_sc = base[k - 1][3] if k > 0 else -1.0
        next_sc = base[k + 1][3] if k + 1 < len(base) else -1.0
        if sc >= prev_sc and sc >= next_sc and sc > 0.05:
            peaks.append((round(t), v, s, sc, r))  # segundo nativo (precisión YouTube)
    # Desempate: a igual score (tolerancia 1e-9) gana mayor cambio crudo,
    # luego el más temprano. Nunca orden de llegada puro.
    def _order_key(p: tuple) -> tuple:
        return (-round(p[3], 9), -p[4], p[0])
    accepted: list[float] = [0.0]
    ascored: dict[float, float] = {}
    for t, v, s, _, _ in sorted(peaks, key=_order_key):
        if len(accepted) >= n:
            break
        espac = min(abs(t - a) for a in accepted) / target
        sc = fuzzy_score(v, s, espac)
        if sc >= 0.20 and all(abs(t - a) >= mingap for a in accepted):
            accepted.append(float(t))
            ascored[float(t)] = sc
    accepted.sort()
    greedy_n = len(accepted)
    # cobertura: cada hueco >= 2.5*target recibe su mejor pico REAL (swap:
    # entra el pico, sale el aceptado más débil que no reabra huecos).
    # Nunca puntos calculados; las guardas solo descartan.
    def holes(bnds: list[float]) -> list[tuple[float, float]]:
        hs = [(bnds[i], bnds[i + 1]) for i in range(len(bnds) - 1)]
        hs.append((bnds[-1], duration))
        return hs

    def hole_size_ok(bnds: list[float]) -> bool:
        return all((b - a) < 2.5 * target for a, b in holes(bnds))

    for _ in range(n + 1):
        big = sorted(((b - a, a, b) for a, b in holes(accepted) if (b - a) >= 2.5 * target),
                     reverse=True)
        if not big:
            break
        _, ha, hb = big[0]
        interior = [(t, v, s, sc, r) for (t, v, s, sc, r) in peaks
                    if ha + mingap <= t <= hb - mingap and t not in accepted and sc > 0.05]
        if not interior:
            break
        t_new = max(interior, key=lambda p: (round(p[3], 9), p[4]))[0]
        accepted.append(float(t_new))
        ascored[float(t_new)] = 0.06  # pico de cobertura: vale por tapar hueco
        accepted.sort()
        while len(accepted) > n:
            cands = sorted(((ascored.get(t, 0.0), t) for t in accepted if t != 0.0))
            dropped = False
            for _, t_out in cands:
                rest = [t for t in accepted if t != t_out]
                if hole_size_ok(rest):
                    accepted = rest
                    ascored.pop(t_out, None)
                    dropped = True
                    break
            if not dropped:
                break
    # guarda final: respeta gap mínimo (descarta, nunca mueve)
    final = [accepted[0]]
    for t in accepted[1:]:
        if t - final[-1] >= mingap:
            final.append(t)
    final = sorted(final)[:n]
    if stats is not None:
        stats["greedy"] = greedy_n
        stats["final"] = len(final)
        stats["coverage_kept"] = sum(1 for t in final if ascored.get(t) == 0.06)
    return final


def fmt_ts(sec: float) -> str:
    sec = int(round(sec))
    m, s = divmod(sec, 60)
    h, m = divmod(m, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m:02d}:{s:02d}"


def parse_txt(path: Path) -> list[tuple[float, str]]:
    out: list[tuple[float, str]] = []
    for line in path.read_text().splitlines():
        m = re.match(r"\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+?)\s*$", line)
        if not m:
            continue
        h, mi, se, title = m.group(1), m.group(2), m.group(3), m.group(4)
        t = (int(h) * 3600 if h else 0) + int(mi) * 60 + int(se)
        out.append((float(t), title.strip()))
    if out and out[0][0] != 0:
        out.insert(0, (0.0, out[0][1]))
    return out


# --- titulado VLM (un lote, solo N frames) ---

def grab_frame(path: Path, sec: float) -> bytes:
    cmd = ["ffmpeg", "-hide_banner", "-v", "error", "-ss", str(sec), "-i", str(path),
           "-frames:v", "1", "-vf", "scale=640:-2", "-f", "image2pipe", "-vcodec", "mjpeg", "pipe:1"]
    out = subprocess.run(cmd, capture_output=True, timeout=60)
    return out.stdout if out.returncode == 0 else b""


def _chat(url: str, model: str, content: list[dict], max_tokens: int,
          timeout: int = 120) -> str:
    """Una llamada chat/completions OpenAI-compatible. Lanza excepción si falla."""
    import time as _t  # noqa: local para no tocar imports globales
    _ = _t  # evita unused en editores estrictos
    body = json.dumps({"model": model, "max_tokens": max_tokens,
                       "messages": [{"role": "user", "content": content}]}).encode()
    req = urllib.request.Request(f"{url}/chat/completions", data=body,
                                 headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = json.loads(r.read().decode())
    return data["choices"][0]["message"]["content"]


def _parse_numbered(text: str, n: int) -> list[str]:
    """Parsea 'i: ...' estrictas; fallback a líneas tal cual; rellena con MARKER."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    numbered: dict[int, str] = {}
    for ln in lines:
        m = re.match(r"^\s*(\d+)\s*[:\-–.)]\s*(.+?)\s*$", ln)
        if m:
            numbered[int(m.group(1))] = m.group(2).strip(" -*•")
    if numbered:
        titles = [numbered.get(i + 1, MARKER) or MARKER for i in range(n)]
    else:
        bare = [ln.strip().strip("-•*0123456789. ") for ln in lines]
        titles = (bare + [MARKER] * n)[:n]
    return [t if t else MARKER for t in titles]


def vlm_titles(frames: list[tuple[float, bytes]], about: str = "",
               trace: dict | None = None, lang: str | None = None) -> list[str]:
    """Titula en dos pasadas: VLM describe frames, modelo de texto titula.

    Si trace (dict) se provee, anota prompts/respuestas/tiempos de cada fase.
    lang: perfil de idioma (None = resuelve CHAPTERS_LANG aquí).
    """
    import time as _time
    url = os.environ.get("CHAPTERS_VLM_URL", "http://localhost:1234/v1").rstrip("/")
    model = os.environ.get("CHAPTERS_VLM_MODEL", "qwen3-vl-2b-instruct")
    url_host = _safe_host(url)
    if lang is None:
        lang, prof = lang_profile()
    else:
        prof = get_profile(lang)
    ctx = f"Contexto general del video: {about.strip()}. " if about and about.strip() else ""
    info: dict = {"model": model, "url_host": url_host, "lang": lang,
                  "backend_reachable": False,
                  "phases": {}, "parsed": 0, "markers": 0, "dups_marked": 0}
    t0 = _time.perf_counter()
    try:
        probe = urllib.request.urlopen(f"{url}/models", timeout=5)
        probe.read(64)
        info["backend_reachable"] = True
    except Exception:
        if trace is not None:
            info["elapsed_s"] = round(_time.perf_counter() - t0, 2)
            info["markers"] = len(frames)
            trace["vlm"] = info
        return [MARKER] * len(frames)

    # Fase 1 (visión): describir, no titular. En lotes chicos: el modelo
    # obedece el idioma con ≤4 imágenes por llamada; en lote grande defaultea a inglés.
    CHUNK = 4
    descriptions: list[str] = []
    raw_descs: list[str] = []
    prompts1: list[str] = []
    d1 = 0.0
    ok_desc = True
    for ci in range(0, len(frames), CHUNK):
        part = frames[ci:ci + CHUNK]
        p1 = (f"{ctx}Describe brevemente qué se ve en cada imagen, máximo {prof['max_words_desc']} palabras, "
              f"{prof['in_lang']}. Responde exactamente {len(part)} líneas "
              f"con formato '1: <descripción>' ... '{len(part)}: <descripción>', "
              f"sin texto extra antes ni después.")
        prompts1.append(p1)
        content: list[dict] = [{"type": "text", "text": p1}]
        for _, jpg in part:
            content.append({"type": "image_url",
                            "image_url": {"url": "data:image/jpeg;base64," + base64.b64encode(jpg).decode()}})
        try:
            t1 = _time.perf_counter()
            raw_desc = _chat(url, model, content, 40 * len(part))
            d1 += round(_time.perf_counter() - t1, 2)
            raw_descs.append(raw_desc)
            titles = _parse_numbered(raw_desc, len(part))
            descriptions.extend(t if t else MARKER for t in titles)
        except Exception as e:
            print(f"aviso: VLM falló describiendo lote {ci // CHUNK + 1} ({e}); dejo marcadores.",
                  file=sys.stderr)
            descriptions.extend([MARKER] * len(part))
            raw_descs.append("")
            ok_desc = False
    if not ok_desc and all(t == MARKER for t in descriptions):
        info["elapsed_s"] = round(_time.perf_counter() - t0, 2)
        info["markers"] = len(frames)
        if trace is not None:
            trace["vlm"] = info
        return [MARKER] * len(frames)
    info["phases"]["describe"] = {"prompt": prompts1, "raw_response": raw_descs, "elapsed_s": d1,
                                  "frames": len(frames), "batches": len(prompts1)}

    # Fase 2 (texto): descripciones + contexto -> títulos narrativos sin repetidos.
    listed = "\n".join(f"{i + 1}: {d}" for i, d in enumerate(descriptions))
    p2 = (f"{ctx}Titula en español, primera persona del presente. Cada título empieza "
          f"con un verbo en primera persona: Revise→'Reviso', Cruza→'Cruzo', Lleva→'Llevo'. "
          f"Si viene en otro idioma o persona, CONVIÉRTELO. Máximo {prof['max_words_title']} palabras, "
          f"sin imperativos, sin infinitivos, sin ganchos, sin paréntesis. Distintos entre sí.\n{listed}\n"
          f"Responde exactamente {len(frames)} líneas "
          f"con formato '1: <título>' ... '{len(frames)}: <título>', sin texto extra.")
    try:
        t2 = _time.perf_counter()
        raw_titles = _chat(url, model, [{"type": "text", "text": p2}], 60 * len(frames))
        d2 = round(_time.perf_counter() - t2, 2)
    except Exception as e:
        print(f"aviso: VLM falló titulando ({e}); uso descripciones.", file=sys.stderr)
        titles = descriptions
        info["phases"]["title"] = {"prompt": p2, "raw_response": "", "elapsed_s": 0.0,
                                   "fallback": "descriptions"}
    else:
        titles = _parse_numbered(raw_titles, len(frames))
        info["phases"]["title"] = {"prompt": p2, "raw_response": raw_titles,
                                   "elapsed_s": d2}
    # Dedup programático: duplicado exacto (insensible a caso) -> marcador.
    seen: dict[str, int] = {}
    for i, title in enumerate(titles):
        key = title.strip().lower()
        if key in seen and MARKER not in title:
            titles[i] = MARKER
            info["dups_marked"] = info.get("dups_marked", 0) + 1
        else:
            seen.setdefault(key, i)
    if trace is not None:
        info["elapsed_s"] = round(_time.perf_counter() - t0, 2)
        info["parsed"] = sum(1 for t in titles if MARKER not in t)
        info["markers"] = sum(1 for t in titles if MARKER in t)
        trace["vlm"] = info
    return titles


def _as_text(raw) -> str:
    """raw_response puede ser str (lote único viejo) o lista por lotes."""
    if isinstance(raw, list):
        parts = []
        for i, r in enumerate(raw):
            if r:
                parts.append(f"--- lote {i + 1} ---\n{r}" if len(raw) > 1 else r)
        return "\n".join(parts)
    return raw or ""


def _format_vlm_response(vlm: dict) -> str:
    """Ambas fases crudas para auditoría, separadas por encabezado."""
    parts = []
    phases = vlm.get("phases", {})
    desc = phases.get("describe", {})
    titl = phases.get("title", {})
    if desc.get("raw_response"):
        parts.append("=== describe (visión) ===\n" + _as_text(desc["raw_response"]))
    if titl.get("raw_response"):
        parts.append("=== title (texto) ===\n" + titl["raw_response"])
    if titl.get("fallback"):
        parts.append(f"(fallback titulado: {titl['fallback']})")
    return "\n\n".join(parts)


def _safe_host(url: str) -> str:
    """Host del endpoint sin credenciales, query ni path (nunca secretos)."""
    from urllib.parse import urlsplit
    try:
        p = urlsplit(url)
        host = p.hostname or url
        if p.port:
            host += f":{p.port}"
        return host
    except Exception:
        return "desconocido"


def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Capítulos livianos para un video (una pasada).")
    p.add_argument("video", help="mp4 a chapterizar (exports o el que sea)")
    p.add_argument("--format", default="txt", choices=["txt", "json"],
                   help="txt = líneas MM:SS título (pegar a YouTube); json = detalle")
    p.add_argument("--from-txt", default="", help="importa capítulos existentes en vez de detectar")
    p.add_argument("--retitle", action="store_true",
                   help="con --from-txt: re-titula con el prompt actual (requiere backend VLM)")
    p.add_argument("--about", default="",
                   help="de qué trata el video en general (pista extra para titular)")
    p.add_argument("--dump-scores", default="",
                   help="guarda serie temporal de scores a JSON (auditar fronteras)")
    p.add_argument("--trace", default="",
                   help="directorio de traza por corrida (run/scores/frames/vlm-request/response/chapters)")
    p.add_argument("--no-titles", action="store_true",
                   help="no llama al VLM; títulos con marcador")
    return p.parse_args(argv)


def _trace_write(trace_dir: Path, name: str, content) -> None:
    """Escribe un artefacto de traza (str → tal cual, resto → JSON)."""
    trace_dir.mkdir(parents=True, exist_ok=True)
    p = trace_dir / name
    if isinstance(content, str):
        p.write_text(content)
    else:
        p.write_text(json.dumps(content, ensure_ascii=False, indent=2))


def main(argv=None) -> int:
    import time as _t
    args = parse_args(argv)
    src = Path(args.video)
    if not src.exists():
        return die(f"no existe: {src}")

    trace: dict | None = {} if args.trace else None
    timings: dict[str, float] = {}
    stills: list[tuple[float, bytes]] = []
    if args.about:
        about = args.about
    else:
        # Auto-inferido + ancla del juego (nunca en prompts, solo en contexto).
        from meta import with_game_context
        about = with_game_context(infer_about(src))
    about_source = "flag" if args.about else ("auto" if about else "none")
    lang, _ = lang_profile()  # resuelve y avisa una vez (vale sin VLM también)
    pick_stats: dict = {}
    scores_dump: dict | None = None

    def mark(step: str, t0: float) -> None:
        timings[step] = round(_t.perf_counter() - t0, 2)

    if args.from_txt:
        t0 = _t.perf_counter()
        bounds = parse_txt(Path(args.from_txt))
        mark("import", t0)
        if not bounds:
            return die(f"sin capítulos legibles en {args.from_txt}")
        if args.retitle:
            t0 = _t.perf_counter()
            stills = [(t, grab_frame(src, t)) for t, _ in bounds]
            stills = [(t, j) for t, j in stills if j]
            mark("stills", t0)
            t0 = _t.perf_counter()
            titles = vlm_titles(stills, about, trace, lang) if stills else [MARKER] * len(bounds)
            mark("vlm", t0)
            tmap = {t: ti for (t, _), ti in zip(stills, titles)}
            bounds = [(t, tmap.get(t, MARKER)) for t, _ in bounds]
        chapters = [{"t": t, "label": fmt_ts(t), "title": title} for t, title in bounds]
        duration = bounds[-1][0] + 10.0
        n = len(bounds)
    else:
        t0 = _t.perf_counter()
        duration = probe_duration(src)
        mark("probe", t0)
        n, _f = autobalance(duration)
        if n == 0:
            print(json.dumps({"ok": False,
                              "reason": f"muy corto para capítulos (menos de 3x{min_gap():g}s)",
                              "chapters": []}, ensure_ascii=False))
            return 0
        t0 = _t.perf_counter()
        times, visual, silencio, raw_diffs = analyze(src, duration)
        mark("analyze", t0)
        scores_dump = {"duration": round(duration, 2),
                       "times": [round(t, 2) for t in times],
                       "scores": [round(fuzzy_score(visual[i], silencio[i], 1.0), 3)
                                  for i in range(len(times))]}
        if args.dump_scores:
            Path(args.dump_scores).write_text(json.dumps(scores_dump, ensure_ascii=False))
            print(json.dumps({"ok": True, "scores": args.dump_scores}, ensure_ascii=False))
            return 0
        t0 = _t.perf_counter()
        bounds_t = pick_boundaries(times, visual, silencio, n, duration, pick_stats)
        mark("pick", t0)
        if not args.no_titles:
            t0 = _t.perf_counter()
            stills = [(t, grab_frame(src, t)) for t in bounds_t]
            stills = [(t, j) for t, j in stills if j]
            mark("stills", t0)
            t0 = _t.perf_counter()
            titles = vlm_titles(stills, about, trace, lang) if stills else [MARKER] * len(bounds_t)
            mark("vlm", t0)
            # alinea títulos con fronteras (si algún still falló, marcador)
            tmap = {t: ti for (t, _), ti in zip(stills, titles)}
            chapters = [{"t": t, "label": fmt_ts(t), "title": tmap.get(t, MARKER)} for t in bounds_t]
        else:
            chapters = [{"t": t, "label": fmt_ts(t), "title": MARKER} for t in bounds_t]

    if trace is not None:
        tdir = Path(args.trace)
        if scores_dump is not None:
            _trace_write(tdir, "scores.json", scores_dump)
        frames_meta = []
        fdir = tdir / "frames"
        for i, (t, jpg) in enumerate(stills):
            fname = f"f{i:02d}-{fmt_ts(t).replace(':', '-')}.jpg"
            (fdir).mkdir(parents=True, exist_ok=True)
            (fdir / fname).write_bytes(jpg)
            frames_meta.append({"index": i, "t": t, "label": fmt_ts(t), "file": f"frames/{fname}"})
        vlm = trace.get("vlm", {})
        _trace_write(tdir, "vlm-request.json",
                     {"model": vlm.get("model", os.environ.get("CHAPTERS_VLM_MODEL",
                                                              "qwen3-vl-2b-instruct")),
                      "url_host": vlm.get("url_host", ""),
                      "lang": vlm.get("lang", "es"),
                      "about": about or None,
                      "phases": {
                          "describe": {
                              "prompt": vlm.get("phases", {}).get("describe", {}).get("prompt", ""),
                              "frames": frames_meta,
                          },
                          "title": {
                              "prompt": vlm.get("phases", {}).get("title", {}).get("prompt", ""),
                          },
                      },
                      "frames": frames_meta})
        _trace_write(tdir, "vlm-response.txt",
                     _format_vlm_response(vlm) or "(sin llamada VLM: marcador/txt importado)")
        txt = "\n".join(f"{c['label']} {c['title']}" for c in chapters) + "\n"
        _trace_write(tdir, "chapters.txt", txt)
        _trace_write(tdir, "chapters.json", {"duration": round(duration, 1), "chapters": chapters})
        _trace_write(tdir, "run.json", {
            "video": str(src), "duration": round(duration, 1), "n": n,
            "min_gap": min_gap(),
            "lang": lang,
            "from_txt": args.from_txt or None,
            "about": about or None, "about_source": about_source,
            "model": os.environ.get("CHAPTERS_VLM_MODEL", "qwen3-vl-2b-instruct"),
            "timings_s": timings,
            "counts": {"boundaries": len(chapters),
                       "markers": sum(1 for c in chapters if MARKER in c["title"]),
                       "greedy": pick_stats.get("greedy"),
                       "coverage_kept": pick_stats.get("coverage_kept")},
        })

    if args.format == "json":
        print(json.dumps({"ok": True, "duration": round(duration, 1), "chapters": chapters},
                         ensure_ascii=False, indent=2))
    else:
        for c in chapters:
            print(f"{c['label']} {c['title']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
