// Ảnh nằm trong ô Excel: đọc vị trí neo của ảnh (word drawing) rồi gắn dấu [[img:...]] vào đúng ô.
// Trả về { tênSheet: Map("hàng,cột" (tính từ 0) -> " [[img:/uploads/x.png]]") }
const path = require('path');
const { parseXml, textOf } = require('./xml');
const saveImage = require('./media');

const local = (t) => t.replace(/^.*:/, '');
const all = (n, name, out = []) => { n.children.forEach((c) => { if (local(c.tag) === name) out.push(c); all(c, name, out); }); return out; };

module.exports = function xlsxImages(zip, sheetNames, warnings = []) {
  const read = (n) => (zip.getEntry(n) ? zip.readAsText(n) : null);
  const out = {};
  sheetNames.forEach((name, s) => {
    const sheetRels = read(`xl/worksheets/_rels/sheet${s + 1}.xml.rels`);
    const drawing = sheetRels && /Target="[^"]*?(drawing\d+\.xml)"/.exec(sheetRels);
    const drawingXml = drawing && read(`xl/drawings/${drawing[1]}`), drawingRels = drawing && read(`xl/drawings/_rels/${drawing[1]}.rels`);
    if (!drawingXml || !drawingRels) return;
    const rels = {};
    all(parseXml(drawingRels), 'Relationship').forEach((e) => { rels[e.attrs.Id] = e.attrs.Target; });
    const map = new Map();
    const d = parseXml(drawingXml);
    [...all(d, 'twoCellAnchor'), ...all(d, 'oneCellAnchor')].forEach((a) => {
      const from = all(a, 'from')[0], blip = all(a, 'blip')[0];
      if (!from || !blip) return;
      const rid = Object.entries(blip.attrs).find(([k]) => /(^|:)embed$/.test(k));
      const target = rid && rels[rid[1]], entry = target && zip.getEntry('xl/media/' + target.split('/').pop());
      const url = entry && saveImage(zip.readFile(entry), path.extname(target), warnings);
      if (!url) return;
      const key = `${textOf(all(from, 'row')[0]).trim()},${textOf(all(from, 'col')[0]).trim()}`;
      map.set(key, (map.get(key) || '') + ` [[img:${url}]]`);
    });
    out[name] = map;
  });
  return out;
};
