"""Validate the local font, or pass a directory of Noto Sans SC variable WOFF2 files to rebuild."""
import string
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from fontTools.ttLib import TTFont
from fontTools import merge, subset
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
paths = [root/'index.html', *(root/'src').rglob('*.ts'), *(root/'src').rglob('*.css')]
needed = {ord(c) for p in paths for c in p.read_text() if c.isprintable() or c=='　'}
needed.update(map(ord, string.ascii_letters + string.digits + ' ,.-+'))
out = root/'src/ui/jungle.woff2'

def check(font):
    cmap = font.getBestCmap()
    missing = [chr(cp) for cp in sorted(needed) if cmap.get(cp, '.notdef') == '.notdef']
    print('Sources', len(paths), 'required', len(needed), 'missing', len(missing), ''.join(missing))
    if missing:
        raise SystemExit(1)

if len(sys.argv) == 2:
    with TemporaryDirectory() as tmp:
        remaining, parts = needed.copy(), []
        for path in sorted(Path(sys.argv[1]).glob('*.woff2')):
            face = TTFont(path)
            points = remaining.intersection(face.getBestCmap())
            if not points:
                continue
            remaining.difference_update(points)
            cut = subset.Subsetter()
            cut.populate(unicodes=points)
            cut.subset(face)
            instantiateVariableFont(face, {'wght':660}, inplace=True)
            for table in ['BASE','vhea','vmtx','GPOS','GSUB','GDEF','STAT']:
                if table in face:
                    del face[table]
            face.flavor = None
            parts.append(str(Path(tmp)/f'{len(parts)}.ttf'))
            face.save(parts[-1])
        font = merge.Merger().merge(parts)
        check(font)
        font.flavor = 'woff2'
        font.save(out)
check(TTFont(out))
