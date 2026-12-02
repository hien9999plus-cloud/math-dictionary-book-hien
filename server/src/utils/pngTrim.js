// Cắt bỏ phần nền trắng/trong suốt quanh ảnh PNG (ảnh .emf đổi ra thường là cả trang trắng, công thức chỉ là một góc nhỏ).
// Không cần thư viện ngoài. Chỉ hỗ trợ PNG 8-bit RGB/RGBA không xen kẽ; loại khác thì trả lại ảnh gốc.
const zlib = require('zlib');

const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function decode(png) {
  if (png.readUInt32BE(0) !== 0x89504e47) return null;
  let pos = 8, ihdr = null; const idat = [];
  while (pos < png.length) {
    const len = png.readUInt32BE(pos), type = png.toString('latin1', pos + 4, pos + 8), data = png.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  if (!ihdr || ihdr.depth !== 8 || ihdr.interlace || (ihdr.color !== 2 && ihdr.color !== 6)) return null;
  const bpp = ihdr.color === 6 ? 4 : 3, stride = ihdr.w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(stride * ihdr.h);
  for (let y = 0; y < ihdr.h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, b = y ? px[dst - stride + x] : 0, c = x >= bpp && y ? px[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + x] = v & 255;
    }
  }
  return { ...ihdr, bpp, stride, px };
}

module.exports = function trimPng(png, pad = 6) {
  try {
    const im = decode(png);
    if (!im) return png;
    const { w, h, bpp, stride, px } = im;
    const empty = (i) => (bpp === 4 && px[i + 3] < 10) || (px[i] > 245 && px[i + 1] > 245 && px[i + 2] > 245);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!empty(y * stride + x * bpp)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return png;                                   // ảnh trắng hoàn toàn
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    if (x1 - x0 + 1 === w && y1 - y0 + 1 === h) return png;   // không có gì để cắt
    const nw = x1 - x0 + 1, nh = y1 - y0 + 1, rows = [];
    for (let y = y0; y <= y1; y++) rows.push(Buffer.from([0]), px.subarray(y * stride + x0 * bpp, y * stride + (x1 + 1) * bpp));
    const head = Buffer.alloc(13); head.writeUInt32BE(nw, 0); head.writeUInt32BE(nh, 4); head[8] = 8; head[9] = im.color;
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
  } catch { return png; }
};
