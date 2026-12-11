#!/usr/bin/env python3
"""Pipeline raw/ -> exports/ del canal (ffmpeg + better-ffmpeg-progress).

Normaliza a YouTube-ready preservando resolucion/fps del fuente y recorta
tramos muertos con logica OR (silencio O imagen congelada).

Detección en un solo pase ffmpeg (`-vf freezedetect` + `-af silencedetect`,
`-f null -`) con progreso `progreso: analizando N% MM:SS/TT:TT ETA Ns`
vía `better-ffmpeg-progress` (quiet + callbacks). Requiere:
  pip install better-ffmpeg-progress==7.1.0

Uso:
  process.py RAW --serie gameplay --titulo caida-del-puente [--fecha YYYY-MM-DD]
                 [--crf 18] [--height 1080] [--silence-db -35] [--silence-d 2]
                 [--still-noise 0.003] [--still-d 2] [--min-cut 2]
                 [--padding 0.3] [--dry-run] [--force]
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path

CHANNEL_DIR = Path(__file__).resolve().parent.parent
DEFAULT_RAW_DIR = CHANNEL_DIR / "videos" / "raw"
DEFAULT_EXPORTS_DIR = CHANNEL_DIR / "videos" / "exports"
SERIES = ("recopilacion", "gameplay", "tutorial")

PROGRESS_LIB_PIN = "better-ffmpeg-progress==7.1.0"
PROGRESS_LIB_HASH = "sha256:71077aab66fef266f32647ca643a5186de764cb7fdd2f9ceab6fc2f7048075a7"
PIP_INSTALL_HINT = f"pip install {PROGRESS_LIB_PIN}"

try:
    from better_ffmpeg_progress import FfmpegProcess, FfmpegProcessError
    _PROGRESS_LIB_OK = True
except Exception:  # ImportError u otro fallo de import
    FfmpegProcess = None  # type: ignore
    FfmpegProcessError = Exception  # type: ignore
    _PROGRESS_LIB_OK = False


def _require_progress_lib():
    if not _PROGRESS_LIB_OK:
        die(f"falta {PROGRESS_LIB_PIN}. Instala con: {PIP_INSTALL_HINT}  # hash {PROGRESS_LIB_HASH}")


def die(msg, code=1):
    print(f"channel: {msg}", file=sys.stderr)
    raise SystemExit(code)


def which_or_die(name, hint):
    if shutil.which(name) is None:
        die(f"falta {name}. {hint}")
    return name


def slugify(s):
    s = (s or "").strip().lower().replace(" ", "-").replace("_", "-")
    s = re.sub(r"[^a-z0-9-]+", "-", s)
    s = re.sub(r"-{2,}", "-", s).strip("-")
    return s


def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Procesa raw/ -> exports/ (preserva fuente, corta muertos OR, normaliza YouTube).")
    p.add_argument("raw", help="mp4 en videos/raw/ (ruta o solo nombre)")
    p.add_argument("--serie", required=True, choices=SERIES, help="serie segun naming.md")
    p.add_argument("--titulo", required=True, help="titulo corto, ej. caida-del-puente")
    p.add_argument("--fecha", default=None, help="YYYY-MM-DD (default: mtime del raw)")
    p.add_argument("--crf", type=int, default=18, help="CRF x264 16-23 (default 18)")
    p.add_argument("--height", type=int, default=None, help="altura salida, ej. 1080 (default: preserva fuente)")
    p.add_argument("--silence-db", type=float, default=-35.0, help="umbral silencio en dB (default -35)")
    p.add_argument("--silence-d", type=float, default=2.0, help="duracion minima silencio en s (default 2)")
    p.add_argument("--still-noise", type=float, default=0.003, help="tolerancia freezedetect 0-1 (default 0.003)")
    p.add_argument("--still-d", type=float, default=2.0, help="duracion minima congelado en s (default 2)")
    p.add_argument("--min-cut", type=float, default=2.0, help="corte minimo en s (default 2)")
    p.add_argument("--padding", type=float, default=0.3, help="padding conservado en bordes de corte en s (default 0.3)")
    p.add_argument("--preset", default="medium", help="preset x264 (default medium)")
    p.add_argument("--dry-run", action="store_true", help="vista previa: reporta cortes sin escribir nada en exports/")
    p.add_argument("--force", action="store_true", help="sobrescribe el MP4 destino si ya existe")
    return p.parse_args(argv)


def resolve_raw(arg):
    cands = [Path(arg), DEFAULT_RAW_DIR / arg, DEFAULT_RAW_DIR / (Path(arg).name)]
    for c in cands:
        if c.is_file():
            return c.resolve()
    die(f"no existe el raw: {arg}. Pon el mp4 en videos/raw/ y revisa el nombre. ¿Montado /mnt/Persist?")


def probe(path):
    which_or_die("ffprobe", "Instala ffmpeg (ffprobe incluido).")
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", str(path)],
            capture_output=True, text=True, timeout=60)
    except FileNotFoundError:
        die("falta ffprobe. Instala ffmpeg.")
    if out.returncode != 0:
        die(f"ffprobe fallo sobre {path}: {out.stderr.strip()[:300]}")
    try:
        info = json.loads(out.stdout or "{}")
    except json.JSONDecodeError:
        die("ffprobe devolvio JSON invalido.")
    streams = info.get("streams", [])
    v = next((s for s in streams if s.get("codec_type") == "video"), {})
    a = next((s for s in streams if s.get("codec_type") == "audio"), {})
    fmt = info.get("format", {})

    def fps_eval(s):
        try:
            n, d = s.split("/")
            n, d = float(n), float(d)
            return n / d if d else 0.0
        except Exception:
            try:
                return float(s)
            except Exception:
                return 0.0

    r_fps = fps_eval(str(v.get("r_frame_rate", "0")))
    avg_fps = fps_eval(str(v.get("avg_frame_rate", "0")))
    vfr = bool(r_fps and avg_fps and abs(r_fps - avg_fps) > 0.5)
    return {
        "width": int(v.get("width", 0) or 0),
        "height": int(v.get("height", 0) or 0),
        "fps": round(avg_fps or r_fps, 3),
        "r_fps": round(r_fps, 3),
        "vfr": vfr,
        "duration": float(fmt.get("duration", 0) or 0),
        "has_audio": bool(a),
    }


def _fmt_mmss(secs):
    try:
        s = max(0, float(secs or 0))
    except Exception:
        s = 0.0
    m = int(s // 60)
    sec = int(s % 60)
    return f"{m:02d}:{sec:02d}"


def _pair_starts_ends(starts, ends):
    intervals = []
    end_idx = 0
    for s in starts:
        while end_idx < len(ends) and ends[end_idx][0] - ends[end_idx][1] > s + 1e-6:
            end_idx += 1
        if end_idx < len(ends):
            e, _dur = ends[end_idx]
            intervals.append((s, e))
            end_idx += 1
    return intervals


def detect_dead_air(path, noise_db, silence_d, freeze_noise, freeze_d, duration=0, log_path=None):
    """Un solo pase: freezedetect + silencedetect juntos, progreso vía lib.

    Emite `progreso: analizando N% MM:SS/TT:TT ETA Ns` y parsea intervalos
    del log que la lib escribe en `log_path` explícita.
    """
    _require_progress_lib()
    which_or_die("ffmpeg", "Instala ffmpeg.")
    which_or_die("ffprobe", "Instala ffmpeg (ffprobe incluido).")
    total = float(duration or 0)
    if log_path is None:
        tmp = tempfile.NamedTemporaryFile(prefix="process-detect-", suffix=".ffmpeg.log", delete=False)
        tmp.close()
        log_file = Path(tmp.name)
        _tmp_log = True
    else:
        log_file = Path(log_path)
        log_file.parent.mkdir(parents=True, exist_ok=True)
        _tmp_log = False

    start_t = time.monotonic()
    last_pct = [-1]
    tot_str = _fmt_mmss(total)
    print(f"progreso: analizando 0% 00:00/{tot_str} ETA 0s", file=sys.stderr, flush=True)

    def _on_progress(prog):
        secs = float(getattr(prog, "secs", 0) or 0)
        dur = float(getattr(prog, "duration_secs", 0) or 0) or total
        if not dur or dur <= 0:
            return
        try:
            pct_f = float(prog.percentage) if getattr(prog, "percentage", None) is not None else (secs / dur * 100.0)
        except Exception:
            pct_f = (secs / dur * 100.0) if dur else 0.0
        pct = max(0, min(99, int(pct_f)))
        speed = getattr(prog, "speed", None)
        try:
            speed_f = float(speed) if speed is not None else None
        except Exception:
            speed_f = None
        if speed_f and speed_f > 0:
            eta = int(max(0, (dur - secs) / speed_f))
        else:
            elapsed = time.monotonic() - start_t
            if secs > 1.0:
                eta = int(max(0, (dur - secs) * elapsed / max(secs, 1e-6)))
            else:
                eta = int(max(0, dur - secs))
        if pct != last_pct[0]:
            last_pct[0] = pct
            print(f"progreso: analizando {pct}% {_fmt_mmss(secs)}/{_fmt_mmss(dur)} ETA {eta}s",
                  file=sys.stderr, flush=True)

    cmd = ["ffmpeg", "-y", "-i", str(path),
           "-vf", f"freezedetect=noise={freeze_noise}:d={freeze_d}",
           "-af", f"silencedetect=noise={noise_db}dB:d={silence_d}",
           "-sn", "-dn", "-f", "null", "-"]
    try:
        proc = FfmpegProcess(
            cmd,
            ffmpeg_log_file=str(log_file),
            quiet=True,
            on_progress=_on_progress,
            duration_override=total if total > 0 else None,
        )
        proc.run()
    except Exception as e:
        rc = getattr(e, "returncode", 1)
        tail = ""
        try:
            if log_file.is_file():
                tail = log_file.read_text(encoding="utf-8", errors="replace")[-2000:]
        except Exception:
            tail = ""
        die(f"ffmpeg fallo en deteccion (codigo {rc}). Cola:\n{tail[-2000:]}")
    print(f"progreso: analizando 100% {tot_str}/{tot_str} ETA 0s", file=sys.stderr, flush=True)
    try:
        err = log_file.read_text(encoding="utf-8", errors="replace")
    except Exception as e:
        die(f"no pude leer el log de deteccion {log_file}: {e}")
    finally:
        if _tmp_log:
            try:
                log_file.unlink(missing_ok=True)
            except Exception:
                pass
    sil_starts = [float(m.group(1)) for m in re.finditer(r"silence_start:\s*([0-9.]+)", err)]
    sil_ends = []
    for m in re.finditer(r"silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)", err):
        sil_ends.append((float(m.group(1)), float(m.group(2))))
    frz_starts = [float(m.group(1)) for m in re.finditer(r"freeze_start:\s*([0-9.]+)", err)]
    frz_ends = []
    for m in re.finditer(r"freeze_end:\s*([0-9.]+)\s*\|\s*freeze_duration:\s*([0-9.]+)", err):
        frz_ends.append((float(m.group(1)), float(m.group(2))))
    sil = _pair_starts_ends(sil_starts, sil_ends)
    frz = _pair_starts_ends(frz_starts, frz_ends)
    if len(frz_starts) > len(frz_ends):
        for s in frz_starts[len(frz_ends):]:
            frz.append((s, s + freeze_d))
    return sil, frz


def merge_intervals(intervals):
    ivs = sorted((float(a), float(b)) for a, b in intervals if float(b) > float(a))
    out = []
    for a, b in ivs:
        if out and a <= out[-1][1] + 1e-6:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return [(a, b) for a, b in out]


def union_or(sil, frz, min_cut):
    all_iv = [(a, b) for a, b in sil + frz if (b - a) >= min_cut - 1e-9]
    return merge_intervals(all_iv)


def pad_and_join(cuts, duration, padding, gap_merge=0.5):
    padded = []
    for a, b in cuts:
        padded.append((max(0.0, a - padding), min(duration, b + padding)))
    padded = merge_intervals(padded)
    # une cortes cuyo hueco intermedio es < gap_merge (muy corto para conservar)
    joined = []
    for a, b in padded:
        if joined and a - joined[-1][1] < gap_merge - 1e-9:
            joined[-1][1] = b
        else:
            joined.append([a, b])
    return [(a, b) for a, b in joined]


def complement(cuts, duration):
    keeps = []
    cur = 0.0
    for a, b in sorted(cuts):
        if a > cur + 1e-6:
            keeps.append((cur, a))
        cur = max(cur, b)
    if cur < duration - 1e-6:
        keeps.append((cur, duration))
    return [(round(a, 3), round(b, 3)) for a, b in keeps if b - a > 0.05]


def build_filter(keeps, full_duration, meta, args):
    n = len(keeps)
    single = n == 1 and abs(keeps[0][0]) < 1e-6 and abs(keeps[0][1] - full_duration) < 0.05
    vf_scale = f"scale=-2:{args.height}" if args.height else "scale=iw:ih"
    fps_f = ""
    if meta["vfr"]:
        fps_f = f",fps={int(round(meta['fps'] or 60))}"
    vf_core = f"{vf_scale}{fps_f},format=yuv420p"
    af_core = "aformat=sample_fmts=fltp:channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,aformat=sample_rates=48000"
    if single:
        return f"[0:v]{vf_core}[vout]", f"[0:a]{af_core}[aout]", False
    vparts, aparts = [], []
    for i, (a, b) in enumerate(keeps):
        vparts.append(f"[0:v]trim=start={a:.3f}:end={b:.3f},setpts=PTS-STARTPTS[v{i}]")
        aparts.append(f"[0:a]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS,aresample=48000[a{i}]")
    vcat = "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[vcat]"
    acat = "".join(f"[a{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[acat]"
    filt = ";".join(vparts + aparts + [vcat, acat, f"[vcat]{vf_core}[vout]", f"[acat]{af_core}[aout]"])
    return filt, "", True


def run_ffmpeg_with_progress(cmd, total_dur, phase="", keep_all=False):
    p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, bufsize=1)
    pct = 0
    time_re = re.compile(r"out_time_ms=(\d+)")
    last = -1
    chunks = []
    assert p.stderr is not None
    if phase:
        print(f"progreso: {phase} 0%", file=sys.stderr, flush=True)
    for line in p.stderr:
        chunks.append(line)
        m = time_re.search(line)
        if m and total_dur > 0:
            ms = int(m.group(1))
            pct = min(99, int(ms / 1000.0 / total_dur * 100))
            if pct != last:
                label = f"progreso: {phase} {pct}%" if phase else f"progreso: {pct}%"
                print(label, file=sys.stderr, flush=True)
                last = pct
    rc = p.wait()
    if last != 100 and rc == 0:
        label = f"progreso: {phase} 100%" if phase else "progreso: 100%"
        print(label, file=sys.stderr, flush=True)
    err = "".join(chunks)
    return rc, (err if keep_all else err[-4000:])


def main(argv=None):
    args = parse_args(argv)
    if not (16 <= args.crf <= 23):
        die(f"--crf fuera de rango 16-23: {args.crf}")
    titulo = slugify(args.titulo)
    if not titulo:
        die("--titulo vacio tras normalizar (usa minusculas-guiones).")
    raw = resolve_raw(args.raw)
    if raw.suffix.lower() != ".mp4":
        die(f"solo .mp4 (raw actual: {raw.name}). Convierte o renombra antes.")

    meta = probe(raw)
    if not meta["width"] or not meta["duration"]:
        die(f"ffprobe no pudo leer {raw}. ¿Archivo corrupto o disco sin montar?")
    fecha = args.fecha or datetime.fromtimestamp(raw.stat().st_mtime).strftime("%Y-%m-%d")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", fecha):
        die(f"--fecha invalida: {fecha} (usa YYYY-MM-DD).")

    out_name = f"{fecha}_{args.serie}_{titulo}.mp4"
    out_path = (DEFAULT_EXPORTS_DIR / out_name).resolve()
    if out_path.exists() and not args.force and not args.dry_run:
        die(f"ya existe {out_path}. Re-corre con --force para sobrescribirlo.")
    if not args.dry_run:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        det_log = out_path.parent / f"{out_path.stem}.ffmpeg.log"
    else:
        det_log = None

    sil, frz = detect_dead_air(raw, args.silence_db, args.silence_d,
                               args.still_noise, args.still_d,
                               meta["duration"], log_path=det_log)
    cuts = pad_and_join(union_or(sil, frz, args.min_cut), meta["duration"], args.padding)
    keeps = complement(cuts, meta["duration"])
    cut_dur = sum(b - a for a, b in cuts)
    keep_dur = sum(b - a for a, b in keeps)
    ratio = (cut_dur / meta["duration"] * 100) if meta["duration"] else 0.0

    edl = {
        "raw": str(raw),
        "output": out_name,
        "duration_in": round(meta["duration"], 3),
        "duration_keep": round(keep_dur, 3),
        "duration_cut": round(cut_dur, 3),
        "cut_ratio_pct": round(ratio, 1),
        "params": {"crf": args.crf, "height": args.height, "preset": args.preset,
                   "silence_db": args.silence_db, "silence_d": args.silence_d,
                   "still_noise": args.still_noise, "still_d": args.still_d,
                   "min_cut": args.min_cut, "padding": args.padding},
        "source": {"width": meta["width"], "height": meta["height"], "fps": meta["fps"], "vfr": meta["vfr"]},
        "silences": [[round(a, 3), round(b, 3)] for a, b in sil],
        "freezes": [[round(a, 3), round(b, 3)] for a, b in frz],
        "cuts": [[round(a, 3), round(b, 3)] for a, b in cuts],
        "keeps": [[round(a, 3), round(b, 3)] for a, b in keeps],
    }

    if args.dry_run:
        print(json.dumps(edl, ensure_ascii=False, indent=2))
        print(f"channel: dry-run: cortaria {len(cuts)} tramos, ahorra {cut_dur:.1f}s de {meta['duration']:.1f}s ({ratio:.1f}%). Nada escrito.",
              file=sys.stderr)
        if ratio > 40:
            print("channel: aviso: corte >40%, revisa thresholds antes de la corrida real.", file=sys.stderr)
        return 0

    # El filtro complejo ya incluye video+audio y termina en [vout]/[aout].
    filt = build_filter(keeps, meta["duration"], meta, args)[0]
    tmpdir = Path(tempfile.mkdtemp(prefix="process-", dir=str(out_path.parent)))
    tmp_out = tmpdir / (out_name + ".part.mp4")
    try:
        cmd = ["ffmpeg", "-hide_banner", "-y", "-i", str(raw),
               "-filter_complex", filt,
               "-map", "[vout]", "-map", "[aout]",
               "-c:v", "libx264", "-preset", args.preset, "-crf", str(args.crf),
               "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
               "-movflags", "+faststart", "-progress", "pipe:2", "-nostats", str(tmp_out)]
        rc, err_tail = run_ffmpeg_with_progress(cmd, keep_dur or meta["duration"])
        if rc != 0:
            die(f"ffmpeg fallo (codigo {rc}). Cola de ffmpeg:\n{err_tail[-2000:]}")
        (tmpdir / (out_name + ".edl.json")).write_text(json.dumps(edl, ensure_ascii=False, indent=2))
        if out_path.exists() and args.force:
            out_path.unlink()
        shutil.move(str(tmp_out), str(out_path))
        shutil.move(str(tmpdir / (out_name + ".edl.json")), str(out_path.with_suffix(".edl.json")))
        print(str(out_path))
        print(f"channel: listo: {out_path.name} ({keep_dur:.0f}s de {meta['duration']:.0f}s, corte {ratio:.1f}%). EDL junto al mp4.",
              file=sys.stderr)
        if ratio > 40:
            print("channel: aviso: corte >40%, valida el resultado antes de subir.", file=sys.stderr)
        return 0
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
