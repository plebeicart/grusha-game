"""Build only the reviewed voyage / cleaning assets; never rebuild maps.
Sources and imagegen prompts are documented in qa/neva-polish/README.md.
"""
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/visual-source'
OUT = ROOT / 'demo/art'


def cut(im, name, size=None):
    im = im.convert('RGBA')
    alpha = im.getchannel('A').point(lambda a: 255 if a > 230 else 0)
    # Generated atlas edges contain a few saturated red/yellow matte pixels.
    # They are not part of steel or olive plants. Remove only those colours.
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = im.getpixel((x, y))
            if r > 165 and (g < r * .42 or (g > 175 and b < 55)):
                alpha.putpixel((x, y), 0)
    im.putalpha(alpha.filter(ImageFilter.MinFilter(3)))
    im = im.crop(im.getbbox())
    if size:
        im.thumbnail(size, Image.Resampling.NEAREST)
    im.save(OUT / (name + '.png'), optimize=True)


for name in ['voyage-crew', 'voyage-friends']:
    cut(Image.open(SOURCE / (name + '.png')), name, (1200, 640))
atlas = Image.open(SOURCE / 'propeller-kelp.png')
w, h = atlas.size
for name, box in [
    ('propeller', (0, 0, w // 2, h // 2)),
    ('kelp0', (w // 2, 0, w, h // 2)),
    ('kelp1', (0, h // 2, w // 2, h)),
    ('kelp2', (w // 2, h // 2, w, h)),
]:
    cut(atlas.crop(box), name, (512, 640))

# The old broad bottom-row crop included glow / fragments from the side views.
# Tight source rectangles isolate the authored topside boats; bow stays up.
boats = Image.open(SOURCE / 'boats.png')
cut(boats.crop((245, 382, 525, 1008)), 'boat-top0', (220, 480))
cut(boats.crop((1010, 378, 1245, 1008)), 'boat-top1', (220, 480))

# Only reflected water below the quay. Mirrored pairs join without a bank or
# bridge being dragged through the wave course / underwater close-up.
panorama = Image.open(OUT / 'panorama.png')
strip = panorama.crop((0, 502, 1440, 576)).resize((720, 90), Image.Resampling.NEAREST)
water = Image.new('RGBA', (720, 360))
for y in range(0, 360, 90):
    water.paste(strip if y % 180 == 0 else ImageOps.flip(strip), (0, y))
water.save(OUT / 'water.png', optimize=True)

# Final parent configuration: two blue front chairs and blue rear bench.
parents = Image.open(SOURCE / 'parents-final.png').convert('RGBA')
for name, box, size in [
    ('voyage-crew', (0, 0, 1050, 505), (1200, 640)),
    ('boat0', (0, 505, 1050, 1024), (500, 250)),
    ('boat-top0', (1050, 0, 1536, 1024), (240, 520)),
]:
    im = parents.crop(box)
    im.putalpha(im.getchannel('A').point(lambda a: 255 if a > 225 else 0).filter(ImageFilter.MinFilter(3)))
    im = im.crop(im.getbbox())
    im.thumbnail(size, Image.Resampling.NEAREST)
    im.save(OUT / (name + '.png'))
Image.open(OUT / 'boat0.png').save(OUT / 'boat2.png')
wave = Image.open(SOURCE / 'wave-water.png')
wave.thumbnail((1200, 600), Image.Resampling.NEAREST)
wave.save(OUT / 'wave-water.png')
