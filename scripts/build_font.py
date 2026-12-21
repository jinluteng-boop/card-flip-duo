from pathlib import Path
from fontTools.ttLib import TTCollection
from fontTools import subset

root = Path(__file__).resolve().parents[1]
font_path = Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
if not font_path.exists():
    raise SystemExit('Noto Sans CJK Regular is required only when regenerating the bundled font.')
text = ''.join(p.read_text() for p in (root / 'src').rglob('*') if p.suffix in ('.js', '.html'))
text += ''.join(chr(c) for c in range(32, 127))
text += '0123456789蓝方橙方恐龙小猫赢张拍连翻次第回合暂停开始音乐声音胜利'
font = TTCollection(str(font_path)).fonts[2]
options = subset.Options()
options.layout_features = ['*']
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=text)
subsetter.subset(font)
font.save(str(root / 'assets/card-sans.ttf'))
print('Bundled font regenerated:', (root / 'assets/card-sans.ttf').stat().st_size, 'bytes')
