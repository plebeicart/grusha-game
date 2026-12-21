"""Prepare the scene-specific boat and waterfront artwork. Does not rebuild maps."""
from pathlib import Path
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parents[1]
source = root / 'assets/visual-source'
out = root / 'demo/art'
im = Image.open(source / 'lahta-waterfront.png').convert('RGB')
im.resize((1440, 720), Image.Resampling.NEAREST).save(out / 'lahta-waterfront.png', optimize=True)

# Recolour the existing 9x4 sprite frames in place, preserving their outlines.
from PIL import ImageDraw, ImageOps

def parent_frame(frame, father, direction):
    p = frame.load()
    for y in range(43, 93):
        for x in range(96):
            r, g, b, a = p[x, y]
            if not a:
                continue
            skin = r > g * 1.12 and g > b * 1.08
            if skin:
                continue
            if y < 69:
                lum = (r * 3 + g * 6 + b) / 10
                if father:
                    p[x, y] = (int(lum * .69), int(lum * .85), min(255, int(lum * 1.13)), a)
                else:
                    v = min(248, int(lum * .55 + 112))
                    p[x, y] = (v, min(255, v + 2), min(255, v + 5), a)
            elif y < 88:
                lum = (r + g + b) / 3
                p[x, y] = ((int(lum * .9), int(lum * .92), int(lum * .97), a) if father
                           else (int(lum * .55), int(lum * .8), min(255, int(lum * 1.32)), a))
    d = ImageDraw.Draw(frame)
    if father:
        d.polygon([(29,20),(31,12),(37,7),(51,6),(62,11),(66,20),(61,24),(31,24)],
                  fill='#31425e', outline='#202d41')
        d.line([(33,16),(40,10),(50,9),(58,12)], fill='#667f9f', width=2)
        if direction == 0:
            d.polygon([(31,21),(62,20),(67,24),(57,27),(34,25)],fill='#425976',outline='#26344b')
        elif direction in (1, 2):
            pts = [(31,20),(20,23),(24,26),(39,25),(48,22)]
            if direction == 2:
                pts = [(95-x,y) for x,y in pts]
            d.polygon(pts,fill='#425976',outline='#26344b')
    else:
        if direction == 0:
            for x in (34, 49):
                d.rounded_rectangle((x,28,x+12,36),radius=3,outline='#352a31',width=2)
            d.line((46,31,49,31),fill='#352a31',width=2)
        elif direction in (1,2):
            x = 28 if direction == 1 else 53
            d.rounded_rectangle((x,28,x+13,36),radius=3,outline='#352a31',width=2)
        # Chestnut highlights stay within the existing hair silhouette.
        for y in range(8,44):
            for x in range(96):
                r,g,b,a = p[x,y]
                if a and r > g and g > b and max(r,g,b) < 150:
                    p[x,y] = (int(r*.79),int(g*.73),int(b*.78),a)
    return frame

for name in ('father', 'mother'):
    base = Image.open(source / 'parent-sprite-base' / (name + '.png')).convert('RGBA')
    sheet = Image.new('RGBA', base.size)
    for row in range(4):
        for col in range(9):
            frame = base.crop((col*96,row*96,(col+1)*96,(row+1)*96))
            sheet.paste(parent_frame(frame, name == 'father', row), (col*96,row*96))
    sheet.save(out / (name + '.png'), optimize=True)
