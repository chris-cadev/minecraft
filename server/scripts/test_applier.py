"""Unit tests for applier.py (no network beyond localhost, no tmux, no secrets on disk).

Run: python3 -m unittest server.scripts.test_applier -v   (from repo root)
   or: python3 server/scripts/test_applier.py
"""
import importlib.util
import json
import os
import socket
import struct
import sys
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))


def _pkt(pid, ptype, body):
    b = body.encode()
    return struct.pack("<iii", 4 + 4 + len(b) + 2, pid, ptype) + b + b"\x00\x00"


def _read_exact(conn, n):
    buf = b""
    while len(buf) < n:
        chunk = conn.recv(n - len(buf))
        if not chunk:
            raise ConnectionError("eof")
        buf += chunk
    return buf


class RconStub:
    """Minimal real RCON server on localhost for protocol-level tests."""

    def __init__(self, password, output):
        self.password = password
        self.output = output
        self.seen_commands = []
        self._sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._sock.bind(("127.0.0.1", 0))
        self._sock.listen(5)
        self.port = self._sock.getsockname()[1]
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._serve, daemon=True)

    def start(self):
        self._thread.start()
        return self

    def stop(self):
        self._stop.set()
        try:
            socket.create_connection(("127.0.0.1", self.port), timeout=2).close()
        except OSError:
            pass
        self._thread.join(timeout=5)

    def _serve(self):
        self._sock.settimeout(0.5)
        while not self._stop.is_set():
            try:
                conn, _ = self._sock.accept()
            except socket.timeout:
                continue
            except OSError:
                return
            threading.Thread(target=self._handle, args=(conn,), daemon=True).start()

    def _handle(self, conn):
        try:
            conn.settimeout(5)
            authed = False
            while True:
                (length,) = struct.unpack("<i", _read_exact(conn, 4))
                data = _read_exact(conn, length)
                pid, ptype = struct.unpack("<ii", data[:8])
                body = data[8:-2].decode("utf-8", errors="replace")
                if ptype == 3:
                    ok = hmac_compare(body, self.password)
                    conn.sendall(_pkt(pid if ok else -1, 2, ""))
                    authed = ok
                elif ptype == 2:
                    if not authed:
                        return
                    self.seen_commands.append(body)
                    if body == "":
                        conn.sendall(_pkt(pid, 0, ""))
                    else:
                        conn.sendall(_pkt(pid, 0, self.output))
        except (ConnectionError, OSError, socket.timeout):
            pass
        finally:
            try:
                conn.close()
            except OSError:
                pass


def hmac_compare(a, b):
    import hmac

    return hmac.compare_digest(a, b)


def load_applier(token="test-token", rcon_port=0, rcon_password="test-rcon-pass"):
    tmp = tempfile.mkdtemp(prefix="applier-test-")
    map_path = os.path.join(tmp, "rcon.map")
    with open(map_path, "w") as fh:
        fh.write(f"survival={rcon_port}\ncreative={rcon_port}\n")
    env_path = os.path.join(tmp, "rcon.env")
    with open(env_path, "w") as fh:
        fh.write(f"survival={rcon_password}\ncreative={rcon_password}\n")
    env = {
        "APPLIER_TOKEN": token,
        "APPLIER_PORT": "0",
        "INSTANCES_MAP": os.path.join(HERE, "instances.map"),
        "RCON_MAP": map_path,
        "APPLIER_RCON_ENV": env_path,
        "RCON_HOST": "127.0.0.1",
    }
    with mock.patch.dict(os.environ, env, clear=False):
        spec = importlib.util.spec_from_file_location(
            "applier_under_test", os.path.join(HERE, "applier.py")
        )
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    module._test_tmpdir = tmp
    return module


class _HttpHarness(unittest.TestCase):
    mod = None
    stub = None

    def setUp(self):
        # Hermético: el ONLINE_MODE del shell no debe cambiar el resultado.
        self._saved_online = os.environ.pop("ONLINE_MODE", None)

    def tearDown(self):
        if self._saved_online is not None:
            os.environ["ONLINE_MODE"] = self._saved_online

    @classmethod
    def _start_http(cls):
        cls.server = cls.mod.HTTPServer(("127.0.0.1", 0), cls.mod.Handler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def _stop_http(cls):
        cls.server.shutdown()
        cls.thread.join()

    def post(self, body, token="test-token"):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=5)
        headers = {"Content-Type": "application/json"}
        if token is not None:
            headers["Authorization"] = f"Bearer {token}"
        conn.request("POST", "/apply", body=json.dumps(body).encode(), headers=headers)
        resp = conn.getresponse()
        return resp.status, json.loads(resp.read().decode())


class ApplierRconTest(_HttpHarness):
    @classmethod
    def setUpClass(cls):
        cls.stub = RconStub("test-rcon-pass", "Added Notch to the whitelist").start()
        cls.mod = load_applier(rcon_port=cls.stub.port)
        cls._start_http()

    @classmethod
    def tearDownClass(cls):
        cls._stop_http()
        cls.stub.stop()

    def test_bad_token_rejected_without_details(self):
        status, data = self.post({"instance": "nope", "player": "x"}, token="wrong")
        self.assertEqual(status, 401)
        self.assertEqual(data, {"ok": False, "state": "unauthorized"})

    def test_missing_token_rejected(self):
        status, _ = self.post({"instance": "survival", "player": "Lucia_7"}, token=None)
        self.assertEqual(status, 401)

    def test_unknown_instance_rejected(self):
        status, data = self.post({"instance": "nether", "player": "Lucia_7"})
        self.assertEqual(status, 400)
        self.assertEqual(data["state"], "invalid")

    def test_injection_rejected_nothing_sent(self):
        before = list(self.stub.seen_commands)
        for evil in ["a; rm -rf /", "$(id)", "`id`", "a\nwhitelist add x", "a$b"]:
            status, data = self.post({"instance": "survival", "player": evil})
            self.assertEqual(status, 400, evil)
            self.assertEqual(data["state"], "invalid")
        self.assertEqual(self.stub.seen_commands, before)

    def test_java_whitelist_confirmed(self):
        self.stub.output = "Added Lucia_7 to the whitelist"
        status, data = self.post({"instance": "survival", "player": "Lucia_7"})
        self.assertEqual(status, 200)
        self.assertEqual(data, {"ok": True, "state": "applied"})
        self.assertIn("whitelist add Lucia_7", self.stub.seen_commands)

    def test_bedrock_fwhitelist_confirmed(self):
        self.stub.output = "Player added to whitelist"
        status, data = self.post(
            {"instance": "creative", "player": "Major Nelson", "bedrock": True}
        )
        self.assertEqual(status, 200)
        self.assertEqual(data, {"ok": True, "state": "applied"})
        self.assertIn('fwhitelist add "Major Nelson"', self.stub.seen_commands)

    def test_bedrock_dot_prefix_stripped(self):
        self.stub.output = "Player added to whitelist"
        status, data = self.post(
            {"instance": "creative", "player": ".Steve", "bedrock": True}
        )
        self.assertEqual(status, 200)
        self.assertEqual(data, {"ok": True, "state": "applied"})
        self.assertIn("fwhitelist add Steve", self.stub.seen_commands)

    def test_java_dot_prefix_rejected(self):
        before = list(self.stub.seen_commands)
        status, data = self.post({"instance": "survival", "player": ".Steve"})
        self.assertEqual(status, 400)
        self.assertEqual(data["state"], "invalid")
        self.assertEqual(self.stub.seen_commands, before)

    def test_offline_mode_java_is_explicit_error_not_false_applied(self):
        self.stub.output = "Added Lucia_7 to the whitelist"
        try:
            with mock.patch.dict(os.environ, {"ONLINE_MODE": "off"}):
                status, data = self.post({"instance": "survival", "player": "Lucia_7"})
            self.assertEqual(status, 200)
            self.assertEqual(data["state"], "error")
            self.assertIn("offline UUID", data.get("detail", ""))
        finally:
            self.stub.output = "Added Notch to the whitelist"

    def test_online_mode_java_stays_applied(self):
        self.stub.output = "Added Lucia_7 to the whitelist"
        try:
            status, data = self.post({"instance": "survival", "player": "Lucia_7"})
            self.assertEqual(status, 200)
            self.assertEqual(data, {"ok": True, "state": "applied"})
        finally:
            self.stub.output = "Added Notch to the whitelist"

    def test_bedrock_error_text_is_error(self):
        self.stub.output = "An unexpected error happened: Unable to find user"
        try:
            status, data = self.post(
                {"instance": "creative", "player": "Desconocido_9", "bedrock": True}
            )
            self.assertEqual(status, 200)
            self.assertEqual(data["state"], "error")
        finally:
            self.stub.output = "Added Notch to the whitelist"

    def test_wrong_rcon_password_is_error(self):
        other = RconStub("otra-clave", "Added x to the whitelist").start()
        try:
            with mock.patch.dict(self.mod.INSTANCES, {"survival": str(other.port)}), \
                mock.patch.dict(self.mod.RCON_PASSWORDS, {"survival": "clave-mala"}):
                status, data = self.post({"instance": "survival", "player": "Lucia_7"})
            self.assertEqual(status, 200)
            self.assertEqual(data["state"], "error")
        finally:
            other.stop()


class ApplierDownTest(_HttpHarness):
    @classmethod
    def setUpClass(cls):
        # Puerto cerrado: sin stub escuchando.
        sock = socket.socket()
        sock.bind(("127.0.0.1", 0))
        closed_port = sock.getsockname()[1]
        sock.close()
        cls.mod = load_applier(rcon_port=closed_port)
        cls._start_http()

    @classmethod
    def tearDownClass(cls):
        cls._stop_http()

    def test_instance_down_when_rcon_refused(self):
        status, data = self.post({"instance": "survival", "player": "Lucia_7"})
        self.assertEqual(status, 200)
        self.assertEqual(data, {"ok": False, "state": "instance-down"})

    def test_internal_error_returns_500_and_survives(self):
        with mock.patch.object(
            self.mod, "apply_via_rcon", side_effect=RuntimeError("boom")
        ):
            status, data = self.post({"instance": "survival", "player": "Lucia_7"})
            self.assertEqual(status, 500)
            self.assertEqual(data, {"ok": False, "state": "error"})


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(HERE))
    unittest.main(verbosity=2)
