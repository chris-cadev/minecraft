#!/usr/bin/env python3
"""snapshot.py — capturas diarias del mapa (add-bluemap-mapa).

Lee todos los homes de SimpleTP (H2 -> CSV) y por cada home captura 2 PNG
desde BlueMap (vía Caddy, red interna): cenital (flat) + vista (perspective
con rotación/tilt derivados del yaw/pitch del home). Jugadores whitelisteados
sin homes usan su última posición de world/players/data/*.dat (NBT).
Nether/End se omiten con log. Salida: $ARCHIVO_DIR/$FECHA/*.png

Fixture: `python snapshot.py --self-test` (sin red ni MC: valida filtrado,
nombres de archivo y URLs con datos sintéticos).
"""
import csv
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

OVERWORLD_VALUES = {"world", "minecraft:overworld"}
CENITAL_DIST = 300
VISTA_DIST = 150

SAFE = re.compile(r"[^A-Za-z0-9_.-]+")


def safe(name: str) -> str:
    return SAFE.sub("_", name).strip("._") or "home"


def is_overworld(world: str) -> bool:
    return (world or "") in OVERWORLD_VALUES


def tilt_from_pitch(pitch: float) -> float:
    """MC pitch (deg, + = abajo) -> tilt BlueMap (rad, 0 = cenital)."""
    return min(max(math.radians(pitch), 0.0), 1.2)


def rot_from_yaw(yaw: float) -> float:
    return -math.radians(yaw)


def urls(base: str, x: float, y: float, z: float, yaw: float, pitch: float):
    cenital = f"{base}/mapa/#world:{x}:{y}:{z}:{CENITAL_DIST}:0:0:0:0:flat"
    vista = (
        f"{base}/mapa/#world:{x}:{y}:{z}:{VISTA_DIST}"
        f":{rot_from_yaw(yaw):.3f}:{tilt_from_pitch(pitch):.3f}:0:0:perspective"
    )
    return cenital, vista


def load_names(mc: Path) -> dict:
    """uuid -> nick (whitelist + usercache, sin duplicar)."""
    names = {}
    for f in ("whitelist.json", "usercache.json"):
        p = mc / f
        if not p.exists():
            continue
        try:
            data = json.loads(p.read_text())
        except (json.JSONDecodeError, OSError):
            continue
        items = data if isinstance(data, list) else []
        for it in items:
            if isinstance(it, dict) and it.get("uuid") and it.get("name"):
                names.setdefault(it["uuid"], it["name"])
    return names


def read_homes_csv(csv_path: Path) -> list:
    rows = []
    with csv_path.open(newline="") as f:
        for r in csv.DictReader(f):
            try:
                rows.append({
                    "uuid": r["UUID"], "home": r["NAME"], "world": r["WORLD"],
                    "x": float(r["X"]), "y": float(r["Y"]), "z": float(r["Z"]),
                    "yaw": float(r["YAW"]), "pitch": float(r["PITCH"]),
                })
            except (KeyError, ValueError, TypeError):
                continue
    return rows


def read_player_dat(dat: Path):
    """(x, y, z, yaw, pitch, dimension) o None si no es overworld/ilegible."""
    import nbtlib

    d = nbtlib.load(str(dat))
    dim = str(d.get("Dimension", "minecraft:overworld"))
    if dim not in OVERWORLD_VALUES:
        return None
    pos, rot = d.get("Pos"), d.get("Rotation")
    if pos is None or rot is None:
        return None
    return (float(pos[0]), float(pos[1]), float(pos[2]),
            float(rot[0]), float(rot[1]), dim)


def collect_targets(mc: Path, homes_csv: Path) -> tuple:
    """(targets, omitidos). target = dict(nick, home|None, x, y, z, yaw, pitch)."""
    names = load_names(mc)
    targets, omitidos = [], []
    homed_uuids = set()
    for h in read_homes_csv(homes_csv):
        if not is_overworld(h["world"]):
            omitidos.append(f"home {h['uuid']}/{h['home']} en {h['world']}")
            continue
        homed_uuids.add(h["uuid"])
        targets.append({
            "nick": names.get(h["uuid"], h["uuid"][:8]),
            "home": safe(h["home"]),
            "x": h["x"], "y": h["y"], "z": h["z"],
            "yaw": h["yaw"], "pitch": h["pitch"],
        })
    pdata = mc / "world" / "players" / "data"
    if pdata.is_dir():
        for dat in sorted(pdata.glob("*.dat")):
            uuid = dat.stem
            if uuid in homed_uuids:
                continue
            try:
                got = read_player_dat(dat)
            except Exception as e:  # noqa: BLE001 — un .dat roto no rompe el run
                omitidos.append(f"playerdata {uuid}: ilegible ({e})")
                continue
            if got is None:
                omitidos.append(f"playerdata {uuid}: fuera del overworld")
                continue
            x, y, z, yaw, pitch, _ = got
            targets.append({
                "nick": names.get(uuid, uuid[:8]), "home": None,
                "x": x, "y": y, "z": z, "yaw": yaw, "pitch": pitch,
            })
    return targets, omitidos


def capture(targets: list, base: str, outdir: Path) -> tuple:
    """Devuelve (ok, fallos). Requiere playwright instalado."""
    from playwright.sync_api import sync_playwright

    ok, fallos = 0, []
    outdir.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=[
            "--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader",
        ])
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        for t in targets:
            tag = f"{safe(t['nick'])}-{t['home']}" if t["home"] else safe(t["nick"])
            cenital, vista = urls(base, t["x"], t["y"], t["z"], t["yaw"], t["pitch"])
            for suffix, url in (("cenital", cenital), ("vista", vista)):
                dest = outdir / f"{tag}-{suffix}.png"
                try:
                    page.goto(url, wait_until="networkidle", timeout=90000)
                    page.wait_for_timeout(9000)
                    page.screenshot(path=str(dest))
                    ok += 1
                except Exception as e:  # noqa: BLE001 — una toma fallida no rompe el run
                    fallos.append(f"{dest.name}: {e}")
        browser.close()
    return ok, fallos


def self_test() -> int:
    assert is_overworld("world") and is_overworld("minecraft:overworld")
    assert not is_overworld("world_the_nether") and not is_overworld("DIM-1")
    assert abs(tilt_from_pitch(34.5) - math.radians(34.5)) < 1e-9
    assert tilt_from_pitch(-5.0) == 0.0 and tilt_from_pitch(90.0) == 1.2
    assert abs(rot_from_yaw(-151.8) - math.radians(151.8)) < 1e-9
    assert safe("mi casa!") == "mi_casa"
    c, v = urls("http://caddy", -318.5, 64.0, -348.5, -151.8, 34.5)
    assert c == "http://caddy/mapa/#world:-318.5:64.0:-348.5:300:0:0:0:0:flat", c
    assert v.startswith("http://caddy/mapa/#world:-318.5:64.0:-348.5:150:"), v
    assert v.endswith(":perspective"), v
    # Filtrado: nether se omite, overworld pasa (CSV sintético).
    with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
        f.write("UUID,NAME,WORLD,X,Y,Z,YAW,PITCH\n")
        f.write("u1,base,world,1,64,2,0,10\n")
        f.write("u2,mina,world_the_nether,3,50,4,0,0\n")
        path = Path(f.name)
    rows = read_homes_csv(path)
    assert [r for r in rows if is_overworld(r["world"])][0]["home"] == "base"
    assert len([r for r in rows if not is_overworld(r["world"])]) == 1
    path.unlink()
    print("self-test OK: filtrado, URLs, nombres")
    return 0


def main() -> int:
    if "--self-test" in sys.argv:
        return self_test()
    mc = Path(os.environ.get("MC_DIR", "/mc"))
    base = os.environ.get("CADDY_URL", "http://caddy").rstrip("/")
    from datetime import datetime, timezone
    fecha = os.environ.get("FECHA") or datetime.now(timezone.utc).date().isoformat()
    outdir = Path(os.environ.get("ARCHIVO_DIR", "/archivo")) / fecha
    dump = os.environ.get("DUMP_HOMES", str(Path(__file__).with_name("dump_homes.sh")))
    with tempfile.TemporaryDirectory() as tmp:
        csv_path = Path(tmp) / "homes.csv"
        r = subprocess.run(
            [dump, str(mc), str(csv_path)],
            capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr.strip())
        if r.returncode != 0:
            print("error: dump de homes falló", file=sys.stderr)
            return 2
        targets, omitidos = collect_targets(mc, csv_path)
    for o in omitidos:
        print(f"omitido: {o}")
    print(f"targets: {len(targets)}")
    if not targets:
        print("sin targets: nada que capturar")
        return 0
    ok, fallos = capture(targets, base, outdir)
    for fl in fallos:
        print(f"fallo: {fl}")
    print(f"capturas OK: {ok} en {outdir}")
    return 1 if ok == 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
