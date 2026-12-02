// Đọc các bảng trong file .docx và GIỮ LẠI mọi dạng công thức:
//  1) công thức Word (OMML)            -> LaTeX  $...$
//  2) link mathjax-viewer (ẩn trong file) -> LaTeX  $...$   (đoạn LaTeX nằm trong phần quan hệ của file, không nằm trong chữ hiển thị)
//  3) ảnh (công thức / hình vẽ dán vào ô) -> lưu vào thư mục uploads, trong dữ liệu ghi dấu [[img:/uploads/tên.png|rộng_px]]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const { parseXml, kids, textOf, findDeep } = require('./xml');
const { math } = require('./omml');
const convertToPng = require('./imageConvert');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');
const IMG_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|emf|wmf)$/i;   // .emf/.wmf được đổi sang .png (xem imageConvert.js)
const VECTOR = /\.(emf|wmf)$/i;
const MATHJAX = /mathjax-viewer\/\?input=([^\s"]+)/;

function extract(zip, warnings) {
  const doc = parseXml(zip.readAsText('word/document.xml'));
  const rels = {};
  if (zip.getEntry('word/_rels/document.xml.rels')) {
    const walk = (n) => n.children.forEach((c) => { if (c.tag === 'Relationship') rels[c.attrs.Id] = c.attrs.Target; else walk(c); });
    walk(parseXml(zip.readAsText('word/_rels/document.xml.rels')));
  }

  const entryOf = (target) => { const t = target.replace(/^\//, ''); return zip.getEntry(t.startsWith('word/') ? t : `word/${t}`); };

  // Đổi mọi ảnh .emf/.wmf sang .png một lần (cần LibreOffice, Inkscape hoặc ImageMagick trên máy chạy backend)
  const vectors = {};
  Object.values(rels).filter((t) => VECTOR.test(t)).forEach((t) => { const e = entryOf(t); if (e) vectors[path.basename(t)] = zip.readFile(e); });
  const converted = convertToPng(vectors);
  const failed = Object.keys(converted).filter((n) => !converted[n]);
  if (failed.length) warnings.push(`${failed.length} ảnh .emf/.wmf chưa chuyển được sang .png nên bị bỏ qua. Hãy cài LibreOffice (miễn phí) trên máy chạy backend rồi upload lại.`);

  const saved = {};
  const save = (data, ext) => {
    const name = crypto.createHash('sha1').update(data).digest('hex').slice(0, 16) + ext;
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, name), data);
    return `/uploads/${name}`;
  };
  const imageUrl = (rid) => {
    const target = rels[rid];
    if (!target || !IMG_EXT.test(target)) return null;
    if (saved[rid] !== undefined) return saved[rid];
    let url = null;
    if (VECTOR.test(target)) { const png = converted[path.basename(target)]; if (png) url = save(png, '.png'); }
    else { const entry = entryOf(target); if (entry) url = save(zip.readFile(entry), path.extname(target).toLowerCase()); }
    return (saved[rid] = url);
  };

  const inline = (n) => {
    switch (n.tag) {
      case '#text': case 'w:rPr': case 'w:pPr': case 'w:instrText': case 'mc:Fallback': return '';
      case 'w:t': return textOf(n);
      case 'w:tab': case 'w:br': return ' ';
      case 'm:oMath': { const s = math(n).trim(); return s ? `$${s}$` : ''; }
      case 'w:hyperlink': {
        const m = MATHJAX.exec(rels[n.attrs['r:id']] || '');
        if (m) { try { return `$${decodeURIComponent(m[1]).trim()}$`; } catch { /* link hỏng: dùng chữ hiển thị */ } }
        return n.children.map(inline).join('');
      }
      case 'w:drawing': {
        const blip = findDeep(n, 'a:blip'), ext = findDeep(n, 'wp:extent');
        const url = blip && imageUrl(blip.attrs['r:embed']);
        const w = ext ? Math.round(Number(ext.attrs.cx) / 9525) : 0;   // EMU -> px
        return url ? `[[img:${url}${w ? `|${w}` : ''}]]` : '';
      }
      case 'w:pict': {
        const im = findDeep(n, 'v:imagedata'), url = im && imageUrl(im.attrs['r:id']);
        return url ? `[[img:${url}]]` : '';
      }
      default: return n.children.map(inline).join('');
    }
  };

  const cellText = (tc) => kids(tc, 'w:p').map((p) => inline(p)).filter((s) => s.trim()).join(' ');
  const tables = [];
  const collect = (n) => n.children.forEach((c) => { if (c.tag === 'w:tbl') tables.push(c); else collect(c); });
  collect(doc);
  return tables.map((tbl) => kids(tbl, 'w:tr').map((tr) => kids(tr, 'w:tc').map(cellText)));
}

module.exports = (buffer, warnings = []) => extract(new AdmZip(buffer), warnings);
