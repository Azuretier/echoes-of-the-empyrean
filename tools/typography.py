"""Build the portable UI subsets and bespoke title emblem.
Uses the OFL fonts listed in licenses/ (sources below).
python -m pip install fonttools brotli
"""
from pathlib import Path
from urllib.request import urlretrieve
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools import subset
import math,re
import logging
logging.getLogger('fontTools').setLevel(logging.ERROR)
root=Path(__file__).resolve().parent.parent
where=root/'src/art'
cache=root/'tools/fonts'
cache.mkdir(exist_ok=True)
def get(which,src):
    f=cache/src
    if not f.is_file():
        urlretrieve('https://raw.githubusercontent.com/google/fonts/main/ofl/'+which+'/'+src,f)
    return f
body=get('zenoldmincho','ZenOldMincho-SemiBold.ttf')
latin=get('cinzel','Cinzel%5Bwght%5D.ttf')
text=''.join(chr(c) for c in range(32,127))
text+=''.join(chr(c) for c in range(0x3000,0x3100))
text+='天穹の残響 星騎士 夢 白環の参道 リュシア 神殿 雲海 旅を始める 装備 操作方法 音量 読み込み中 続きから 環境設定 旅立ち 黎明 翼 顔 髪 肌 瞳 素材 時間 設定保存 星装の間 戻る 主人公 選択 時計 音満 色 光 庭 フォトモード 明 月 夜光 朝焼け 白昼 翼 顔 拡大 全身 視点 正面 表情 創造 スキル 装飾 移動 終了 休憩 貴重品 風 波 夢 空 戦士 召喚 探索 撮影 上昇 下降 水 操作説明 開始 決定 隠す 表示 変更 再開 完了 鐘楼 残音 黒紺 白銀 金色 消去 未入手 物語 空鳴り 所持品 初期化 日 フルスクリーン 画面 探す 選ぶ 新たに 記録 セーブ進行 高 中 低 水 風 歌 原点 初期 記憶 立ち姿 解放 色 肌 運命 自由 角度 数値 文字 確認 経験値 送信 手動 ×＋－→↓←↑！／？：・「」『』【】％０１２３４５６７８９｜…—'
for p in [*root.glob('src/**/*.ts'), *root.glob('src/**/*.css'),root/'index.html',root/'measure.html']:
    text+=p.read_text(encoding='utf-8')
for path,output,subsetChars in [(body,'Kaname.woff2',set(text)),(latin,'Orbis.woff2',{chr(i) for i in range(32,256)})]:
    font=TTFont(path,recalcTimestamp=False)
    opts=subset.Options()
    opts.name_IDs=['*']
    opts.ignore_missing_glyphs=True
    opts.layout_features=['kern','liga','mark','mkmk','ccmp']
    gen=subset.Subsetter(options=opts)
    gen.populate(text=''.join(sorted(subsetChars)))
    gen.subset(font)
    family=output.split('.')[0]+' Empyrean'
    for rec in list(font['name'].names):
        if rec.nameID in (1,3,4,6,16):
            val=family if rec.nameID!=6 else family.replace(' ','')
            rec.string=val.encode(rec.getEncoding())
    font.flavor='woff2'
    font.save(where/output)
    print(output,(where/output).stat().st_size)
f=TTFont(body)
cmap=f.getBestCmap()
font=f.getGlyphSet()
svg=['''<svg viewBox="0 0 960 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="天穹の残響">
<defs>
<linearGradient id="blade" x2="0" y1="1" y2="0">
<stop stop-color="#fbf4db"/><stop offset=".27" stop-color="#fffef7"/><stop offset=".61" stop-color="#fff5d9"/><stop offset=".83" stop-color="#efc985"/><stop offset="1" stop-color="#edcc90"/>
</linearGradient>
<linearGradient id="gild" x2="0" y2="1">
<stop stop-color="#d69a51"/><stop offset=".27" stop-color="#ffebbb"/><stop offset=".77" stop-color="#e6b266"/><stop offset="1" stop-color="#c3863d"/>
</linearGradient>
<linearGradient id="chisel" x2="1" y2="1"><stop stop-color="#fffce7"/><stop offset=".57" stop-color="#fce6ad"/><stop offset="1" stop-color="#e8b261"/></linearGradient>
<radialGradient id="ring"><stop stop-color="#fec765" stop-opacity=".28"/><stop offset="1" stop-color="#ffd989" stop-opacity="0"/></radialGradient>
<path id="flare" d="M0 -37Q2 -5 6 -4L24 0 6 4Q2 5 0 37Q-2 5 -6 4L-24 0 -6 -4Q-2 -5 0 -37Z"/>
<g id="plume"><path d="M-8 5C-58 6 -62 -47 -131 -54C-76 -60 -75 -31 -44 -31C-72 -36 -75 -48 -84 -57C-50 -42 -57 -44 -39 -37C-16 -29 -22 -4 -8 5Z"/>
<path d="M-11 10C-65 11 -58 -26 -101 -39C-50 -34 -50 1 -11 10ZM-24 12C-67 14 -66 -6 -86 -15C-52 -10 -68 1 -24 12Z"/>
<path d="M-34 17C-86 14 -124 -17 -225 -6Q-122 -14 -51 14Z" opacity=".8"/></g>
</defs>
<g transform="translate(480 84)">
<circle r="88" fill="url(#ring)"/>
<g stroke="#f3c77f" fill="none"><circle r="54" opacity=".48" stroke-width="1.6" stroke-dasharray="20 3 2 5"/><circle r="45" opacity=".64"/>
<path d="M-90 -1Q-36 -9 0 -36Q36 -9 90 -1M-29 -75C-77 -43 -104 44 -69 96M29 -75C77 -43 104 44 69 96" stroke-width=".87"/>
<path d="M-244 -4H-94M244 -4H94" stroke-width="1.25"/>
</g>
<g fill="url(#gild)"><use href="#plume"/><use href="#plume" transform="scale(-1 1)"/>
<path d="M-26 -26A37 37 0 1 0 26 -26A34 34 0 1 1 -26 -26M-13 -12L0 -72 13 -12 49 0 13 11 0 50 -13 11 -49 0Z" fill-rule="evenodd"/></g>
<path d="M0 -59L7 -8 36 0 7 6 0 38 -7 6 -36 0 -7 -8Z" fill="#1c4663"/>
<use href="#flare" fill="#fff9dd" transform="scale(.93 1.28)"/>
<g fill="#ffe4a4"><use href="#flare" transform="translate(0,-75) scale(.19)"/>
<use href="#flare" transform="translate(-202,-4) scale(.32)"/><use href="#flare" transform="translate(202,-4) scale(.32)"/>
<use href="#flare" transform="translate(129,-49) scale(.17)"/><use href="#flare" transform="translate(-129,-49) scale(.17)"/>
<use href="#flare" transform="translate(0,62) scale(.27)"/></g>
</g>''']
for ch,cx,cy,w,h in [('天',133,209,176,166),('穹',324,207,174,177),('の',479,216,97,85),('残',638,211,178,169),('響',828,202,178,184)]:
    name=cmap[ord(ch)]
    pen=SVGPathPen(font);font[name].draw(pen)
    bounds=BoundsPen(font); font[name].draw(bounds)
    x,y,u,v=bounds.bounds
    sx=w/(u-x); sy=h/(v-y)
    svg.append(f'<path fill="url(#blade)" stroke="#fff7dc" stroke-width=".94" transform="translate({cx-w*.5-x*sx:.3f} {cy+h*.5+y*sy:.3f}) scale({sx:.5f} {-sy:.5f})" d="{pen.getCommands()}"/>')
svg.append('''<g stroke="#f0cc8c" fill="none" stroke-width="1.45">
<path d="M39 143Q153 157 213 150M53 302Q269 341 431 308M920 309Q767 333 567 312"/>
<path d="M433 300L480 320 527 300M431 304L480 328 529 304" opacity=".64"/></g>
<g fill="#ffe0a2"><use href="#flare" transform="translate(480 317) scale(.5 .78)"/>
<use href="#flare" transform="translate(129 311) scale(.37)"/>
<use href="#flare" transform="translate(765 318) scale(.27)"/></g>
</svg>''')
(where/'emblem.svg').write_text(''.join(svg),encoding='utf-8')

