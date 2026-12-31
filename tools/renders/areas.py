"""Draws every print area (red), surface (blue) and zone (orange) over its picture, to check a new product: python areas.py writes areas.png"""
import json, os, subprocess
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.abspath(__file__)) + '/../..'
JS = "import('./src/lib/catalog.ts').then(async c => { const { pictureOf } = await import('./src/lib/surfaces.ts'); console.log(JSON.stringify(c.PRODUCTS.flatMap(p => c.sidesOf(p).map(s => [p.kind, pictureOf(p.kind, s), p.areas[s]])))) })"
items = json.loads(subprocess.run(['node', '-e', JS], cwd=R, capture_output=True, text=True, check=True).stdout)
N, F = 9, .48
sheet = Image.new('RGB', (200 * N, 200 * ((len(items) + N - 1) // N)), 'white')
for q, (kind, picture, a) in enumerate(items):
    mask, shade = (Image.open(f"{R}/public/products/{kind}-{picture['side']}-{l}-sm.webp").convert('RGBA') for l in ('mask', 'shade'))
    im = Image.new('RGBA', (480, 480), (244, 244, 245, 255))
    im.paste(Image.new('RGBA', (480, 480), '#6FB4FF'), (0, 0), mask.split()[3])
    im.alpha_composite(shade)
    if picture['flip']: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    d = ImageDraw.Draw(im)
    def box(r):
        x, y = a['cx'] + (r['x'] - a['w'] / 2) * a['scale'], a['top'] + r['y'] * a['scale']
        return [v * F for v in (x, y, x + r['w'] * a['scale'], y + r['h'] * a['scale'])]
    for z in a.get('zones', []): d.rectangle(box(z), outline='orange', width=3)
    if 'full' in a: d.rectangle(box(a['full']), outline='blue', width=4)
    (d.ellipse if a.get('round') else d.rectangle)(box({'x': 0, 'y': 0, 'w': a['w'], 'h': a['h']}), outline='red', width=4)
    sheet.paste(im.convert('RGB').resize((196, 196)), ((q % N) * 200, (q // N) * 200))
sheet.save('areas.png')
