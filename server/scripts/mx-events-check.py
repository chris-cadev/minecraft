#!/usr/bin/env python3
"""Chequeo de deriva del stack de eventos MX (dev-only, no runtime).

Compara calendar.tsv, kits, windows.yml, permisos de CustomJoinMessages,
bonus.yml y el crontab. Sale con 1 ante cualquier desajuste.
Uso: python3 server/scripts/mx-events-check.py
"""
from __future__ import annotations

import datetime as dt
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EVENTS = ROOT / "server/plugins/mx-events/calendar.tsv"
WINDOWS = ROOT / "server/plugins/MxEventChest/windows.yml"
KITS = ROOT / "server/plugins/MxEventChest/kits"
BONUS = ROOT / "server/plugins/MxEventChest/bonus.yml"
CJM = ROOT / "server/plugins/CustomJoinMessages/messages/chat.yml"
CRON = ROOT / "server/scripts/mx-event.crontab"

errors: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def calendar_ids() -> list[str]:
    out = []
    for line in EVENTS.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        out.append(line.split("\t")[0])
    return out


def windows() -> dict[str, dict[str, dt.date]]:
    out: dict[str, dict[str, dt.date]] = {}
    cur = None
    for line in WINDOWS.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^([a-z0-9-]+):\s*$", line)
        if m:
            cur = m.group(1)
            if cur in out:
                err(f"windows.yml: kit duplicado {cur}")
            out[cur] = {}
            continue
        m = re.match(r'^\s+(start|end):\s*"?([0-9]{4}-[0-9]{2}-[0-9]{2})"?\s*$', line)
        if m and cur:
            out[cur][m.group(1)] = dt.date.fromisoformat(m.group(2))
    for kit, v in out.items():
        if "start" not in v or "end" not in v:
            err(f"windows.yml: {kit} sin start/end")
        elif v["start"] > v["end"]:
            err(f"windows.yml: ventana invertida {kit}")
    return out


def cjm_perms() -> list[str]:
    out = []
    for line in CJM.read_text(encoding="utf-8").splitlines():
        m = re.match(r"\s+Permission:\s*mxevent\.([a-z0-9-]+)\s*$", line)
        if m:
            out.append(m.group(1))
    return out


def bonus_ids() -> list[str]:
    out = []
    for line in BONUS.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^([a-z0-9-]+):\s*$", line)
        if m:
            out.append(m.group(1))
    return out


def cron() -> dict:
    out = {"open": {}, "close": {}, "repesca": {}, "reconcile": []}
    for idx, line in enumerate(CRON.read_text(encoding="utf-8").splitlines()):
        if line.startswith("#") or not line.strip():
            continue
        m = re.search(r"mx-event\.sh\s+(open|close|repesca|reconcile)(?:\s+([a-z0-9-]+))?", line)
        if not m:
            continue
        action, kit = m.group(1), m.group(2)
        if action == "reconcile":
            out["reconcile"].append(idx)
            continue
        sched = re.match(r"^(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+\*", line)
        if not sched:
            err(f"crontab: {action} sin horario válido: {line}")
            continue
        if kit is None:
            err(f"crontab: {action} sin kit: {line}")
            continue
        if kit in out[action]:
            err(f"crontab: {action} duplicado para {kit}")
        out[action][kit] = (int(sched.group(3)), int(sched.group(4)), idx)
    return out


def compare(label: str, have, want) -> None:
    sh, sw = set(have), set(want)
    if sh != sw:
        if sw - sh:
            err(f"{label}: faltan {sorted(sw - sh)}")
        if sh - sw:
            err(f"{label}: sobran {sorted(sh - sw)}")


def duplicates(label: str, seq: list[str]) -> None:
    dup = sorted({x for x in seq if seq.count(x) > 1})
    if dup:
        err(f"{label}: duplicados {dup}")


def duplicate_yaml_keys(path: Path) -> None:
    """Detector simple de claves repetidas en el mismo mapa (subset YAML de bloque)."""
    stack: list[tuple[int, set[str]]] = []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#") or line.lstrip().startswith("-"):
            continue
        m = re.match(r"^(\s*)([^:#][^:]*):", line)
        if not m:
            continue
        indent, key = len(m.group(1)), m.group(2).strip()
        while stack and stack[-1][0] > indent:
            stack.pop()
        if not stack or stack[-1][0] < indent:
            stack.append((indent, set()))
        if key in stack[-1][1]:
            err(f"{path.name}: clave YAML duplicada '{key}' (línea {n})")
        else:
            stack[-1][1].add(key)


def main() -> int:
    cal = calendar_ids()
    win = windows()
    kits = sorted(p.stem for p in KITS.glob("*.yml"))
    cjm = cjm_perms()
    bonus = bonus_ids()
    cr = cron()

    compare("calendar vs kits", cal, kits)
    compare("calendar vs windows", cal, list(win))
    compare("calendar vs CJM", cal, cjm)
    compare("calendar vs cron open", cal, list(cr["open"]))
    compare("calendar vs cron close", cal, list(cr["close"]))
    compare("bonus vs cron repesca", bonus, list(cr["repesca"]))
    if set(bonus) - set(cal):
        err(f"bonus: kits fuera del calendario {sorted(set(bonus) - set(cal))}")
    if len(cr["reconcile"]) != 1:
        err(f"crontab: se esperaba 1 línea de reconcile, hay {len(cr['reconcile'])}")

    duplicates("calendar", cal)
    duplicates("CJM", cjm)
    duplicates("bonus", bonus)
    duplicate_yaml_keys(WINDOWS)
    duplicate_yaml_keys(CJM)

    keys = sorted(win)
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            if win[a]["start"] <= win[b]["end"] and win[b]["start"] <= win[a]["end"]:
                err(f"ventanas solapadas: {a} y {b}")

    for kit, w in win.items():
        if kit in cr["open"]:
            got = cr["open"][kit][:2]
            want = (w["start"].day, w["start"].month)
            if got != want:
                err(f"crontab open {kit}: {got} != {want}")
        if kit in cr["close"]:
            nxt = w["end"] + dt.timedelta(days=1)
            got = cr["close"][kit][:2]
            want = (nxt.day, nxt.month)
            if got != want:
                err(f"crontab close {kit}: {got} != {want}")
        if kit in cr["repesca"]:
            got = cr["repesca"][kit][:2]
            want = (w["end"].day, w["end"].month)
            if got != want:
                err(f"crontab repesca {kit}: {got} != {want}")

    # Un cierre y una apertura el mismo día: el cierre debe ir antes en el archivo.
    for ck, cv in cr["close"].items():
        for ok, ov in cr["open"].items():
            if cv[:2] == ov[:2] and cv[2] > ov[2]:
                err(f"crontab: open {ok} aparece antes del close {ck} el mismo día")

    if errors:
        print("DERIVA DETECTADA:")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(cal)} eventos; kits, windows, CJM, bonus y crontab alineados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
