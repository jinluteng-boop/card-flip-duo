from pathlib import Path
from fontTools.ttLib import TTCollection
from fontTools import subset

root = Path(__file__).resolve().parents[1]
text = ''.join(p.read_text() for p in root.rglob('*') if p.suffix in ('.js', '.html'))
text += ''.join(chr(c) for c in range(32, 127))
font = TTCollection('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc').fonts[2]
options = subset.Options()
options.layout_features = ['*']
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
font.save(str(root / 'assets/squishy-sans.ttf'))
print('Bundled portrait font:', (root / 'assets/squishy-sans.ttf').stat().st_size, 'bytes')
