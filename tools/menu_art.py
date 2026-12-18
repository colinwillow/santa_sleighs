#!/usr/bin/env python3
"""MENU ART FIT (lane C): the raw image-API results (images/feedback/menu_raw_*.webp, made by tools/menu_gen.py from
tools/menu_prompts.json + model renders by tools/menu_shot.mjs) -> the game's files at the game's sizes, + images/feedback/menu_sheet.jpg.
   python3 tools/menu_art.py          (docs/MENU_ART.md: which file replaces which)"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = lambda *a: os.path.join(root, *a)
os.makedirs(os.path.join(root, 'images/ui/heroes'), exist_ok=True)
raw = lambda n: Image.open(P('images/feedback', 'menu_raw_' + n + '.webp'))
def save(im, path, q=88, **k): im.save(P(path), quality=q, method=6, **k); print(path, im.size, im.mode)
# 1. NAME CARDS 1200 x 400 (Cyanide's images/ui/heroes/<id>.webp: RGB, 3:1)
for h in ['santa', 'elf_red', 'elf_brown']: save(raw('card_' + h).convert('RGB').resize((1200, 400), Image.LANCZOS), f'images/ui/heroes/{h}.webp', 90)
# 2. LOADERS: the wide key art (1920 x 1088 raw, cropped to 16:9), the play loader's wide Santa card + its blur, the boot loader + its blur
L = raw('loader').convert('RGB'); L = L.crop((0, 4, 1920, 1084))
blur = lambda im, w, h: im.resize((w * 4, h * 4), Image.LANCZOS).filter(ImageFilter.GaussianBlur(w * 4 / 60)).resize((w, h), Image.LANCZOS)
save(L, 'images/ui/hero_load/santa_wide.webp', 88); save(blur(L, 160, 90), 'images/ui/hero_load/santa_wide_blur.webp', 85)
B = L.resize((1600, 900), Image.LANCZOS); save(B, 'images/ui/load_santa_wide.webp', 88); save(blur(L, 48, 27), 'images/ui/load_santa_wide_blur.webp', 85)
# 3. HUD: images/ui/hud_stack_v3.webp (900 x 424 RGBA) -- only the VOLTS icon circle + label plate are taken from the repaint (COOKIES),
#    everything else (and the whole alpha) stays his pixels. The repaint is of the crop (8, 324)-(308, 424) at 5.12 x.
H = Image.open(P('images/ui/hud_stack_v3.webp')).convert('RGBA')
if not os.path.exists(P('images/feedback/menu_hud_orig.webp')): H.save(P('images/feedback/menu_hud_orig.webp'), lossless=True)
H = Image.open(P('images/feedback/menu_hud_orig.webp')).convert('RGBA')   # always from his original (re-runnable)
ox, oy, cw, ch = 8, 324, 300, 100
rp = raw('hud').convert('RGB').resize((cw, ch), Image.LANCZOS)
m = Image.new('L', (cw, ch), 0); d = ImageDraw.Draw(m)
d.ellipse([68 - 22, 48 - 22, 68 + 22, 48 + 22], fill=255); d.polygon([(110, 31), (212, 31), (203, 64), (106, 64)], fill=255)
m = m.filter(ImageFilter.GaussianBlur(1.2))
reg = H.crop((ox, oy, ox + cw, oy + ch)); rgb = Image.composite(rp, reg.convert('RGB'), m); rgb.putalpha(reg.getchannel('A'))
H.paste(rgb, (ox, oy)); save(H, 'images/ui/hud_stack_v3.webp', 92)
# 4. THE SHEET
S = Image.new('RGB', (2400, 2000), (22, 17, 34)); dr = ImageDraw.Draw(S)
for i, h in enumerate(['santa', 'elf_red', 'elf_brown']): S.paste(Image.open(P(f'images/ui/heroes/{h}.webp')).convert('RGB'), (0, i * 410))
S.paste(L.resize((1200, 675), Image.LANCZOS), (1200, 0))
hud = Image.new('RGBA', H.size, (34, 30, 52, 255)); hud.alpha_composite(H); S.paste(hud.convert('RGB').resize((1200, 565), Image.LANCZOS), (1200, 700))
S.paste(B.resize((1200, 675), Image.LANCZOS), (0, 1300)); S.paste(Image.open(P('images/ui/load_santa_wide_blur.webp')).convert('RGB').resize((600, 338), Image.NEAREST), (1200, 1300))
S.paste(Image.open(P('images/ui/hero_load/santa_wide_blur.webp')).convert('RGB').resize((600, 338), Image.NEAREST), (1800, 1300))
for x, y, t in [(10, 1240, 'name cards 1200x400: images/ui/heroes/santa | elf_red | elf_brown .webp'), (1210, 680, 'play loader images/ui/hero_load/santa_wide.webp 1920x1080'),
                (1210, 1270, 'HUD images/ui/hud_stack_v3.webp 900x424: VOLTS -> COOKIES'), (10, 1980, 'boot loader images/ui/load_santa_wide.webp 1600x900'), (1210, 1645, 'the two _blur.webp (48x27, 160x90)')]:
    try: F = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 22)
    except Exception: F = ImageFont.load_default()
    y = y - 10; w = dr.textlength(t, font=F); dr.rectangle([x - 6, y - 3, x + w + 6, y + 27], fill=(30, 15, 10)); dr.text((x, y), t, fill=(255, 255, 255), font=F)
S.save(P('images/feedback/menu_sheet.jpg'), quality=88); print('images/feedback/menu_sheet.jpg')
# 5. PORTRAIT + TITLE (lane C, the portrait pass): every slot at its own size, from the raws if present
def fitsave(src, path, w, h, q=88):
    im = src.convert('RGB'); a, b = im.size[0] / im.size[1], w / h
    if abs(a - b) > .02: im = im.crop(((im.size[0] - im.size[1] * b) / 2, 0, (im.size[0] + im.size[1] * b) / 2, im.size[1])) if a > b else im.crop((0, (im.size[1] - im.size[0] / b) / 2, im.size[0], (im.size[1] + im.size[0] / b) / 2))
    save(im.resize((w, h), Image.LANCZOS), path, q); return im
if os.path.exists(P('images/feedback/menu_raw_loader_tall.webp')):
    T = raw('loader_tall').convert('RGB')
    fitsave(T, 'images/ui/load_santa.webp', 608, 1080); save(blur(T, 48, 85), 'images/ui/load_santa_blur.webp', 85)        # the boot loader, portrait
    fitsave(T, 'images/ui/hero_load/santa.webp', 720, 1279); save(blur(T, 90, 160), 'images/ui/hero_load/santa_blur.webp', 85)   # Santa's play-loader card, portrait
    fitsave(T, 'ui/loading_bg.webp', 941, 1672); fitsave(L, 'ui/loading_bg_wide.webp', 1672, 941)                          # the old CSS loader art (was Cyanide's Cyan)
for n, path, w, h in [('title_moon_tall', 'images/title_bg_moon.webp', 941, 1672), ('title_moon_wide', 'images/title_bg_moon_wide.webp', 1672, 941), ('title_bg_tall', 'images/title_bg.webp', 941, 1672)]:
    if not os.path.exists(P('images/feedback/menu_raw_' + n + '.webp')): continue
    im = raw(n).convert('RGB')
    if n.startswith('title_moon'):   # (the MOON title is the default backdrop now and read dark behind the hero's tube) lift it: gamma opens the darks, then a touch brighter
        from PIL import ImageEnhance
        im = im.point(lambda v: int(255 * (v / 255) ** .78)); im = ImageEnhance.Brightness(im).enhance(1.08)
    fitsave(im, path, w, h, 90)   # the title backdrops: his layouts repainted snowy (the pads where they were)
