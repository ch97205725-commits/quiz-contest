import sys, os, json, glob
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
res = {}
for f in sorted(glob.glob(os.path.join(src, 'fig-*.png'))):
    im = Image.open(f); w, h = im.size
    if w >= 800 and h / w > 1.6:
        step = int(w * 1.2); n = -(-h // step); step = -(-h // n)
        names = []
        for k in range(n):
            p = os.path.join(out, f'{os.path.basename(f)[:-4]}-{k+1}.png')
            im.crop((0, k*step, w, min(h, (k+1)*step))).save(p); names.append(p.replace('\\','/'))
        res['images/' + os.path.basename(f)] = names
json.dump(res, open(os.path.join(out, 'slices.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in res.items()})
