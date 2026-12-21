"""Restore detailed, existing raster assets without rebuilding maps."""
from pathlib import Path
from shutil import copyfile
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1]
source = root / 'assets/visual-source'
out = root / 'demo/art'

# Original family illustration from the preserved December 20 atlas.
family = Image.open(source / 'parents-final.png').convert('RGBA')
crew = family.crop((0, 0, 1050, 505))
crew.putalpha(crew.getchannel('A').point(lambda a: 255 if a > 225 else 0)
              .filter(ImageFilter.MinFilter(3)))
crew = crew.crop(crew.getbbox())
crew.thumbnail((1200, 640), Image.Resampling.NEAREST)
crew.save(out / 'voyage-crew.png', optimize=True)

# Previously generated detailed overhead variant, with Grisha at the wheel.
waves = Image.open(source / 'boat-waves-seated.png').convert('RGBA')
waves.putalpha(waves.getchannel('A').point(lambda a: 255 if a > 220 else 0))
waves = waves.crop(waves.getbbox())
waves.thumbnail((240, 520), Image.Resampling.NEAREST)
waves.save(out / 'boat-top0.png', optimize=True)

for name in ('father', 'mother'):
    copyfile(source / 'parent-sprite-base' / (name + '.png'), out / (name + '.png'))
