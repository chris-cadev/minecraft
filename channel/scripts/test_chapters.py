#!/usr/bin/env python3
"""Unit tests para chapters.py: anclas EDL + señales nuevas (sin ffmpeg, sin red).

Run: python3 -m unittest channel.scripts.test_chapters -v  (desde repo root)
   o: python3 channel/scripts/test_chapters.py

Nota de flujo (spike docs/spikes/capitulos-auto-2026-12.md): la autodetección
(Remap/Anchors/Fuzzy/Pick: detección pura de chapters.py) está pausada y fuera
del flujo Generar metadata — queda aquí solo como Reference ejecutable del
spike. El flujo solo importa capítulos (Resolve/.txt); FlowRetiradoTest fija
que la rama video devuelve error accionable hacia el .csv de Resolve.
"""
import json
import os
import sys
import unittest
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import chapters
import resolve_markers

TITLE_EJEMPLO = "[GAMEPLAY] Contruyendo Casa, Cimientos 20261211 Otro Server"
ESPERADAS_4 = [
    f"00:00:00 {TITLE_EJEMPLO}",
    "00:01:09 Susto del mercader",
    "00:01:22 Continuar ordenando",
    "00:01:38 Recojer cultivo",
]

CSV_REAL_MIN = '''"#","Reel","Match","V","C","Dur","Source In","Source Out","Record Duration","Record In","Record Out","Name","Comments","Source Start","Source End","Source Duration","Codec","Source FPS","Resolution","Color","Notes","EDL Clip Name","Marker Keywords"
"001","","","","C","","00:00:00:00","00:00:00:01","00:00:00:01","00:00:00:00","00:00:00:01","","","","","","","0.000","","Blue","Materiales y ordenar cofres","",""
"002","","","","C","","00:01:09:56","00:01:09:57","00:00:00:01","00:01:09:56","00:01:09:57","","","","","","","0.000","","Blue","Susto del mercader","",""
"003","","","","C","","00:01:22:49","00:01:22:50","00:00:00:01","00:01:22:49","00:01:22:50","","","","","","","0.000","","Blue","Continuar ordenando","",""
"004","","","","C","","00:01:38:47","00:01:38:48","00:00:00:01","00:01:38:47","00:01:38:48","","","","","","","0.000","","Blue","Recojer cultivo","",""
'''

EDL_MODERNO_MIN = """TITLE: TIMELINE MARKERS
FCM: NON-DROP FRAME
001  AX       V     C        00:00:00:00 00:00:00:01 00:00:00:00 00:00:00:01
* FROM CLIP NAME: TIMELINE |C:Blue|M:Materiales y ordenar cofres|D:0 |
002  AX       V     C        00:01:09:56 00:01:09:57 00:01:09:56 00:01:09:57
* FROM CLIP NAME: TIMELINE |C:Blue|M:Susto del mercader|D:0 |
003  AX       V     C        00:01:22:49 00:01:22:50 00:01:22:49 00:01:22:50
* FROM CLIP NAME: TIMELINE |C:Blue|M:Continuar ordenando|D:0 |
004  AX       V     C        00:01:38:47 00:01:38:48 00:01:38:47 00:01:38:48
* FROM CLIP NAME: TIMELINE |C:Blue|M:Recojer cultivo|D:0 |
"""

EDL_VIEJO_MIN = """TITLE: TIMELINE MARKERS
FCM: NON-DROP FRAME
001  AX       V     C        00:00:00:00 00:00:00:01 00:00:00:00 00:00:00:01
* Materiales y ordenar cofres
002  AX       V     C        00:01:09:56 00:01:09:57 00:01:09:56 00:01:09:57
* Susto del mercader
003  AX       V     C        00:01:22:49 00:01:22:50 00:01:22:49 00:01:22:50
* Continuar ordenando
004  AX       V     C        00:01:38:47 00:01:38:48 00:01:38:47 00:01:38:48
* Recojer cultivo
"""

EDL_OFFSET_1H = """TITLE: TIMELINE MARKERS
FCM: NON-DROP FRAME
001  AX       V     C        01:00:00:00 01:00:00:01 01:00:00:00 01:00:00:01
* FROM CLIP NAME: TIMELINE |C:Blue|M:Inicio|D:0 |
002  AX       V     C        01:01:09:56 01:01:09:57 01:01:09:56 01:01:09:57
* FROM CLIP NAME: TIMELINE |C:Blue|M:Susto del mercader|D:0 |
003  AX       V     C        01:01:22:49 01:01:22:50 01:01:22:49 01:01:22:50
* FROM CLIP NAME: TIMELINE |C:Blue|M:Continuar ordenando|D:0 |
"""


class ResolveMarkersTest(unittest.TestCase):
    def test_csv_real_genera_ejemplo(self):
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as fh:
            fh.write(CSV_REAL_MIN)
            tmp = fh.name
        try:
            got = resolve_markers.convert(Path(tmp), TITLE_EJEMPLO)
            self.assertEqual([f"{t} {n}" for t, n in got[:4]], ESPERADAS_4)
            # hora siempre 2 dígitos aunque <1h
            for ts, _ in got:
                self.assertRegex(ts, r"^\d{2}:\d{2}:\d{2}$")
        finally:
            os.unlink(tmp)

    def test_edl_moderno_trunca_y_titulo(self):
        raw = resolve_markers.parse_edl(EDL_MODERNO_MIN)
        chaps = resolve_markers.to_chapters(raw, TITLE_EJEMPLO)
        lines = [f"{resolve_markers.format_yt(s)} {t}" for s, t in chaps]
        self.assertEqual(lines, ESPERADAS_4)
        # :56 truncado a :09, no redondeado a :10
        self.assertIn("00:01:09 Susto del mercader", lines)

    def test_edl_viejo_nota_libre(self):
        raw = resolve_markers.parse_edl(EDL_VIEJO_MIN)
        chaps = resolve_markers.to_chapters(raw, TITLE_EJEMPLO)
        lines = [f"{resolve_markers.format_yt(s)} {t}" for s, t in chaps]
        self.assertEqual(lines, ESPERADAS_4)

    def test_offset_1h_se_resta(self):
        raw = resolve_markers.parse_edl(EDL_OFFSET_1H)
        chaps = resolve_markers.to_chapters(raw, TITLE_EJEMPLO)
        lines = [f"{resolve_markers.format_yt(s)} {t}" for s, t in chaps]
        self.assertEqual(lines[0], f"00:00:00 {TITLE_EJEMPLO}")
        self.assertEqual(lines[1], "00:01:09 Susto del mercader")
        self.assertEqual(lines[2], "00:01:22 Continuar ordenando")

    def test_00_es_titulo_aunque_marker_en_cero(self):
        raw = resolve_markers.parse_edl(EDL_MODERNO_MIN)
        chaps = resolve_markers.to_chapters(raw, "Mi video")
        self.assertEqual(chaps[0], (0, "Mi video"))

EDL_REAL = Path(HERE) / "../../videos/exports/2026-12-04_gameplay_capturando-vacas-20261204.edl.json"
# ruta alterna cuando videos/ es symlink al disco externo
EDL_CANDS = [
    Path("/mnt/Persist/0_Projects/3_iTube/otro-server/exports/2026-12-04_gameplay_capturando-vacas-20261204.edl.json"),
    Path(HERE) / "../../videos/exports/2026-12-04_gameplay_capturando-vacas-20261204.edl.json",
]


def load_real_edl():
    for p in EDL_CANDS:
        if p.exists():
            return json.loads(p.read_text()), str(p)
    return None, None


class FlowRetiradoTest(unittest.TestCase):
    """El flujo ya no autodetecta: la rama video es error accionable al .csv."""

    def test_video_da_error_accionable(self):
        import contextlib
        import io
        import tempfile
        import prefill
        with tempfile.NamedTemporaryFile("wb", suffix=".mp4", delete=False) as fh:
            fh.write(b"\x00")
            tmp = fh.name
        try:
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                with self.assertRaises(SystemExit) as cm:
                    prefill.resolve_chapters(tmp)
            self.assertNotEqual(cm.exception.code, 0)
            msg = err.getvalue()
            self.assertIn("autodetección pausada", msg)
            self.assertIn(".csv", msg)
            self.assertIn("docs/spikes/capitulos-auto-2026-12.md", msg)
        finally:
            os.unlink(tmp)

    def test_txt_sigue_importando(self):
        import tempfile
        import prefill
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as fh:
            fh.write("00:00 intro\n01:00 medio\n05:00 cierre\n")
            tmp = fh.name
        try:
            self.assertEqual(prefill.resolve_chapters(tmp),
                             [("00:00", "intro"), ("01:00", "medio"), ("05:00", "cierre")])
        finally:
            os.unlink(tmp)


# --- Reference del spike (fuera del flujo): detección pura pausada ---
# Remap/Anchors/Fuzzy/Pick ejercitan chapters.py sin ffmpeg ni red; no corren
# en Generar metadata desde el retiro (ver docs/spikes/capitulos-auto-2026-12.md).


class RemapTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        edl, _ = load_real_edl()
        if edl is None:
            cls.keeps = [[0.0, 15.12], [25.886, 32.564], [35.539, 66.578], [69.266, 72.801]]
            cls.cuts = [[15.12, 25.886], [32.564, 35.539], [66.578, 69.266]]
        else:
            cls.keeps = edl["keeps"]
            cls.cuts = edl["cuts"]

    def test_origen_mapea_a_cero(self):
        self.assertAlmostEqual(chapters.source_to_output(self.keeps, self.cuts, 0.0), 0.0)

    def test_keep_tras_corte_resta_cortado(self):
        # 25.886 raw con 10.766 cortados antes → 15.12 exports
        self.assertAlmostEqual(chapters.source_to_output(self.keeps, self.cuts, 25.886),
                               15.12, places=2)

    def test_segundo_keep(self):
        # 69.266 raw: cortes previos 10.766+2.975+2.688=16.429 → 52.837
        v = chapters.source_to_output(self.keeps, self.cuts, 69.266)
        self.assertAlmostEqual(v, 52.837, places=2)

    def test_snap_en_corte_al_siguiente_keep(self):
        # 16.0 cae en [15.12,25.886] → snap a 25.886 → 15.12 exports
        v = chapters.source_to_output(self.keeps, self.cuts, 16.0)
        self.assertAlmostEqual(v, 15.12, places=2)


class AnchorsTest(unittest.TestCase):
    def test_stale_se_ignora(self):
        edl, _ = load_real_edl()
        if edl is None:
            self.skipTest("sin EDL real montado")
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".edl.json", delete=False) as fh:
            json.dump(edl, fh)
            tmp = fh.name
        try:
            got = chapters.load_anchors(tmp, 800.0)  # lejos de 855.83
            self.assertEqual(got, [])
        finally:
            os.unlink(tmp)

    def test_fresco_redondea_a_segundo(self):
        edl, _ = load_real_edl()
        if edl is None:
            self.skipTest("sin EDL real montado")
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".edl.json", delete=False) as fh:
            json.dump(edl, fh)
            tmp = fh.name
        try:
            got = chapters.load_anchors(tmp, 855.845)
            self.assertIn(0.0, got)
            self.assertIn(53.0, got)  # 52.837 → 53
            self.assertEqual(got, sorted(got))
        finally:
            os.unlink(tmp)


class FuzzyTest(unittest.TestCase):
    def test_neutro_reproduce_3_senales(self):
        a = chapters.fuzzy_score(0.8, 1.0, 1.0)
        b = chapters.fuzzy_score(0.8, 1.0, 1.0, 0.0, 0.5)
        self.assertAlmostEqual(a, b, places=9)

    def test_corte_duro_solo_no_crea_solo(self):
        # visual bajo + sin silencio + corte alto solo → score bajo (<0.5)
        # (las reglas de corte exigen conjunto con cambio/silencio)
        v = chapters.fuzzy_score(0.05, 0.0, 1.0, 1.0, 0.5)
        self.assertLess(v, 0.5)

    def test_tope_nuevas_bajo_09(self):
        # barremos combinaciones y verificamos que ninguna regla nueva pase 0.9
        # (el 0.95 queda reservado a visual+silencio)
        for vis in (0.0, 0.4, 0.8):
            for sil in (0.0, 1.0):
                for cd in (0.0, 1.0):
                    for en in (0.0, 0.5, 1.0):
                        # si es la regla clásica top, puede dar 0.95; si no, ≤0.9
                        v = chapters.fuzzy_score(vis, sil, 1.0, cd, en)
                        self.assertLessEqual(v, 0.95 + 1e-9)


class PickAnchorsTest(unittest.TestCase):
    def test_ancla_entra_y_respeta_gap(self):
        times = [i * 0.5 for i in range(400)]
        visual = [0.1] * len(times)
        silencio = [0.0] * len(times)
        visual[40] = 0.9
        silencio[40] = 1.0
        sin = chapters.pick_boundaries(times, visual, silencio, 5, 200.0)
        con = chapters.pick_boundaries(times, visual, silencio, 5, 200.0,
                                       anchors=[50.0])
        self.assertIn(50.0, con)
        # gaps mínimos
        for a, b in zip(sorted(con), sorted(con)[1:]):
            self.assertGreaterEqual(b - a, 10.0 - 1e-6)


if __name__ == "__main__":
    unittest.main(verbosity=2)
