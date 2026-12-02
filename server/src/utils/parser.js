const XLSX = require('xlsx');
const { parse } = require('csv-parse/sync');
const docxTables = require('./docx');
const xlsxImages = require('./xlsxImages');
const AdmZip = require('adm-zip');
const guessCategory = require('./category');
const { categoryFromFileName, CATEGORIES } = guessCategory;

const norm = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Đoán trường dữ liệu từ TÊN CỘT, chấp nhận nhiều cách đặt tên (Anh/Việt, có số thứ tự "(1)", viết liền/cách...).
// Ví dụ: "English term", "Term (EN)", "(3) Vietnamese translation", "Thuật ngữ (VI)", "Phiên âm", "Định nghĩa tiếng Việt", "Ví dụ".
function fieldOf(header) {
  const h = norm(String(header ?? '').replace(/^\s*\(?\d+[).]\s*/, ''));
  if (!h || h === 'stt' || h === 'no') return null;
  if (/ipa|phiênâm|pronunciation/.test(h)) return 'ipa';
  if (/geogebra/.test(h)) return 'geogebra_url';
  if (/category|danhmục/.test(h)) return 'category';
  if (/example|vídụ/.test(h)) return 'example';
  if (/definition|địnhnghĩa|giảithích/.test(h)) return /(viet|việt|vi$|địnhnghĩa|giảithích)/.test(h) && !/(english|en$|anh)/.test(h) ? 'definition_vi' : 'definition_en';
  if (/english|^term$|^termen$|^word$|thuậtngữen|thuậtngữtiếnganh|từtiếnganh/.test(h)) return 'english_term';
  if (/viet|việt|termvi|thuậtngữ|nghĩa|meaning|translation/.test(h)) return 'vietnamese_meaning';
  return null;
}

// Đổi link mathjax-viewer (có trong file Word) về công thức $...$ để hiển thị bằng KaTeX.
const URL_RE = /https:\/\/saxarona\.github\.io\/mathjax-viewer\/\?input=([A-Za-z0-9%\-_.~'()*!]+)/g;
const clean = (v) => String(v ?? '').replace(/\u00a0/g, ' ')
  .replace(URL_RE, (_, enc) => { try { return '$' + decodeURIComponent(enc) + '$'; } catch { return ''; } }).trim();

const isHeader = (row) => {
  const f = row.map((c) => fieldOf(c));
  return f.includes('english_term') && f.includes('vietnamese_meaning') ? f : null;
};

// Duyệt mảng-các-dòng: tự tìm dòng tiêu đề (kể cả tiêu đề lặp lại theo từng "Bài"), bỏ qua dòng tiêu đề mục.
function fromRows(rows, fileCat) {
  const out = []; let cols = null;
  for (const row of rows) {
    const h = isHeader(row);
    if (h) { cols = h; continue; }
    if (!cols) continue;
    const rec = {};
    cols.forEach((f, i) => { if (f && rec[f] === undefined) rec[f] = clean(row[i]); });
    if (rec.english_term && rec.vietnamese_meaning) out.push(finish(rec, fileCat));
  }
  return out;
}

// Thứ tự ưu tiên danh mục: (1) chọn tay lúc upload / theo tên file  (2) cột Category trong file  (3) đoán theo từ khóa
// Công thức LaTeX viết trần (vd. \frac{1}{2}x, không có dấu $) trong ô ngắn thì được bọc lại thành $...$
const bareTex = (s) => (/\\[a-zA-Z]{2,}/.test(s) && !/\$|\\\(|\\\[/.test(s) && s.length <= 80 ? `$${s}$` : s);

function finish(rec, fileCat) {
  for (const f of ['english_term', 'vietnamese_meaning', 'definition_en', 'definition_vi', 'example']) if (rec[f]) rec[f] = bareTex(rec[f]);
  rec.english_term = rec.english_term.replace(/\.$/, '');
  rec.category = fileCat
    || CATEGORIES.find((c) => c.toLowerCase() === (rec.category || '').toLowerCase())
    || guessCategory(rec.english_term + ' ' + rec.vietnamese_meaning);
  return rec;
}

module.exports = function parseFile(file, overrideCategory, warnings = []) {
  const name = file.originalname || '';
  const ext = name.split('.').pop().toLowerCase();
  const fileCat = CATEGORIES.includes(overrideCategory) ? overrideCategory : categoryFromFileName(name);
  if (ext === 'json') {
    const data = JSON.parse(file.buffer.toString('utf8'));
    const arr = Array.isArray(data) ? data : data.terms || [];
    return arr.map((o) => {
      const rec = {}; Object.keys(o).forEach((k) => { const f = fieldOf(k); if (f) rec[f] = clean(o[k]); });
      return rec.english_term && rec.vietnamese_meaning ? finish(rec, fileCat) : null;
    }).filter(Boolean);
  }
  if (ext === 'csv') {
    const rows = parse(file.buffer.toString('utf8').replace(/^\uFEFF/, ''), { relax_column_count: true, skip_empty_lines: true });
    return fromRows(rows, fileCat);
  }
  if (ext === 'xlsx' || ext === 'xls') {
    const wb = XLSX.read(file.buffer, { type: 'buffer' });
    let imgs = {};
    if (ext === 'xlsx') { try { imgs = xlsxImages(new AdmZip(file.buffer), wb.SheetNames, warnings); } catch { /* không đọc được ảnh: vẫn nhập phần chữ */ } }
    return wb.SheetNames.flatMap((n) => {
      const ws = wb.Sheets[n], rg = XLSX.utils.decode_range(ws['!ref'] || 'A1');
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      (imgs[n] || new Map()).forEach((tok, key) => {            // gắn ảnh vào đúng ô
        const [r, c] = key.split(',').map(Number), row = rows[r - rg.s.r];
        if (row) row[c - rg.s.c] = String(row[c - rg.s.c] ?? '') + tok;
      });
      return fromRows(rows, fileCat);
    });
  }
  if (ext === 'docx') return docxTables(file.buffer, warnings).flatMap((rows) => fromRows(rows, fileCat)); // mọi bảng trong file Word
  throw new Error('Chỉ hỗ trợ .docx, .xlsx, .csv, .json');
};
