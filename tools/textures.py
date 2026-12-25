"""Bake reproducible tileable WebP textures with numpy, scipy and Pillow.
Run from the project root. The browser only needs the baked textures.
Normal map channels are tangent X, tangent Y, perceptual roughness.
"""
from pathlib import Path
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree

out = Path('src/art')
out.mkdir(exist_ok=True)
rng = np.random.default_rng(33165)


def grid(n):
    global u, v, size
    v, u = np.mgrid[:n, :n].astype('f') / n
    size = n


def noise(x, y=None, a=None, b=None):
    y = y or x
    return map_coordinates(rng.standard_normal((y, x), dtype='f'),
                           [(v if b is None else b)*y, (u if a is None else a)*x],
                           order=3, mode='grid-wrap')


def fbm(x, y=None, layers=6, falloff=.64):
    return sum(noise(x << i, (y or x) << i)*falloff**i for i in range(layers))


def cells(x, y, a, b):
    points = rng.random((x*y, 2)) * (x, y)
    field = cKDTree(points, boxsize=(x, y))
    d, idx = field.query(np.stack((a*x, b*y), -1), k=2)
    return (d[..., 1]-d[..., 0]).astype('f'), rng.random(len(points), dtype='f')[idx[..., 0]]


def sat(f):
    return np.clip(f, 0, 1)


def color(a, b, w):
    return np.asarray(a, 'f') + np.asarray(w, 'f')[..., None]*(np.asarray(b, 'f')-a)


def save(name, rgb, height, strength, rough):
    def write(suffix, data, quality):
        Image.fromarray(np.clip(data, 0, 255).astype('uint8')).save(
            out/(name+suffix+'.webp'), quality=quality, method=5)
    write('', rgb, 91)
    h = gaussian_filter(height.astype('f'), .74, mode='wrap')*strength
    x = np.roll(h, 1, 1)-np.roll(h, -1, 1)
    y = np.roll(h, -1, 0)-np.roll(h, 1, 0)
    length = np.sqrt(1+x*x+y*y)
    write('-nr', np.stack((127.5+127*x/length, 127.5+127*y/length, 255*sat(rough)), -1), 94)
    print(name, size, flush=True)


def bark():
    grid(1024)
    a = u+.009*fbm(7, 3)+.002*fbm(39, 12)
    b = v+.007*fbm(12, 7)
    dist, cell = cells(29, 6, a, b)
    cracks = 1-np.exp(-dist*13.)
    ridges = 1-np.exp(-dist*3.)
    fiber = noise(205, 17, a, b)+.53*noise(391, 40, a, b)
    flake = fbm(92, 37, 4, .78)
    grain = noise(900)
    plate = .32*ridges+.31*cracks+.26*cell+.078*fiber+.052*flake+.038*grain
    # Moss islands with a pale fractured lichen rim.
    damp = fbm(6, 9, 6, .79)+.25*grain
    col = color([68, 58, 52], [255, 242, 224], sat(plate+.16))
    col = color(col, [165, 191, 125], sat(damp-1.5)*.74)
    col = color(col, [212, 218, 185], sat(1-abs(damp-2.08)*4)*.45)
    save('bark', col, plate, 3.25, .94-.23*plate+.047*flake)


def floor():
    grid(1024)
    fine = fbm(118, layers=4, falloff=.87)
    soil = fbm(7, layers=7, falloff=.78)
    moss = sat(.43*fbm(4, layers=8, falloff=.82)+.11*fine+.11)
    base = color([46, 32, 25], [150, 110, 69], sat(.53+.16*soil+.11*fine))
    base = color(base, color([40, 53, 31], [111, 121, 54], sat(.53+.17*fine)), moss)
    # Scatter sticks, curled leaves and gravel in periodic coordinates.
    h = .09*soil+.046*fine+.18*moss
    for i in range(2100):
        angle = rng.random()*pi*2
        x, y = rng.integers(size, size=2)
        length = rng.uniform(4, 39) if i < 640 else rng.uniform(1, 7)
        width = length*rng.uniform(.22, .58) if i < 640 else length*rng.uniform(.6, .9)
        if i % 9 == 0:
            width = 1.15
        r = int(length+3)
        dy, dx = np.mgrid[-r:r+1, -r:r+1]
        s = (dx*cos(angle)+dy*sin(angle))/length
        t = (dy*cos(angle)-dx*sin(angle))/width+.17*np.sin(s*3)
        q = np.ix_((dy[:, 0]+y) % size, (dx[0]+x) % size)
        leaf = i < 640
        d = (s*s+abs(t)**(1.28 if leaf else 2))
        mask = sat((1-d)*width*1.25)
        tone = rng.choice([[137, 77, 36], [94, 57, 34], [161, 106, 46], [95, 89, 38], [179, 137, 72]]
                          if leaf else [[102, 93, 75], [71, 60, 45], [143, 120, 92]])
        vein = sat(1-abs(t)*width)*.35 if leaf else 0
        light = .77+.19*np.sign(t)+vein+.085*fine[q]+.08*np.sin(34*s-12*abs(t))
        base[q] = color(base[q]*(1-.47*sat(1.39-d))[..., None], tone*light[..., None], mask)
        h[q] += mask*(.19+.12*abs(t)+vein*.21)
    save('earth', base, h, 1.7, .82+.047*fine-.09*moss)


def mineral():
    grid(512)
    detail = fbm(43, layers=4)
    dist, val = cells(21, 24, u+.006*detail, v+.006*detail)
    relief = sat(dist*4)**.63
    layer = sat(fbm(4)*.64+.3)
    rgb = color([104, 81, 59], [191, 147, 94], sat(.36+detail*.16))
    rgb = color(rgb, color([48, 47, 43], [168, 150, 124], val)*(.58+.51*relief)[..., None], layer)
    save('sand', rgb, layer*relief+.052*detail, 1.65, .44+.091*detail-.17*layer)
    strata = fbm(3, 6, 7, .73)
    r = .5+.12*strata+.078*detail-.19*np.exp(-np.abs(strata)*15)
    save('rock', color([66, 67, 65], [251, 247, 227], r+.25), r, 2.11, .86-.12*r)


def crafted():
    grid(512)
    wave = v+.02*fbm(3, 5, 4)+.026*np.sin(12.56637*u+noise(5)*.5)
    grain = noise(4, 143, u, wave)
    w = .58+.13*grain+.11*noise(3, 29, u, wave)+.065*noise(55, 470)
    w += np.sin(313*wave)*.049
    save('wood', color([110, 89, 70], [255, 250, 228], w+.13), w, .98, .84-w*.24)
    scratches = Image.new('L', (size, size))
    painter = ImageDraw.Draw(scratches)
    for _ in range(290):
        x, y = rng.integers(size, size=2)
        a = rng.standard_normal()*.42+.24
        l = rng.uniform(5, 126)
        for k in [-size, 0, size]:
            for j in [-size, 0, size]:
                painter.line((x+k, y+j, x+k+l*cos(a), y+j+l*sin(a)), int(rng.uniform(51, 235)))
    wear = np.asarray(scratches)/255
    steel = noise(13, 495)*.05+fbm(8)*.047-.39*wear
    save('metal', color([121, 112, 106], [253, 251, 249], .82+steel), steel, .47,
         .35+steel*.65+.42*wear)
    grid(256)
    mid = np.exp(-np.abs(u-.5)*93)
    veins = np.exp(-abs(np.sin((v+.28*abs(u-.5)+.008*noise(6))*pi*16))*5)
    blade = .55+.4*mid+.17*veins+.038*fbm(8)+.026*noise(208)
    save('leaf', color([75, 107, 58], [254, 255, 192], blade+.15), blade, .73, .51-.14*blade)


def spray():
    # Crossed crown sprays with transparent gaps. Paint the far sprigs first.
    n = 1024
    canvas = Image.new('RGBA', (n, n))
    g = ImageDraw.Draw(canvas)
    def draw(start, angle, length, tier, light):
        x, y = start
        end = x+length*sin(angle), y-length*cos(angle)
        g.line((start, end), (105, 92, 47, 255), max(2, tier*3))
        for i in range(9):
            s = (-1)**i
            t = .17+i*.097
            p = x+(end[0]-x)*t, y+(end[1]-y)*t
            a = angle+s*rng.uniform(.43, 1.22)
            if tier:
                draw(p, a, length*rng.uniform(.34, .55)*(1.1-.58*t), tier-1, light+rng.uniform(-.13, .15))
            else:
                l = rng.uniform(47, 114)
                w = rng.uniform(.19, .44)*l
                tip = p[0]+l*sin(a), p[1]-l*cos(a)
                for side in [-1, 1]:
                    def edge(k):
                        f = w*side*sin(k*pi)
                        return p[0]+l*sin(a)*k+f*cos(a), p[1]-l*cos(a)*k+f*sin(a)
                    tone = np.array([198, 227, 130])*light*rng.uniform(.76, 1.22)
                    g.polygon([p, edge(.25), edge(.53), edge(.72), tip], tuple(np.clip(tone, 0, 255).astype(int)))
                g.line((p, tip), (191, 207, 109), 1)
    draw((512, 1010), .04, 817, 2, .92)
    image = canvas.resize((512, 512), Image.Resampling.LANCZOS)
    image.save(out/'spray.webp', quality=94)


if __name__ == '__main__':
    bark()
    floor()
    mineral()
    crafted()
    spray()
