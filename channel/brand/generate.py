#!/usr/bin/env python3
"""Regenera el brand de channel/ desde www/public/logo.png (pixel-art hierba).
Fuentes editables + exports finales. Requiere: Pillow.
Uso: python3 channel/brand/generate.py
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent  # channel/brand/
WWW_LOGO = ROOT.parent.parent / "www" / "public" / "logo.png"
BG = (14, 19, 14)        # #0e130e
BG2 = (18, 23, 19)       # #121713
PANEL = (29, 42, 24)     # #1d2a18
GREEN = (159, 208, 138)  # verde-suave aprox
MUTED = (183, 196, 183)
WHITE = (255, 255, 255)

def load_logo():
    img = Image.open(WWW_LOGO).convert("RGBA")
    return img

def font(size, bold=True):
    if bold:
        for p in ["/usr/share/fonts/noto/NotoSans-Bold.ttf", "/usr/share/fonts/noto/NotoSansArabic-Bold.ttf"]:
            if Path(p).exists():
                return ImageFont.truetype(p, size)
    else:
        for p in ["/usr/share/fonts/noto/NotoSans-Regular.ttf", "/usr/share/fonts/Adwaita/AdwaitaSans-Regular.ttf"]:
            if Path(p).exists():
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def text_center(d, y, s, f, fill, W):
    bb = d.textbbox((0, 0), s, font=f)
    w = bb[2] - bb[0]
    d.text(((W - w) / 2, y), s, font=f, fill=fill)

# ---- 1. PROFILE 800x800 ----
logo = load_logo()
prof = Image.new("RGBA", (800, 800), BG2 + (255,))
# marco sutil
d = ImageDraw.Draw(prof)
d.rectangle([8, 8, 791, 791], outline=PANEL, width=8)
big = logo.resize((logo.width * 7, logo.height * 7), Image.NEAREST)  # 448x406
prof.alpha_composite(big, (int((800 - big.width) / 2), int((800 - big.height) / 2) - 20))
d = ImageDraw.Draw(prof)
text_center(d, 640, "OTRO SERVER", font(64), WHITE, 800)
prof_rgb = Image.new("RGB", prof.size, BG2)
prof_rgb.paste(prof, mask=prof.split()[3])
prof_rgb.save(ROOT / "profile" / "profile-800.png")
print("profile", (ROOT / "profile" / "profile-800.png").stat().st_size)

# ---- 2. BANNER 2560x1440 ----
W, H = 2560, 1440
ban = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(ban, "RGBA")
# reticula sutil cada 128px
for x in range(0, W, 128):
    d.line([(x, 0), (x, H)], fill=(20, 27, 20), width=2)
for y in range(0, H, 128):
    d.line([(0, y), (W, y)], fill=(20, 27, 20), width=2)
# watermarks laterales (logo grande tenue)
wm = logo.resize((logo.width * 8, logo.height * 8), Image.NEAREST)  # 512x464
wm_alpha = wm.copy()
a = wm_alpha.split()[3].point(lambda v: int(v * 0.16))
wm_alpha.putalpha(a)
ban.paste(Image.new("RGB", wm_alpha.size, BG), (60, H - wm_alpha.height - 80))
ban.paste(Image.new("RGB", wm_alpha.size, BG), (0, 0), wm_alpha)  # placeholder wiring below
# recomponer con alpha real:
ban = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(ban, "RGBA")
for x in range(0, W, 128):
    d.line([(x, 0), (x, H)], fill=(20, 27, 20), width=2)
for y in range(0, H, 128):
    d.line([(0, y), (W, y)], fill=(20, 27, 20), width=2)
layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
layer.alpha_composite(wm_alpha, (60, H - wm_alpha.height - 80))
layer.alpha_composite(wm_alpha, (W - wm_alpha.width - 60, 80))
ban = Image.alpha_composite(ban.convert("RGBA"), layer).convert("RGB")
d = ImageDraw.Draw(ban)
# logo central arriba de la zona segura
cl = logo.resize((logo.width * 4, logo.height * 4), Image.NEAREST)  # 256x232
ban.paste(cl, (int((W - cl.width) / 2), 300), cl)
# zona segura 1235x338 centrada: x 662..1897, y 541..879
# texto critico dentro:
text_center(d, 590, "OTRO SERVER", font(150), WHITE, W)
text_center(d, 760, "DE MINECRAFT  ·  JAVA + BEDROCK", font(56), GREEN, W)
text_center(d, 850, "Supervivencia  ·  Creativo  ·  Recopilaciones", font(44), MUTED, W)
out_banner = ROOT / "banner" / "banner-2560x1440.png"
ban.save(out_banner)
print("banner", out_banner.stat().st_size)
# guia de recorte: mini previsualizaciones
for name, box in [("tv", (0, 0, W, H)), ("desktop", (0, 240, W, 1200)), ("mobile", (662, 541, 1897, 879))]:
    crop = ban.crop(box)
    crop.thumbnail((640, 360))
    crop.save(ROOT / "banner" / f"preview-{name}.jpg", quality=82)

# ---- 3. THUMBNAILS 1280x720 ----
SERIES = {
    "recopilacion": ("RECOPILACIÓN", (159, 208, 138)),
    "gameplay": ("GAMEPLAY", (255, 196, 96)),
    "tutorial": ("TUTORIAL", (140, 200, 255)),
}
for key, (label, accent) in SERIES.items():
    t = Image.new("RGB", (1280, 720), BG)
    d = ImageDraw.Draw(t)
    d.rectangle([0, 0, 1280, 24], fill=accent)
    d.rectangle([0, 696, 1280, 720], fill=accent)
    pill_f = font(32)
    bb_pill = d.textbbox((0, 0), label, font=pill_f)
    pill_w = (bb_pill[2] - bb_pill[0]) + 56
    d.rounded_rectangle([48, 48, 48 + pill_w, 104], radius=18, fill=PANEL, outline=accent, width=3)
    d.text((48 + 28, 60), label, font=pill_f, fill=accent)
    d.text((64, 220), "TÍTULO", font=font(110), fill=WHITE)
    d.text((64, 345), "2–4 PALABRAS", font=font(110), fill=WHITE)
    d.text((64, 520), "Otro Server de Minecraft", font=font(44), fill=MUTED)
    # watermark pequeño y sutil: bloque a 2x, 40% opacidad, esquina inferior derecha
    lg = logo.resize((logo.width * 2, logo.height * 2), Image.NEAREST)  # 128x116
    lg_alpha = lg.copy()
    lg_alpha.putalpha(lg_alpha.split()[3].point(lambda v: int(v * 0.40)))
    t_rgba = t.convert("RGBA")
    t_rgba.alpha_composite(lg_alpha, (1280 - lg_alpha.width - 48, 720 - lg_alpha.height - 48))
    t = t_rgba.convert("RGB")
    t.save(ROOT / "thumbnails" / f"thumb-{key}-1280x720.png")
    print(key, (ROOT / "thumbnails" / f"thumb-{key}-1280x720.png").stat().st_size)
# ejemplo export <2MB
shutil.copy(ROOT / "thumbnails" / "thumb-recopilacion-1280x720.png",
            ROOT / "thumbnails" / "ejemplo-recopilacion.png")
print("done")
