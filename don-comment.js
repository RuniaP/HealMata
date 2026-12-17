// Dọn comment trong src/ và test/. Chạy ở thư mục gốc dự án:
//   node don-comment.js        (chỉ liệt kê, không sửa)
//   node don-comment.js --fix  (sửa file)
const fs = require('fs');
const path = require('path');
const ts = require(require.resolve('typescript', { paths: [process.cwd()] }));
const fix = process.argv.includes('--fix');

const DIRECTIVE = /eslint|@ts-|prettier|webpack|<reference|@jsx/;
const GUIDE = /quy ước|đừng|không được|cần |nên |phải |nhớ |lưu ý|giả định|đối chiếu|xem docs|để thử|todo|fixme|khi backend|hướng dẫn/i;

const walk = (d) => (!fs.existsSync(d) ? [] : fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])));
const emit = (code, file) => ts.transpileModule(code, {
  fileName: file, compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
}).outputText.replace(/\{\s*\}|\s+/g, '');

// Giữ câu đầu (cho biết code là gì), bỏ phần giải thích và hướng dẫn phía sau.
function shorten(comment) {
  if (DIRECTIVE.test(comment)) return comment;
  const block = comment.startsWith('/*');
  const body = comment.replace(/^\/\*+|\*+\/$|^\/\/+/g, '').split('\n').map((l) => l.replace(/^\s*\*\s?/, '').trim()).filter(Boolean).join(' ');
  if (/^[-=─]{3,}/.test(body)) return comment; // vạch phân khu
  const first = body.split(/(?<=[.!?])\s+/)[0];
  if (!first || GUIDE.test(first)) return '';
  if (first === body && !comment.includes('\n')) return comment; // một câu mô tả: giữ nguyên
  return block ? `/** ${first} */` : `// ${first}`;
}

let changed = 0, files = 0;
for (const file of [...walk('src'), ...walk('test')].filter((f) => /\.tsx?$/.test(f))) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const ranges = new Map();
  (function visit(n) {
    if (n.kind !== ts.SyntaxKind.JsxText) {
      for (const r of [...(ts.getLeadingCommentRanges(src, n.pos) || []), ...(ts.getTrailingCommentRanges(src, n.end) || [])]) ranges.set(r.pos, r.end);
    }
    n.getChildren(sf).forEach(visit);
  })(sf);
  let out = src, count = 0, lastLineEnd = -1;
  const edits = [];
  for (const [pos, end] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const text = src.slice(pos, end);
    // Các dòng // liền nhau: chỉ xét dòng đầu, bỏ các dòng nối tiếp.
    const continued = text.startsWith('//') && lastLineEnd >= 0 && /^\r?\n[ \t]*$/.test(src.slice(lastLineEnd, pos));
    if (text.startsWith('//')) lastLineEnd = end;
    const next = continued && !DIRECTIVE.test(text) ? '' : shorten(text);
    if (next !== text) edits.push([pos, end, next]);
  }
  for (const [pos, end, next] of edits.reverse()) {
    let a = pos, b = end;
    if (!next) {
      while (a > 0 && /[ \t{]/.test(out[a - 1])) { if (out[a - 1] === '{' && out[b] !== '}') break; if (out[a - 1] === '{') b += 1; a -= 1; }
      if ((a === 0 || out[a - 1] === '\n') && /^\r?\n/.test(out.slice(b, b + 2))) b += out[b] === '\r' ? 2 : 1;
    }
    out = out.slice(0, a) + next + out.slice(b);
    count += 1;
  }
  if (!count) continue;
  if (emit(src, file) !== emit(out, file)) { console.log('BỎ QUA (sẽ đổi code):', file); continue; }
  files += 1; changed += count;
  console.log(`${file}: ${count}`);
  if (fix) fs.writeFileSync(file, out);
}
console.log(`${fix ? 'Đã sửa' : 'Sẽ sửa'} ${changed} comment trong ${files} file.`);
