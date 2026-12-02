// Bộ đọc XML nhỏ (không cần thư viện): trả về cây {tag, attrs, children}; văn bản là node {tag:'#text'}.
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&');

function parseXml(xml) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<(\/?)([^\s>\/!?]+)((?:\s+[^\s=>\/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<[?!][^>]*>|([^<]+)/g;
  let m;
  while ((m = re.exec(xml))) {
    if (m[5] !== undefined) { stack[stack.length - 1].children.push({ tag: '#text', text: decode(m[5]), attrs: {}, children: [] }); continue; }
    if (m[2] === undefined) continue;                       // <?xml ...?>
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; } // thẻ đóng
    const attrs = {};
    m[3].replace(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, k, v1, v2) => { attrs[k] = decode(v1 ?? v2); return ''; });
    const node = { tag: m[2], attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    if (!m[4]) stack.push(node);                            // không phải thẻ tự đóng
  }
  return root;
}

const kids = (n, tag) => n.children.filter((c) => c.tag === tag);
const find = (n, tag) => n.children.find((c) => c.tag === tag);
const textOf = (n) => n.children.map((c) => (c.tag === '#text' ? c.text : textOf(c))).join('');
const findDeep = (n, tag) => { for (const c of n.children) { if (c.tag === tag) return c; const r = findDeep(c, tag); if (r) return r; } return null; };

module.exports = { parseXml, kids, find, textOf, findDeep };
