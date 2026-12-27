#!/usr/bin/env python3
"""Pruebas de la subida programada directa (stdlib unittest, sin YouTube real)."""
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
from zoneinfo import ZoneInfo

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))
import upload_queue as q  # noqa: E402


class ScheduleTests(unittest.TestCase):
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

        self.mp4 = self.videos / "exports" / "2027-01-15_recopilacion_prueba.mp4"
        self.mp4.write_bytes(b"fake mp4")
        self.meta = self.mp4.with_suffix(".meta.toml")
        self.write_meta("2027-01-15 18:00", "America/Tijuana")
        self.dump = self.root / "meta-dump.json"

        self.stub_ok = self.root / "stub-ok.sh"
        self.stub_ok.write_text(
            "#!/bin/sh\n"
            "while [ \"$#\" -gt 0 ]; do\n"
            "  if [ \"$1\" = \"-metaJSON\" ]; then cp \"$2\" \"$DUMP_META\"; fi\n"
            "  shift\n"
            "done\n"
            "printf 'Progress: 1.00 Mbit/s (0.12 MiB/s), 42k / 100k (42.00%%) ETA 2s, Elapsed 1s\\r'\n"
            "echo 'Upload successful! Video ID: abcdefghijk'\n"
        )
        self.stub_bad = self.root / "stub-bad.sh"
        self.stub_bad.write_text("#!/bin/sh\necho 'fallo de red' >&2\nexit 1\n")
        self.stub_ok.chmod(0o755)
        self.stub_bad.chmod(0o755)

        self.env_keys = [
            "QUEUE_CONFIG", "QUEUE_RUNNER", "YOUTUBEUPLOADER_BIN",
            "QUEUE_SECRETS_DIR", "QUEUE_VIDEOS_DIR", "DUMP_META",
        ]
        self.old_env = {k: os.environ.get(k) for k in self.env_keys}
        os.environ.update({
            "QUEUE_CONFIG": str(SCRIPTS.parent / "queue" / "config.toml"),
            "QUEUE_RUNNER": "binary",
            "YOUTUBEUPLOADER_BIN": str(self.stub_ok),
            "QUEUE_SECRETS_DIR": str(self.secrets),
            "QUEUE_VIDEOS_DIR": str(self.videos),
            "DUMP_META": str(self.dump),
        })
        self.cfg = q.load_config()

    def tearDown(self):
        for k, v in self.old_env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        self.tmp.cleanup()

    def write_meta(self, publish_at, timezone_name):
        self.meta.write_text(
            '[video]\ntitle = "Prueba"\ntags = ["x"]\nprivacy = "public"\ncategory = "20"\n'
            f'publish_at = "{publish_at}"\ntimezone = "{timezone_name}"\n\n'
            '[description]\nbody = "cuerpo"\n'
        )

    def run_cmd(self, *args):
        out, err = io.StringIO(), io.StringIO()
        code = 0
        try:
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                q.main(list(args))
        except SystemExit as e:
            code = e.code or 1
        return code, out.getvalue(), err.getvalue()

    def check_date_cli(self, value, tz="America/Tijuana"):
        return self.run_cmd("check-date", value, "--timezone", tz)

    def schedule(self, *extra):
        return self.run_cmd("schedule", str(self.mp4), *extra)

    def test_check_date_invierno_y_verano(self):
        code, out, err = self.check_date_cli("2027-01-15 18:00")
        self.assertEqual(code, 0, err)
        self.assertEqual(json.loads(out), {"iso": "2027-01-15T18:00:00-08:00", "offset": "-08:00"})
        code, out, err = self.check_date_cli("2027-07-15 18:00")
        self.assertEqual(code, 0, err)
        self.assertEqual(json.loads(out), {"iso": "2027-07-15T18:00:00-07:00", "offset": "-07:00"})

    def test_check_date_futura_en_zona_local(self):
        local = datetime.now(ZoneInfo("America/Tijuana")) + timedelta(hours=4)
        value = local.strftime("%Y-%m-%d %H:%M")
        code, out, err = self.check_date_cli(value)
        self.assertEqual(code, 0, err)
        data = json.loads(out)
        self.assertEqual(data["iso"][:16], value.replace(" ", "T"))
        self.assertIn(data["offset"], ("-08:00", "-07:00"))

    def test_check_date_pasada_en_zona_local(self):
        code, _, err = self.check_date_cli("2020-01-01 10:00")
        self.assertEqual(code, 1)
        self.assertIn("La fecha ya pasó: elige una futura", err)

    def test_check_date_formato_y_zona_invalidos(self):
        code, _, err = self.check_date_cli("mañana")
        self.assertEqual(code, 1)
        self.assertIn("Fecha inválida: usa YYYY-MM-DD HH:mm", err)
        code, _, err = self.check_date_cli("2030-01-01 10:00", "Marte/Phobos")
        self.assertEqual(code, 1)
        self.assertIn("Zona horaria inválida: Marte/Phobos", err)
        code, _, err = self.check_date_cli("2030-02-30 10:00")
        self.assertEqual(code, 1)
        self.assertIn("Fecha inválida: revisa día y hora", err)

    def test_check_date_exige_zona(self):
        code, _, err = self.check_date_cli("2027-01-15 18:00", "")
        self.assertEqual(code, 1)
        self.assertIn("Falta la zona horaria", err)

    def test_check_date_iso_con_offset_explicito(self):
        value = (datetime.now(timezone.utc) + timedelta(days=2)).strftime("%Y-%m-%dT%H:%M:%S+00:00")
        code, out, err = self.check_date_cli(value)
        self.assertEqual(code, 0, err)
        data = json.loads(out)
        self.assertEqual(data["offset"], "+00:00")
        self.assertEqual(data["iso"], value)

    def test_schedule_envia_publish_at_y_privado(self):
        code, out, err = self.schedule()
        self.assertEqual(code, 0, err)
        self.assertIn("https://www.youtube.com/watch?v=abcdefghijk", out)
        self.assertIn("progreso: 42%", err)
        self.assertIn("progreso: 100%", err)
        data = json.loads(self.dump.read_text())
        self.assertEqual(data["publishAt"], "2027-01-15T18:00:00-08:00")
        self.assertEqual(data["privacyStatus"], "private")
        self.assertEqual(data["title"], "Prueba")
        self.assertEqual(data["tags"], ["x"])
        self.assertEqual(data["description"], "cuerpo")
        self.assertEqual(data["madeForKids"], False)

    def test_schedule_respeta_dst_de_verano(self):
        self.write_meta("2027-07-15 18:00", "America/Tijuana")
        code, out, err = self.schedule()
        self.assertEqual(code, 0, err)
        self.assertEqual(json.loads(self.dump.read_text())["publishAt"], "2027-07-15T18:00:00-07:00")

    def test_schedule_fecha_pasada_no_sube(self):
        self.write_meta("2020-01-01 10:00", "America/Tijuana")
        code, _, err = self.schedule()
        self.assertEqual(code, 1)
        self.assertIn("La fecha ya pasó: elige una futura", err)
        self.assertFalse(self.dump.exists())

    def test_schedule_zona_invalida_no_sube(self):
        self.write_meta("2027-01-15 18:00", "Marte/Phobos")
        code, _, err = self.schedule()
        self.assertEqual(code, 1)
        self.assertIn("Zona horaria inválida: Marte/Phobos", err)
        self.assertFalse(self.dump.exists())

    def test_schedule_fallo_del_uploader(self):
        os.environ["YOUTUBEUPLOADER_BIN"] = str(self.stub_bad)
        code, out, err = self.schedule()
        self.assertEqual(code, 1)
        self.assertIn("falló la subida", err)
        self.assertIn("fallo de red", err)
        self.assertNotIn("https://www.youtube.com/watch", out)

    def test_doctor_sin_estado_y_sin_sqlite(self):
        code, out, err = self.run_cmd("doctor", "--mp4", str(self.mp4))
        self.assertEqual(code, 0, err)
        self.assertIn("OK:", out)
        code, _, err = self.run_cmd("doctor", "--mp4", str(self.root / "nope.mp4"))
        self.assertEqual(code, 1)
        self.assertIn("no existe el mp4", err)
        self.assertNotIn("sqlite3", (SCRIPTS / "upload_queue.py").read_text())
        self.assertFalse(list(self.state.glob("*.sqlite")))
        self.assertFalse(list(self.root.rglob("*.sqlite")))


if __name__ == "__main__":
    unittest.main(verbosity=2)
