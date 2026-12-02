// Đổi ảnh .emf/.wmf (trình duyệt không hiển thị được) sang .png bằng công cụ có sẵn trên máy.
// Thử lần lượt: LibreOffice -> Inkscape -> ImageMagick. Không có công cụ nào thì trả về null (hệ thống sẽ báo cho admin).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const trimPng = require('./pngTrim');

const WIN = process.platform === 'win32';
const SOFFICE = ['soffice', 'libreoffice',
  'C:\\Program Files\\LibreOffice\\program\\soffice.exe', 'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
  '/Applications/LibreOffice.app/Contents/MacOS/soffice'];
const MAGICK = WIN ? ['magick'] : ['magick', 'convert'];   // trên Windows "convert" là lệnh hệ thống khác, nên chỉ dùng "magick"

const run = (cmd, args, timeout) => { execFileSync(cmd, args, { stdio: 'ignore', timeout }); };
const tryEach = (cmds, fn) => { for (const c of cmds) { try { fn(c); return true; } catch { /* thử lệnh kế tiếp */ } } return false; };

// files: { tênFile: Buffer }  ->  { tênFile: Buffer PNG | null }
module.exports = function convertToPng(files) {
  const names = Object.keys(files);
  const out = Object.fromEntries(names.map((n) => [n, null]));
  if (!names.length) return out;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mdb-img-'));
  const stem = (n) => path.join(dir, path.parse(n).name);
  try {
    names.forEach((n) => fs.writeFileSync(path.join(dir, n), files[n]));
    const pending = () => names.filter((n) => !out[n]);
    const collect = () => pending().forEach((n) => { const p = stem(n) + '.png'; if (fs.existsSync(p)) out[n] = fs.readFileSync(p); });

    // 1) LibreOffice: đổi tất cả ảnh chỉ trong 1 lần chạy (nhanh hơn nhiều so với từng ảnh)
    tryEach(SOFFICE, (c) => run(c, ['--headless', `-env:UserInstallation=${pathToFileURL(path.join(dir, 'profile')).href}`,
      '--convert-to', 'png', '--outdir', dir, ...pending().map((n) => path.join(dir, n))], 120000));
    collect();
    // 2) Inkscape, 3) ImageMagick cho những ảnh còn lại
    for (const n of pending()) {
      const png = stem(n) + '.png';
      tryEach(['inkscape'], (c) => run(c, [path.join(dir, n), '--export-type=png', `--export-filename=${png}`], 60000));
      if (!fs.existsSync(png)) tryEach(MAGICK, (c) => run(c, [path.join(dir, n), png], 60000));
    }
    collect();
    names.forEach((n) => { if (out[n]) out[n] = trimPng(out[n]); });   // cắt lề trắng
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  return out;
};
