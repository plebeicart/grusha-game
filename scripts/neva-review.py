"""Rasterize diagnostic Canvas command captures with Cairo, without a browser.

NEVA_CAPTURE=1 node tests/neva-story.test.js
python3 scripts/neva-review.py
These images check composition only, not browser DOM, CSS, input or layout.
"""
import json
import re
from pathlib import Path
import cairo
from PIL import ImageColor

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'qa/neva-polish'
cache = {}


def colour(value):
    if value.startswith('rgba'):
        parts = re.findall(r'[\d.]+', value)
        return *[float(p) / 255 for p in parts[:3]], float(parts[3])
    return tuple(c / 255 for c in ImageColor.getcolor(value, 'RGBA'))


def render(data):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, data['width'], data['height'])
    ctx = cairo.Context(surface)
    props = {'globalAlpha': 1, 'fillStyle': '#000000', 'strokeStyle': '#000000',
             'lineWidth': 1, 'font': '16px monospace', 'textAlign': 'start'}
    stack = []

    def source(stroke=False):
        r, g, b, a = colour(props['strokeStyle' if stroke else 'fillStyle'])
        ctx.set_source_rgba(r, g, b, a * props['globalAlpha'])
        ctx.set_line_width(props['lineWidth'])

    for op, *args in data['commands']:
        if op == 'property':
            props[args[0]] = args[1]
        elif op == 'setTransform':
            ctx.set_matrix(cairo.Matrix(*args))
        elif op == 'save':
            ctx.save()
            stack.append(props.copy())
        elif op == 'restore':
            ctx.restore()
            props = stack.pop()
        elif op == 'drawImage':
            image, *rect = args
            if 'src' in image:
                path = image['src']
                if path not in cache:
                    cache[path] = cairo.ImageSurface.create_from_png(str(ROOT / path))
                src = cache[path]
            else:
                src = render(image)
            iw, ih = src.get_width(), src.get_height()
            if len(rect) == 2:
                dx, dy = rect
                sx, sy, sw, sh, dw, dh = 0, 0, iw, ih, iw, ih
            elif len(rect) == 4:
                dx, dy, dw, dh = rect
                sx, sy, sw, sh = 0, 0, iw, ih
            else:
                sx, sy, sw, sh, dx, dy, dw, dh = rect
            ctx.save()
            ctx.rectangle(dx, dy, dw, dh)
            ctx.clip()
            ctx.translate(dx, dy)
            ctx.scale(dw / sw, dh / sh)
            ctx.set_source_surface(src, -sx, -sy)
            ctx.get_source().set_filter(cairo.FILTER_NEAREST)
            ctx.paint_with_alpha(props['globalAlpha'])
            ctx.restore()
        elif op in ['fillRect', 'strokeRect', 'clearRect']:
            ctx.new_path()
            ctx.rectangle(*args)
            if op == 'clearRect':
                ctx.save()
                ctx.set_operator(cairo.OPERATOR_CLEAR)
                ctx.fill()
                ctx.restore()
            else:
                source(op == 'strokeRect')
                ctx.stroke() if op == 'strokeRect' else ctx.fill()
        elif op == 'ellipse':
            x, y, rx, ry, angle, start, end = args[:7]
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(angle)
            ctx.scale(rx, ry)
            ctx.arc(0, 0, 1, start, end)
            ctx.restore()
        elif op == 'arc':
            ctx.arc(*args[:5])
        elif op == 'fillText':
            text, x, y = args
            ctx.select_font_face('monospace')
            ctx.set_font_size(float(re.search(r'([\d.]+)px', props['font'])[1]))
            width = ctx.text_extents(text).x_advance
            if props['textAlign'] == 'center':
                x -= width / 2
            source()
            ctx.move_to(x, y)
            ctx.show_text(text)
        elif op in ['fill', 'stroke']:
            source(op == 'stroke')
            ctx.stroke() if op == 'stroke' else ctx.fill()
        else:
            method = {'translate': 'translate', 'scale': 'scale', 'rotate': 'rotate',
                      'beginPath': 'new_path', 'moveTo': 'move_to', 'lineTo': 'line_to',
                      'bezierCurveTo': 'curve_to', 'rect': 'rectangle', 'clip': 'clip',
                      'closePath': 'close_path'}.get(op)
            if method:
                getattr(ctx, method)(*args)
            else:
                raise ValueError(f'Unsupported Canvas operation: {op}')
    return surface


for path in sorted(Path('/tmp').glob('neva-*-canvas.json')):
    target = OUT / (path.stem.replace('-canvas', '-diagnostic') + '.png')
    render(json.loads(path.read_text())).write_to_png(str(target))
    print(target.relative_to(ROOT))
