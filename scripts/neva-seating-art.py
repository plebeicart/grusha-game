"""Restore detailed, existing raster assets without rebuilding maps."""
from pathlib import Path
from shutil import copyfile
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1]
source = root / 'assets/visual-source'
out = root / 'demo/art'

# Preserve the approved detailed story composition in its native atlas slot.
crew = Image.open(source / 'boat-story-isometric.png').convert('RGBA')
pixels = crew.load()
for y in range(crew.height):
    for x in range(crew.width):
        r, g, b, alpha = pixels[x, y]
        if alpha < 220 or (r > 180 and r > g * 1.7 and r > b * 1.7):
            pixels[x, y] = (0, 0, 0, 0)
crew.putalpha(crew.getchannel('A').filter(ImageFilter.MinFilter(3)))
crew = crew.crop(crew.getbbox()).resize((984, 488), Image.Resampling.NEAREST)
crew.save(out / 'voyage-crew.png', optimize=True)

# Previously generated detailed overhead variant, with Grisha at the wheel.
waves = Image.open(source / 'boat-waves-seated.png').convert('RGBA')
waves.putalpha(waves.getchannel('A').point(lambda a: 255 if a > 220 else 0))
waves = waves.crop(waves.getbbox())
waves.thumbnail((240, 520), Image.Resampling.NEAREST)
waves.save(out / 'boat-top0.png', optimize=True)

for name in ('father', 'mother'):
    copyfile(source / 'parent-sprite-base' / (name + '.png'), out / (name + '.png'))
