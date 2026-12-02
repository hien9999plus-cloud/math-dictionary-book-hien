// Đổi công thức Word (OMML, thẻ <m:oMath>) sang LaTeX để hiển thị bằng KaTeX.
// Hỗ trợ: phân số, mũ, chỉ số dưới, căn, ngoặc, dấu mũi tên/gạch trên (vectơ), tổng/tích phân, hàm, ma trận, hệ phương trình.
const { kids, find, textOf } = require('./xml');

const NARY = { '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∬': '\\iint', '∭': '\\iiint', '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap' };
const DELIM = { '': '.', '{': '\\{', '}': '\\}', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle', '⌊': '\\lfloor', '⌋': '\\rfloor', '⌈': '\\lceil', '⌉': '\\rceil' };
const ACCENT = { '\u20D7': '\\overrightarrow', '→': '\\overrightarrow', '\u0305': '\\overline', '¯': '\\overline', '\u0302': '\\hat', '^': '\\hat',
  '\u0303': '\\tilde', '~': '\\tilde', '\u0307': '\\dot', '˙': '\\dot', '\u0308': '\\ddot', '\u20E1': '\\overleftrightarrow', '\u0304': '\\bar' };

const prop = (n, prTag, child) => { const p = find(n, prTag); const c = p && find(p, child); return c ? (c.attrs['m:val'] ?? '') : undefined; };
const seq = (n) => n.children.filter((c) => c.tag !== '#text' && !/Pr$/.test(c.tag)).map(math).join('');
const arg = (n, tag) => { const c = find(n, tag); return c ? seq(c) : ''; };
const g = (s) => `{${s}}`;
const esc = (t) => t.replace(/([%#&$_{}])/g, '\\$1');

function math(n) {
  switch (n.tag) {
    case 'm:r': {
      const t = kids(n, 'm:t').map(textOf).join('');
      const nor = prop(n, 'm:rPr', 'm:nor'), sty = prop(n, 'm:rPr', 'm:sty');
      return (nor !== undefined && nor !== '0') || sty === 'p' ? `\\mathrm{${esc(t).replace(/ /g, '\\ ')}}` : esc(t);
    }
    case 'm:f': return `\\frac${g(arg(n, 'm:num'))}${g(arg(n, 'm:den'))}`;
    case 'm:sSub': return `${g(arg(n, 'm:e'))}_${g(arg(n, 'm:sub'))}`;
    case 'm:sSup': return `${g(arg(n, 'm:e'))}^${g(arg(n, 'm:sup'))}`;
    case 'm:sSubSup': return `${g(arg(n, 'm:e'))}_${g(arg(n, 'm:sub'))}^${g(arg(n, 'm:sup'))}`;
    case 'm:sPre': return `{}_${g(arg(n, 'm:sub'))}^${g(arg(n, 'm:sup'))}${g(arg(n, 'm:e'))}`;
    case 'm:rad': {
      const deg = arg(n, 'm:deg'), hide = prop(n, 'm:radPr', 'm:degHide');
      return `\\sqrt${deg && !['1', 'on', 'true'].includes(hide) ? `[${deg}]` : ''}${g(arg(n, 'm:e'))}`;
    }
    case 'm:d': {
      const beg = prop(n, 'm:dPr', 'm:begChr') ?? '(', end = prop(n, 'm:dPr', 'm:endChr') ?? ')', sep = prop(n, 'm:dPr', 'm:sepChr') ?? '|';
      const d = (c) => DELIM[c] ?? c;
      return `\\left${d(beg)}${kids(n, 'm:e').map(seq).join(sep === '|' ? ' \\mid ' : sep)}\\right${d(end)}`;
    }
    case 'm:acc': return `${ACCENT[prop(n, 'm:accPr', 'm:chr') ?? '\u0302'] || '\\hat'}${g(arg(n, 'm:e'))}`;
    case 'm:bar': return `${prop(n, 'm:barPr', 'm:pos') === 'bot' ? '\\underline' : '\\overline'}${g(arg(n, 'm:e'))}`;
    case 'm:nary': {
      const chr = prop(n, 'm:naryPr', 'm:chr') ?? '∫', sub = arg(n, 'm:sub'), sup = arg(n, 'm:sup');
      return `${NARY[chr] || chr}${sub ? `_${g(sub)}` : ''}${sup ? `^${g(sup)}` : ''}${g(arg(n, 'm:e'))}`;
    }
    case 'm:func': {
      const f = find(n, 'm:fName');
      const structured = f && f.children.some((c) => c.tag !== 'm:r' && !/Pr$/.test(c.tag) && c.tag !== '#text');
      return `${structured ? seq(f) : `\\operatorname{${f ? textOf(f).trim() : ''}}`}${g(arg(n, 'm:e'))}`;
    }
    case 'm:limLow': return `\\underset${g(arg(n, 'm:lim'))}${g(arg(n, 'm:e'))}`;
    case 'm:limUpp': return `\\overset${g(arg(n, 'm:lim'))}${g(arg(n, 'm:e'))}`;
    case 'm:m': return `\\begin{matrix}${kids(n, 'm:mr').map((r) => kids(r, 'm:e').map(seq).join(' & ')).join(' \\\\ ')}\\end{matrix}`;
    case 'm:eqArr': return `\\begin{aligned}${kids(n, 'm:e').map(seq).join(' \\\\ ')}\\end{aligned}`;
    default: return seq(n);   // m:oMath, m:e, m:num, m:groupChr, m:borderBox ... : đi sâu vào bên trong
  }
}
module.exports = { math };
