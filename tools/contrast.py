"""Measure unedited Playwright frames. Usage: python tools/contrast.py shots"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

root = Path(sys.argv[1])


def measure(path):
    image = Image.open(path).convert('RGB')
    rgb = np.asarray(image, dtype=np.float32)
    height, width = rgb.shape[:2]
    # Central play area. Excludes header, bottom bar and side buttons.
    y = rgb @ [.2126, .7152, .0722]
    roi = y[round(.18*height):round(.78*height), round(.1*width):round(.9*width)]
    p5, p50, p95 = np.percentile(roi, [5, 50, 95])
    dark = (roi < 8).mean()*100
    clip = (roi > 247).mean()*100
    micro = np.mean(np.abs(roi-gaussian_filter(roi, 1.6)))
    row = [path.stem, f'{width}x{height}', p5, p50, p95, roi.std(), micro, dark, clip]
    print(','.join(v if isinstance(v, str) else f'{v:.2f}' for v in row), flush=True)
    assert p95-p5 > 40 and dark < 20 and clip < 10, path.name
    return y


print('shot,dimensions,p5,median,p95,std,local_detail,below8_pct,above247_pct')
ys = {p.stem: measure(p) for p in sorted(root.glob('*.jpg')) if not p.stem.endswith('-error')}
for mode in ['default', 'high', 'low']:
    name = mode+'-opening'
    if name not in ys:
        continue
    for view in ['canopy', 'river']:
        other = mode+'-'+view
        if other in ys:
            assert np.abs(ys[name]-ys[other]).mean() > 12, other
