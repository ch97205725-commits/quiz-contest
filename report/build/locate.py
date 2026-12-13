"""장별 PDF에서 절 제목(## 수준)이 처음 나오는 쪽을 찾는다.
사용: python locate.py <headings.json> <out.json>
headings.json: [{"pdf": 경로, "sections": ["4.1 …", …]}, …]
제목 글자 크기(12pt 이상)인 줄 중 그 절 제목으로 시작하는 줄의 쪽(0부터)을 적는다."""
import json, sys, re
import pymupdf

def norm(s):
    return re.sub(r'\s+', '', s)

items = json.load(open(sys.argv[1], encoding='utf-8'))
out = []
for it in items:
    doc = pymupdf.open(it['pdf'])
    lines = []  # (page, text)
    for pno, pg in enumerate(doc):
        for b in pg.get_text('dict')['blocks']:
            for ln in b.get('lines', []):
                spans = ln['spans']
                if spans and max(s['size'] for s in spans) >= 12:
                    lines.append((pno, norm(''.join(s['text'] for s in spans))))
    found = []
    for sec in it['sections']:
        key = norm(sec)[:14]
        pno = next((p for p, t in lines if t.startswith(key)), None)
        if pno is None:
            raise SystemExit(f'절 제목을 PDF에서 못 찾음: {sec}')
        found.append(pno)
    out.append(found)
json.dump(out, open(sys.argv[2], 'w', encoding='utf-8'))
print('located', sum(len(f) for f in out), 'sections')
