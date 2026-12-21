"""Normalize existing authored portraits, without repainting faces.

Run independently of the older full art generators. Immutable input copies make
repeated runs safe. Keep only the main connected silhouette (8 neighbours).
"""
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/visual-source/portrait-originals'
OUT = ROOT / 'demo/art'


def silhouette(im):
    alpha = im.getchannel('A')
    remaining = {(x, y) for y in range(im.height) for x in range(im.width)
                 if alpha.getpixel((x, y)) >= 200}
    largest = set()
    while remaining:
        seed = remaining.pop()
        group = {seed}
        queue = deque([seed])
        while queue:
            x, y = queue.popleft()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1),
                           (1, 1), (-1, -1), (1, -1), (-1, 1)):
                point = x + dx, y + dy
                if point in remaining:
                    remaining.remove(point)
                    group.add(point)
                    queue.append(point)
        if len(group) > len(largest):
            largest = group
    mask = Image.new('L', im.size)
    for point in largest:
        mask.putpixel(point, 255)
    im.putalpha(mask)
    return im


paths = sorted(SOURCE.glob('*.png'))
review = Image.new('RGB', (8 * 144, ((len(paths) + 7) // 8) * 148), '#425454')
labels = ImageDraw.Draw(review)
for index, path in enumerate(paths):
    im = silhouette(Image.open(path).convert('RGBA'))
    box = im.getbbox()
    # One transform per hero family retains the authored eye/neck relationship.
    # NPC inputs had stray pixels affecting their original crop, so fit their
    # cleaned silhouette to the same head envelope instead.
    if path.stem.startswith(('grisha-', 'masha-')):
        # Eye-line landmarks, including closed eyes, rather than the top of
        # an anger symbol or changing fringe. Expressions keep a fixed anchor.
        hero, emotion = path.stem.split('-', 1)
        eyes = {
            'grisha': {'happy': 83, 'calm': 83, 'blush': 82,
                       'angry': 77, 'annoyed': 80, 'surprised': 75},
            'masha': {'happy': 83, 'calm': 81, 'blush': 82,
                      'angry': 79, 'annoyed': 79, 'surprised': 78},
        }
        x = 4 if hero == 'grisha' and emotion == 'angry' else 0
        y = 78 - eyes[hero].get(emotion, 79 if hero == 'masha' else 78)
    else:
        scale = min(112 / (box[2] - box[0]), 118 / (box[3] - box[1]))
        im = im.crop(box)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.NEAREST)
        x, y = (128 - im.width) // 2, 6
    canvas = Image.new('RGBA', (128, 128))
    canvas.alpha_composite(im, (x, y))
    canvas.save(OUT / path.name, optimize=True)
    px, py = index % 8 * 144 + 8, index // 8 * 148
    review.paste(canvas, (px, py), canvas)
    labels.text((px, py + 130), path.stem, fill='#fff4d2')
review.save(ROOT / 'qa/neva-polish/portraits-after.png')
