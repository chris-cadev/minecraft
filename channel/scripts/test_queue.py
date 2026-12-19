#!/usr/bin/env python3
"""Pruebas de la cola programada (stdlib unittest, sin YouTube real)."""
import argparse
import contextlib
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))
import upload_queue as q  # noqa: E402


class QueueTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.state = self.root / "state"
        self.videos = self.root / "videos"
        self.secrets = self.root / "secrets"
        self.state.mkdir()
        (self.videos / "exports").mkdir(parents=True)
        self.secrets.mkdir()
        (self.secrets / "client_secrets.json").write_text(json.dumps({"web": {"client_id": "x"}}))
        (self.secrets / "youtubeuploader.token.json").write_text("{}")

        self.mp4 = self.videos / "exports" / "2026-12-22_recopilacion_prueba.mp4"
        self.mp4.write_bytes(b"fake mp4")
        self.meta = self.mp4.with_suffix(".meta.toml")
        self.meta.write_text(
            '[video]\ntitle = "Prueba"\ntags = ["x"]\nprivacy = "public"\ncategory = "20"\n'
            'publish_at = ""\ntimezone = "America/Tijuana"\n\n[description]\nbody = "cuerpo"\n'
        )

        self.stub_ok = self.root / "stub-ok.sh"
        self.stub_ok.write_text("#!/bin/sh\necho 'https://www.youtube.com/watch?v=abcdefghijk'\n")
        self.stub_bad = self.root / "stub-bad.sh"
        self.stub_bad.write_text("#!/bin/sh\necho 'fallo de red' >&2\nexit 1\n")
        self.stub_progress = self.root / "stub-progress.sh"
        self.stub_progress.write_text(
            "#!/bin/sh\n"
            "printf 'Progress: 1.00 Mbit/s (0.12 MiB/s), 42k / 100k (42.00%%) ETA 2s, Elapsed 1s\\r'\n"
            "echo 'Upload successful! Video ID: abcdefghijk'\n"
        )
        self.stub_ok.chmod(0o755)
        self.stub_bad.chmod(0o755)
        self.stub_progress.chmod(0o755)

        self.env_keys = [
            "QUEUE_STATE_DIR", "QUEUE_DB", "QUEUE_CONFIG", "QUEUE_RUNNER",
            "YOUTUBEUPLOADER_BIN", "QUEUE_SECRETS_DIR", "QUEUE_VIDEOS_DIR",
        ]
        self.old_env = {k: os.environ.get(k) for k in self.env_keys}
        os.environ.update({
            "QUEUE_STATE_DIR": str(self.state),
            "QUEUE_DB": str(self.state / "queue.sqlite"),
            "QUEUE_CONFIG": str(SCRIPTS.parent / "queue" / "config.toml"),
            "QUEUE_RUNNER": "binary",
            "YOUTUBEUPLOADER_BIN": str(self.stub_ok),
            "QUEUE_SECRETS_DIR": str(self.secrets),
            "QUEUE_VIDEOS_DIR": str(self.videos),
        })
        self.cfg = q.load_config()
        self.future = (datetime.now(timezone.utc) + timedelta(days=3)).strftime("%Y-%m-%d %H:%M")

    def tearDown(self):
        for k, v in self.old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        self.tmp.cleanup()

    def add(self, publish_at=None, file=None, meta=None):
        args = argparse.Namespace(
            file=str(file or self.mp4),
            from_file=str(meta or self.meta),
            publish_at=publish_at or self.future,
            timezone="America/Tijuana",
        )
        with contextlib.redirect_stdout(io.StringIO()):
            q.cmd_add(args, self.cfg)

    def listing(self):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            q.cmd_list(argparse.Namespace(json=True), self.cfg)
        return json.loads(buf.getvalue() or "[]")

    def test_defaults_del_sidecar(self):
        self.meta.write_text('[video]\ntitle = "Viejo"\n\n[description]\nbody = "x"\n')
        meta = q.load_meta(self.meta)
        self.assertEqual(meta["publish_at"], "")
        self.assertEqual(meta["timezone"], "America/Tijuana")

    def test_zona_horaria_con_dst(self):
        self.assertEqual(q.parse_publish("2026-12-22 18:00", "America/Tijuana").utcoffset(), timedelta(hours=-8))
        self.assertEqual(q.parse_publish("2026-07-15 18:00", "America/Tijuana").utcoffset(), timedelta(hours=-7))

    def test_add_idempotente_y_fecha_en_toml(self):
        self.add()
        self.add()
        items = self.listing()
        self.assertEqual(len(items), 1)
        self.assertIn("publish_at =", self.meta.read_text())
        self.assertIn('timezone = "America/Tijuana"', self.meta.read_text())
        self.assertTrue(items[0]["publish_at"].endswith(("-08:00", "-07:00")))

    def test_fecha_vencida_se_rechaza(self):
        with self.assertRaises(SystemExit):
            with contextlib.redirect_stderr(io.StringIO()):
                self.add(publish_at="2020-01-01 10:00")
        self.assertEqual(self.listing(), [])

    def test_cancel_solo_pendiente(self):
        self.add()
        with contextlib.redirect_stdout(io.StringIO()):
            q.cmd_cancel(argparse.Namespace(stem=self.mp4.stem), self.cfg)
        self.assertEqual(self.listing(), [])
        with self.assertRaises(SystemExit):
            with contextlib.redirect_stderr(io.StringIO()):
                q.cmd_cancel(argparse.Namespace(stem=self.mp4.stem), self.cfg)

    def test_meta_json_fuerza_privado_y_se_limpia(self):
        self.add()
        con = q.connect()
        job = dict(con.execute("SELECT * FROM jobs").fetchone())
        con.close()
        path = q.build_meta_json(job, Path(job["meta"]), self.state)
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(data["privacyStatus"], "private")
            self.assertEqual(data["publishAt"], job["publish_at"])
        finally:
            path.unlink()
        self.assertFalse(path.exists())

    def test_tick_sube_y_registra_id(self):
        self.add()
        with contextlib.redirect_stdout(io.StringIO()):
            with contextlib.redirect_stderr(io.StringIO()):
                q.cmd_tick(argparse.Namespace(), self.cfg)
        item = self.listing()[0]
        self.assertEqual(item["status"], "uploaded")
        self.assertEqual(item["video_id"], "abcdefghijk")
        # Un segundo tick no vuelve a subir.
        with contextlib.redirect_stdout(io.StringIO()):
            q.cmd_tick(argparse.Namespace(), self.cfg)
        self.assertEqual(self.listing()[0]["video_id"], "abcdefghijk")

    def test_tick_reemite_progreso_como_upload_py(self):
        os.environ["YOUTUBEUPLOADER_BIN"] = str(self.stub_progress)
        self.add()
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            q.cmd_tick(argparse.Namespace(), self.cfg)
        self.assertIn("progreso: 42%", err.getvalue())
        self.assertIn("progreso: 100%", err.getvalue())
        self.assertEqual(self.listing()[0]["video_id"], "abcdefghijk")

    def test_tick_fallo_no_marca_subido(self):
        self.add()
        os.environ["YOUTUBEUPLOADER_BIN"] = str(self.stub_bad)
        with self.assertRaises(SystemExit):
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                q.cmd_tick(argparse.Namespace(), self.cfg)
        item = self.listing()[0]
        self.assertEqual(item["status"], "failed")
        self.assertIn("fallo de red", item["error"])

    def test_reconciliacion_de_fila_colgada(self):
        self.add()
        con = q.connect()
        con.execute("UPDATE jobs SET status='uploading', title='Prueba' WHERE stem=?", (self.mp4.stem,))
        con.commit()
        con.close()
        remote = subprocess.CompletedProcess([], 0, json.dumps([{"id": "xyz12345678", "title": "Prueba"}]), "")
        real_run = q.subprocess.run

        def fake_run(args, **kwargs):
            if any("manage.py" in str(a) for a in args):
                return remote
            return real_run(args, **kwargs)

        with patch.object(q.subprocess, "run", side_effect=fake_run):
            with contextlib.redirect_stderr(io.StringIO()):
                q.reconcile(self.cfg)
        item = self.listing()[0]
        self.assertEqual(item["status"], "uploaded")
        self.assertEqual(item["video_id"], "xyz12345678")

    def test_doctor_acepta_client_installed_y_pide_token_exportado(self):
        (self.secrets / "client_secrets.json").write_text(json.dumps({
            "installed": {"client_id": "x", "redirect_uris": ["http://localhost"]},
        }))
        (self.secrets / "youtubeuploader.token.json").unlink()
        with self.assertRaises(SystemExit):
            with contextlib.redirect_stderr(io.StringIO()) as err:
                q.cmd_doctor(argparse.Namespace(), self.cfg)
        self.assertNotIn("tipo 'web'", err.getvalue())
        self.assertIn("channel:token:export", err.getvalue())

    def test_export_token_reutiliza_el_mismo_refresh(self):
        (self.secrets / "token.json").write_text(json.dumps({
            "token": "access-abc", "refresh_token": "refresh-xyz",
            "expiry": "2027-01-01T00:00:00Z", "scopes": ["https://www.googleapis.com/auth/youtube.upload"],
        }))
        out = self.secrets / "youtubeuploader.token.json"
        proc = subprocess.run(
            [sys.executable, str(SCRIPTS / "export-uploader-token.py"),
             "--in", str(self.secrets / "token.json"), "--out", str(out)],
            capture_output=True, text=True,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        data = json.loads(out.read_text())
        self.assertEqual(data["access_token"], "access-abc")
        self.assertEqual(data["refresh_token"], "refresh-xyz")
        self.assertEqual(data["expiry"], "2027-01-01T00:00:00Z")
        self.assertEqual(oct(out.stat().st_mode & 0o777), "0o600")


if __name__ == "__main__":
    unittest.main(verbosity=2)
