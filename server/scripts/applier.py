#!/usr/bin/env python3
"""Host-local whitelist applier for labserv001 (whitelist-applier change).

Listens on loopback (or 0.0.0.0 inside compose) — never exposed publicly.
POST /apply with JSON {instance, player, bedrock?} and
`Authorization: Bearer <APPLIER_TOKEN>`. Validates, then runs the Paper
console command over RCON: `whitelist add` for Java, `fwhitelist add`
for Bedrock (Floodgate). Answers applied / instance-down / error|invalid.

Name-resolution contract (shared with www/src/lib/apply-store.ts and
server/scripts/whitelist.sh):
  - explicit bedrock flag wins; strict Java names ^[A-Za-z0-9_]{3,16}$
    go to vanilla `whitelist`, anything else is a Bedrock gamertag for
    `fwhitelist` (^[A-Za-z0-9 _-]{1,32}$);
  - one leading Floodgate "." is display convention, not the name: stripped;
  - names with spaces are double-quoted for the console line.

Env: APPLIER_TOKEN (required), APPLIER_PORT (default 18080),
       APPLIER_HOST (default 127.0.0.1; compose sets 0.0.0.0),
       RCON_HOST (default 127.0.0.1), ONLINE_MODE (default unset = on;
         set `off` to match an offline-mode server: Java adds then report
         apply-error naming the manual offline-UUID fix, never a false applied),
       RCON_MAP (default: rcon.map next to this script: instance=RCON-port),
       RCON_MAP (default: rcon.map next to this script: instance=RCON-port),
       APPLIER_RCON_ENV (default: rcon.env next to this script, else the
         host path: instance=password in hex).
"""
import hashlib
import hmac
import json
import os
import re
import socket
import socketserver
import struct
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

JAVA_RE = re.compile(r"^[A-Za-z0-9_]{3,16}$")
BEDROCK_RE = re.compile(r"^[A-Za-z0-9 _\-]{1,32}$")
BODY_LIMIT = 4096
CMD_TIMEOUT = 10


def online_mode_off():
    """True cuando el servidor corre sin auth Mojang: `whitelist add` resuelve
    el UUID premium y el jugador sigue fuera hasta reescribir el UUID offline
    + `whitelist reload` (ver whitelist.sh fix_offline_uuid)."""
    return os.environ.get("ONLINE_MODE", "").strip().lower() in (
        "off", "false", "0", "no",
    )


def console_player(player, bedrock):
    """Nombre para la línea de consola: sin el `.` Floodgate y entrecomillado con espacios."""
    name = player.strip()
    if bedrock and name.startswith("."):
        name = name[1:]
    if " " in name:
        name = '"%s"' % name
    return name


def load_instances(path):
    mapping = {}
    try:
        with open(path, encoding="utf-8") as fh:
            for line in fh:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                mapping[key.strip()] = value.strip()
    except OSError:
        pass
    return mapping


def load_config():
    token = os.environ.get("APPLIER_TOKEN", "")
    if not token:
        print("error: APPLIER_TOKEN is not set", file=sys.stderr)
        sys.exit(1)
    port = int(os.environ.get("APPLIER_PORT", "18080"))
    host = os.environ.get("APPLIER_HOST", "127.0.0.1")
    here = os.path.dirname(os.path.abspath(__file__))
    default_rcon_env = "/home/chris/services/minecraft/.applier/rcon.env"
    local_rcon_env = os.path.join(here, "rcon.env")
    rcon_env = os.environ.get(
        "APPLIER_RCON_ENV",
        local_rcon_env if os.path.exists(local_rcon_env) else default_rcon_env,
    )
    rcon_map = os.environ.get("RCON_MAP", os.path.join(here, "rcon.map"))
    instances = load_instances(rcon_map)  # allowlist + RCON ports
    passwords = load_instances(rcon_env)  # instance -> hex password
    return token, host, port, instances, passwords


APPLIER_TOKEN, APPLIER_HOST, APPLIER_PORT, INSTANCES, RCON_PASSWORDS = load_config()
RCON_HOST = os.environ.get("RCON_HOST", "127.0.0.1")


def check_auth(headers):
    presented = headers.get("Authorization", "")
    if not presented.startswith("Bearer "):
        return False
    return hmac.compare_digest(presented[7:], APPLIER_TOKEN)


def _recvall(sock, n):
    buf = b""
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            raise ConnectionError("respuesta RCON truncada")
        buf += chunk
    return buf


def _rcon_packet(pid, ptype, body):
    raw = body.encode("utf-8")
    return struct.pack("<iii", 4 + 4 + len(raw) + 2, pid, ptype) + raw + b"\x00\x00"


def _rcon_read(sock):
    (length,) = struct.unpack("<i", _recvall(sock, 4))
    if length < 10 or length > 4096:
        raise ConnectionError("respuesta RCON inválida")
    data = _recvall(sock, length)
    pid, ptype = struct.unpack("<ii", data[:8])
    return pid, ptype, data[8:-2].decode("utf-8", errors="replace")


class RconAuthError(Exception):
    pass


def rcon_command(host, port, password, command):
    """Ejecuta un comando por RCON. Devuelve (entregado, salida).
    Lanza ConnectionError si no hay conexión/auth; nunca usa shell."""
    sock = socket.create_connection((host, port), timeout=CMD_TIMEOUT)
    try:
        sock.settimeout(CMD_TIMEOUT)
        sock.sendall(_rcon_packet(1, 3, password))  # auth
        while True:
            pid, ptype, _ = _rcon_read(sock)
            if ptype == 2:  # auth response
                if pid == -1:
                    raise RconAuthError("auth RCON rechazado")
                break
        sock.sendall(_rcon_packet(10, 2, command))
        sock.sendall(_rcon_packet(11, 2, ""))  # terminador: su eco cierra la lectura
        out = []
        while True:
            pid, ptype, body = _rcon_read(sock)
            if ptype != 0:
                continue
            if pid == 11:
                break
            out.append(body)
        return True, "".join(out)
    finally:
        try:
            sock.close()
        except OSError:
            pass


VANILLA_CONFIRM_RE = re.compile(r"Added .+ to the whitelist|already whitelisted", re.IGNORECASE)
BEDROCK_ERROR_RE = re.compile(r"error|unable|could not|unexpected|fail|invalid|usage", re.IGNORECASE)


def apply_via_rcon(instance, player, bedrock):
    """Aplica whitelist vía RCON. Devuelve (estado, detalle).
    estado: applied | instance-down | error."""
    try:
        port = int(INSTANCES[instance])
    except (KeyError, ValueError):
        return "error", "instancia sin puerto RCON"
    password = RCON_PASSWORDS.get(instance, "")
    if not password:
        return "error", "sin password RCON para la instancia"
    command = f"{'fwhitelist' if bedrock else 'whitelist'} add {player}"
    try:
        _, output = rcon_command(RCON_HOST, port, password, command)
    except RconAuthError:
        return "error", "auth RCON rechazado"
    except (ConnectionError, TimeoutError, OSError):
        return "instance-down", None
    if bedrock:
        # Floodgate no confirma con texto estable: éxito = respuesta sin error.
        if output.strip() and not BEDROCK_ERROR_RE.search(output):
            return "applied", None
        return "error", output.strip()[:200] or "respuesta RCON vacía"
    if VANILLA_CONFIRM_RE.search(output):
        if not bedrock and online_mode_off():
            # El contenedor no toca whitelist.json: no puede hacer el fix.
            # Error explícito (no falso `applied`) con la acción a mano.
            return "error", "ONLINE_MODE=off: falta fix offline UUID + whitelist reload (corre whitelist.sh add en el host)"
        return "applied", None
    return "error", output.strip()[:200] or "sin confirmación del juego"


class Handler(BaseHTTPRequestHandler):
    server_version = "WhitelistApplier/1.0"

    def log_message(self, fmt, *args):  # quieter access log (no bodies/tokens)
        sys.stderr.write("applier: %s\n" % (self.command + " " + self.path))

    def _json(self, code, payload):
        try:
            body = json.dumps(payload).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass  # cliente desconectó; no tumbar el servidor

    def do_POST(self):
        try:
            self._handle()
        except (BrokenPipeError, ConnectionResetError):
            pass  # cliente desconectó a mitad de respuesta
        except Exception as e:  # noqa: BLE001 — nunca tumbar el loop por un request
            sys.stderr.write(f"applier: internal error: {type(e).__name__}\n")
            try:
                self._json(500, {"ok": False, "state": "error"})
            except (BrokenPipeError, ConnectionResetError):
                pass

    def _handle(self):
        if self.path != "/apply":
            self._json(404, {"ok": False, "state": "unknown-endpoint"})
            return
        if not check_auth(self.headers):
            self._json(401, {"ok": False, "state": "unauthorized"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > BODY_LIMIT:
            self._json(400, {"ok": False, "state": "invalid"})
            return
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self._json(400, {"ok": False, "state": "invalid"})
            return
        instance = data.get("instance", "")
        player = data.get("player", "")
        bedrock = bool(data.get("bedrock", False))
        if instance not in INSTANCES or not isinstance(player, str):
            self._json(400, {"ok": False, "state": "invalid"})
            return
        shown = console_player(player, bedrock)
        bare = shown[1:-1] if shown.startswith('"') and shown.endswith('"') else shown
        if not (BEDROCK_RE if bedrock else JAVA_RE).fullmatch(bare):
            self._json(400, {"ok": False, "state": "invalid"})
            return
        state, detail = apply_via_rcon(instance, shown, bedrock)
        # Log instance/player/outcome/reason only — never tokens, passwords or bodies.
        linea = f"applier: {state} instance={instance} player={shown}"
        if detail:
            linea += f" detail={detail[:120]}"
        sys.stderr.write(linea + "\n")
        if state == "applied":
            self._json(200, {"ok": True, "state": "applied"})
        elif state == "instance-down":
            self._json(200, {"ok": False, "state": "instance-down"})
        else:
            self._json(200, {"ok": False, "state": "error", "detail": detail})

    def do_GET(self):
        try:
            self._json(404, {"ok": False, "state": "unknown-endpoint"})
        except (BrokenPipeError, ConnectionResetError):
            pass


def main():
    # Threading: un request roto (cliente que desconecta, tubería rota)
    # tumba solo su hilo, nunca el servidor.
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    server = socketserver.ThreadingTCPServer((APPLIER_HOST, APPLIER_PORT), Handler)
    server.daemon_threads = True
    print(f"applier: listening on {APPLIER_HOST}:{APPLIER_PORT}", file=sys.stderr)
    server.serve_forever()


if __name__ == "__main__":
    main()
