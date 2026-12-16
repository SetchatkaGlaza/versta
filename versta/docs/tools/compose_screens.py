"""
Сборка скриншотов «Версты» для README и Kwork из «сырых» снимков Playwright.

Десктоп: снимок 1280×813 + плашка с логотипом студии в правом нижнем углу.
Телефон: три экрана 390×844 (@2x) в рамках на бежевом фоне.

Запуск:  python compose_screens.py <папка_с_сырыми_снимками> <логотип.png> <папка_вывода>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

RAW, LOGO, OUT = (Path(a) for a in sys.argv[1:4])
W, H = 1280, 813

DESKTOP = {
    '01_home': 'd_home', '02_villages': 'd_villages', '03_genplan': 'd_genplan', '04_tour': 'd_tour',
    '05_plots': 'd_plots', '06_house': 'd_house', '07_mortgage': 'd_mortgage',
    '09_admin_overview': 'a_overview', '10_admin_leads': 'a_leads', '11_admin_plots': 'a_plots',
    '12_admin_programs': 'a_programs',
    '13_lighthouse': 'x_lighthouse',  # слайд из docs/cover/src/lighthouse.html
}
PHONES = {
    '08_mobile': ('m_home', 'm_plan', 'm_filters'),
}


def badge(img):
    logo = Image.open(LOGO).convert('RGBA')
    lw = 104
    logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    pad = 10
    bw, bh = lw + pad * 2, logo.height + pad * 2
    x, y = img.width - bw - 14, img.height - bh - 14
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x, y + 3, x + bw, y + bh + 3), 10, fill=(20, 30, 40, 70))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    box = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(box).rounded_rectangle((x, y, x + bw, y + bh), 10, fill=(255, 255, 255, 235))
    img.alpha_composite(box)
    img.alpha_composite(logo, (x + pad, y + pad))
    return img


def background():
    top, bot = (244, 240, 230), (228, 222, 207)
    bg = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(bg)
    for yy in range(H):
        t = yy / (H - 1)
        d.line([(0, yy), (W, yy)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bot)) + (255,))
    return bg


def phones(names):
    img = background()
    pw, ph, gap, bez, r = 323, 700, 60, 6, 34
    x0 = (W - (pw * 3 + gap * 2)) // 2 - 70  # левее центра: справа плашка с логотипом
    y0 = (H - ph) // 2
    for i, n in enumerate(names):
        x = x0 + i * (pw + gap)
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((x - bez, y0 - bez + 14, x + pw + bez, y0 + ph + bez + 14), r + bez, fill=(30, 25, 20, 95))
        img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
        fr = Image.new('RGBA', img.size, (0, 0, 0, 0))
        ImageDraw.Draw(fr).rounded_rectangle((x - bez, y0 - bez, x + pw + bez, y0 + ph + bez), r + bez, fill=(24, 35, 28, 255))
        img.alpha_composite(fr)
        scr = Image.open(RAW / f'{n}.png').convert('RGBA')
        scr = scr.resize((pw, round(scr.height * pw / scr.width)), Image.LANCZOS).crop((0, 0, pw, ph))
        mask = Image.new('L', (pw, ph), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw - 1, ph - 1), r, fill=255)
        img.paste(scr, (x, y0), mask)
    return img


OUT.mkdir(parents=True, exist_ok=True)
for out, raw in DESKTOP.items():
    im = Image.open(RAW / f'{raw}.png').convert('RGBA').resize((W, H))
    badge(im).convert('RGB').save(OUT / f'{out}.png', optimize=True)
for out, names in PHONES.items():
    badge(phones(names)).convert('RGB').save(OUT / f'{out}.png', optimize=True)
print('ok', len(DESKTOP) + len(PHONES))
