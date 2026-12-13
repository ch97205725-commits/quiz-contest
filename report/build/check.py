import pymupdf, sys
from PIL import Image
doc = pymupdf.open(sys.argv[1])
W,H = doc[0].rect.width, doc[0].rect.height
print('pages', len(doc), 'size', round(W), round(H))
bad = 0
for i, pg in enumerate(doc):
    t = pg.get_text()
    if '\ufffd' in t or '□' in t: print('broken glyph p', i+1); bad += 1
    for b in pg.get_text('blocks'):
        x0,y0,x1,y1 = b[:4]
        if x1 > W - 15 or x0 < 15: print('near edge p', i+1, [round(v) for v in (x0,y0,x1,y1)], b[4][:40].replace('\n',' ')); bad += 1
    # page number text
    words = pg.get_text('words')
    top = [w[4] for w in words if w[1] < 50]
    bot = [w[4] for w in words if w[3] > H - 50]
    print(i+1, 'top', top[:3], 'bottom', bot[:3], 'imgs', len(pg.get_images()))
fonts = set()
for pg in doc:
    for f in pg.get_fonts(): fonts.add(f[3])
print('fonts', fonts, 'issues', bad)
# contact sheets
pix = [doc[i].get_pixmap(dpi=40) for i in range(len(doc))]
ims = [Image.frombytes('RGB', (p.width, p.height), p.samples) for p in pix]
w, h = ims[0].size
per = 12
for s in range(0, len(ims), per):
    sheet = Image.new('RGB', (w*6+50, h*2+20), 'gray')
    for k, im in enumerate(ims[s:s+per]):
        sheet.paste(im, ((k%6)*(w+8)+5, (k//6)*(h+8)+5))
    sheet.save(f'sheet-{s//per+1}.png')
