# 使い方: python3 subset_fonts.py <index.html> <書体の元フォルダ> <出力フォルダ>
# index.html に出てくる字＋かな＋英数字だけを残した woff2 を作る。文を直したら、もう一度走らせる。
import sys,os
from fontTools import subset
from fontTools.ttLib import TTFont
html,src,out=sys.argv[1:4]
text=open(html,encoding='utf-8').read()
chars=set(text)|{chr(c) for c in range(0x20,0x7f)}|{chr(c) for c in range(0x3000,0x3100)}|{chr(c) for c in range(0xff00,0xff66)}|set('―—…‥“”‘’·×※◀▶♪々〆〇')
chars={c for c in chars if ord(c)>=0x20}
jobs=[('KaiseiDecol_400Regular.ttf','KaiseiDecol-Regular.woff2'),('KaiseiDecol_700Bold.ttf','KaiseiDecol-Bold.woff2'),('KiwiMaru_500Medium.ttf','KiwiMaru-Medium.woff2'),('LXGWWenKai-Regular.ttf','HanaseKai-Regular.woff2'),('LXGWWenKai-Medium.ttf','HanaseKai-Medium.woff2')]
for s,o in jobs:
    p=[os.path.join(d,s) for d,_,fs in os.walk(src) if s in fs][0]
    f=TTFont(p); cmap=f.getBestCmap()
    miss=sorted(c for c in chars if ord(c) not in cmap and c.strip())
    opt=subset.Options(); opt.flavor='woff2'; opt.layout_features=['*']; opt.name_IDs=['*']; opt.notdef_outline=True
    sb=subset.Subsetter(opt); sb.populate(unicodes=[ord(c) for c in chars]); sb.subset(f)
    f.flavor='woff2'; f.save(os.path.join(out,o))
    print(o,os.path.getsize(os.path.join(out,o)),'無い字:',''.join(miss)[:200])
