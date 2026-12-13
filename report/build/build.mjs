// report/report.md -> report/report.pdf
//
// 「보고서 작성 지침」(강맹규 원저, 신해웅 편집)에서 따른 것
//   3.1 표제지 항목, 3.3 쪽 번호(표제지·목차는 로마 숫자 소문자 하단 중앙, 본문은 아라비아 숫자 상단 중앙,
//   장이 시작되는 쪽은 쪽 수에 넣되 번호를 적지 않음, 번호 좌우에 구두점 없음), 3.4 목차(장·절과 쪽 번호,
//   쪽 번호는 오른쪽 끝 맞춤), 3.6 각 장은 새 쪽에서 시작, 3.8 표 번호·제목은 위, 그림 번호·제목은 아래,
//   표의 위아래는 쌍선, 3.17 A4 용지.
// 지침에 글자 크기·여백·줄 간격 규정이 없어, 본문 11pt(사용자 지시), 여백·줄 간격은 아래 css 값으로 정했다.
//
// 준비: (report/build에서) npm install, pip install pymupdf, Microsoft Edge 설치
// 실행: node report/build/build.mjs   (저장소 어디서든)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const reportDir = path.join(repo, 'report');
const outDir = path.join(here, 'out');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
const { chromium } = createRequire(path.join(repo, 'package.json'))('playwright');
const python = process.env.PYTHON || 'python';

// 세로로 긴 넓은 캡처는 PDF에서만 쪽 높이로 나눈다(원본 그림은 그대로)
execFileSync(python, [path.join(here, 'slice.py'), path.join(reportDir, 'images'), path.join(outDir, 'slices')], { stdio: 'inherit' });
const slices = JSON.parse(fs.readFileSync(path.join(outDir, 'slices', 'slices.json'), 'utf8'));

let md = fs.readFileSync(path.join(reportDir, 'report.md'), 'utf8').replace(/\r\n/g, '\n');
md = md.replace(/^<!--[\s\S]*?-->\n*/, '');

// h1 단위로 나눈다. 단독 '---'(쪽 구분 표시)는 버린다.
const parts = [];
for (const line of md.split('\n')) {
  if (line.startsWith('# ')) parts.push({ title: line.slice(2).trim(), lines: [line] });
  else if (parts.length) parts[parts.length - 1].lines.push(line);
}
for (const p of parts) {
  p.md = p.lines.filter((l) => l.trim() !== '---').join('\n').trim() + '\n';
  p.sections = p.lines.filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
}
const plain = (s) => s.replace(/`/g, '').replace(/\*\*/g, '');

const css = `
@page { size: A4; margin: 25mm 22mm 22mm 22mm; }
body { font-family: 'Malgun Gothic', '맑은 고딕', sans-serif; font-size: 11pt; line-height: 1.6; color: #111; }
h1 { font-size: 18pt; margin: 0 0 12pt; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; break-after: avoid; }
h3 { font-size: 12pt; margin: 12pt 0 4pt; break-after: avoid; }
p, li { orphans: 2; widows: 2; }
code { font-family: Consolas, 'Malgun Gothic', monospace; font-size: 9.5pt; background: #f3f3f3; padding: 0 2px; word-break: break-all; }
pre { background: #f6f6f6; border: 1px solid #ddd; padding: 6pt; white-space: pre-wrap; word-break: break-all; font-size: 9pt; line-height: 1.45; }
pre code { background: none; padding: 0; font-size: 9pt; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9.5pt; line-height: 1.45;
        border-top: 3px double #000; border-bottom: 3px double #000; }
th, td { border: 1px solid #999; padding: 3pt 4pt; vertical-align: top; word-break: break-word; }
th { background: #eee; border-bottom: 1px solid #000; word-break: keep-all; }
td code, th code { font-size: 8.8pt; }
tr { break-inside: avoid; }
.fig { break-inside: avoid; text-align: center; margin: 8pt 0 10pt; }
.fig img { max-width: 100%; max-height: 200mm; border: 1px solid #ccc; }
.fig .cap { margin-top: 4pt; font-weight: bold; font-size: 10pt; }
.fig .cap code { font-size: 9pt; }
img { max-width: 100%; }
.tabcap { break-after: avoid; margin-bottom: 2pt; }
/* 표제지 */
.title-page { padding-top: 40mm; }
.title-page .big { font-size: 22pt; font-weight: bold; text-align: center; margin-bottom: 40mm; line-height: 1.4; }
.title-page table { width: 70%; margin: 0 auto; font-size: 12pt; border: none; }
.title-page td { padding: 6pt 10pt; border: none; border-bottom: 1px solid #bbb; }
.title-page thead { display: none; }
/* 목차 */
.toc { list-style: none; padding: 0; font-size: 11pt; margin: 0; }
.toc li { display: flex; align-items: flex-end; margin: 3pt 0; line-height: 1.45; }
.toc li.ch { margin-top: 8pt; font-weight: bold; }
.toc li.sec { padding-left: 14pt; font-size: 10.5pt; }
.toc .t { max-width: 85%; }
.toc .dots { flex: 1; border-bottom: 1px dotted #555; margin: 0 6pt 5pt; min-width: 12pt; }
.toc .n { min-width: 16pt; text-align: right; }
`;

function render(mdText) {
  let html = marked.parse(mdText);
  // 그림: <p><img></p> 다음 <p><strong>그림 N. …</strong></p> 를 한 덩어리로(지침 3.8: 번호·제목은 그림 아래)
  html = html.replace(/<p>(<img [^>]+>)<\/p>\s*<p><strong>(그림 \d+\.[\s\S]*?)<\/strong><\/p>/g,
    (m, img, cap) => `<div class="fig">${img}<div class="cap">${cap}</div></div>`);
  html = html.replace(/<p>(<img [^>]+>)<\/p>/g, (m, img) => `<div class="fig">${img}</div>`);
  html = html.replace(/<div class="fig"><img src="([^"]+)" alt="([^"]*)">(<div class="cap">([\s\S]*?)<\/div>)?<\/div>/g, (m, src, alt, capDiv, cap) => {
    const pieces = slices[src];
    if (!pieces) return m;
    const n = pieces.length;
    return pieces.map((p, k) => {
      const c = k === n - 1 && cap
        ? `<div class="cap">${cap}<br><span style="font-weight:normal">(PDF에서는 세로로 긴 한 캡처를 ${n}조각으로 나눠 실었다. 원본은 <code>report/${src}</code>)</span></div>`
        : `<div class="cap" style="font-weight:normal">(${k + 1}/${n}, 다음 쪽에 이어짐)</div>`;
      return `<div class="fig"><img src="${pathToFileURL(p).href}" alt="${alt} ${k + 1}/${n}">${c}</div>`;
    }).join('');
  });
  // 표 번호·제목은 표 위, 표와 같은 쪽에
  html = html.replace(/<p><strong>(표 \d+\.[^<]*)<\/strong><\/p>/g, '<p class="tabcap"><strong>$1</strong></p>');
  return html;
}

const page = (bodyHtml) => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><base href="${pathToFileURL(reportDir + path.sep).href}"><style>${css}</style></head><body>${bodyHtml}</body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const ctx = await browser.newContext();
async function toPdf(html, name) {
  const file = path.join(outDir, name + '.html');
  fs.writeFileSync(file, html);
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => (i.onload = i.onerror = r)))); });
  const bad = await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
  if (bad.length) throw new Error('그림을 못 읽음: ' + bad.join(', '));
  const buf = await p.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true });
  fs.writeFileSync(path.join(outDir, name + '.pdf'), buf);
  await p.close();
  return buf;
}

const titlePart = parts.find((p) => p.title === '표제지');
const tocPart = parts.find((p) => p.title === '목차');
const body = parts.filter((p) => p !== titlePart && p !== tocPart);

// 1) 본문 장별 PDF
const bodyPdfs = [];
for (const [i, p] of body.entries()) {
  const name = 'body-' + String(i).padStart(2, '0');
  const buf = await toPdf(page(render(p.md)), name);
  const doc = await PDFDocument.load(buf);
  bodyPdfs.push({ ...p, doc, pages: doc.getPageCount(), pdf: path.join(outDir, name + '.pdf') });
}
let start = 1;
for (const b of bodyPdfs) { b.start = start; start += b.pages; }

// 2) 절 제목의 쪽 찾기
const hjson = path.join(outDir, 'headings.json');
const ljson = path.join(outDir, 'located.json');
fs.writeFileSync(hjson, JSON.stringify(bodyPdfs.map((b) => ({ pdf: b.pdf, sections: b.sections.map(plain) }))));
execFileSync(python, [path.join(here, 'locate.py'), hjson, ljson], { stdio: 'inherit' });
const located = JSON.parse(fs.readFileSync(ljson, 'utf8'));

// 3) 표제지
const titleRows = titlePart.md.split('\n').filter((l) => /^\|\s*[^|\s-]/.test(l));
const reportTitle = titleRows.find((l) => l.includes('보고서 제목')).split('|')[2].trim();
const titleTable = '| | |\n|---|---|\n' + titleRows.filter((l) => !l.includes('보고서 제목')).join('\n') + '\n';
const titleHtml = `<div class="title-page"><div class="big">${reportTitle}</div>${marked.parse(titleTable)}</div>`;

// 4) 목차(장·절과 쪽 번호)
const li = (cls, text, n) => `<li class="${cls}"><span class="t">${marked.parseInline(text)}</span><span class="dots"></span><span class="n">${n}</span></li>`;
const tocHtml = '<h1>목차</h1><ul class="toc">' + bodyPdfs.map((b, i) =>
  li('ch', b.title, b.start) + b.sections.map((s, k) => li('sec', s, b.start + located[i][k])).join('')).join('') + '</ul>';

const titleDoc = await PDFDocument.load(await toPdf(page(titleHtml), 'front-title'));
const tocDoc = await PDFDocument.load(await toPdf(page(tocHtml), 'front-toc'));
await browser.close();

// 5) 합치고 쪽 번호 찍기
const out = await PDFDocument.create();
const font = await out.embedFont(StandardFonts.Helvetica);
const roman = (n) => ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][n - 1];
const mm = 2.835;
async function add(doc, number) {
  const pages = await out.copyPages(doc, doc.getPageIndices());
  pages.forEach((pg, k) => {
    out.addPage(pg);
    const r = number(k);
    if (!r) return;
    const { width, height } = pg.getSize();
    const w = font.widthOfTextAtSize(r.text, 10);
    pg.drawText(r.text, { x: (width - w) / 2, y: r.top ? height - 14 * mm : 11 * mm, size: 10, font, color: rgb(0, 0, 0) });
  });
}
let fr = 0;
await add(titleDoc, () => ({ text: roman(++fr), top: false }));
await add(tocDoc, () => ({ text: roman(++fr), top: false }));
for (const b of bodyPdfs) {
  // 지침 3.3: 장이 시작되는 쪽은 쪽 수에 넣되 번호를 적지 않는다
  await add(b.doc, (k) => (k === 0 ? null : { text: String(b.start + k), top: true }));
}
out.setTitle(reportTitle);
out.setLanguage('ko-KR');
const outPath = path.join(reportDir, 'report.pdf');
fs.writeFileSync(outPath, await out.save());
console.log(JSON.stringify({
  front: fr, body: start - 1, total: out.getPageCount(),
  toc: bodyPdfs.map((b, i) => [b.title, b.start, b.sections.map((s, k) => [plain(s).slice(0, 12), b.start + located[i][k]])]),
}));
