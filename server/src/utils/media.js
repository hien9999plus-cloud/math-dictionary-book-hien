// Lưu ảnh lấy từ file upload vào thư mục uploads (tên = mã băm nội dung nên không bị trùng). .emf/.wmf được đổi sang .png.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const convertToPng = require('./imageConvert');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');
const put = (data, ext) => {
  const name = crypto.createHash('sha1').update(data).digest('hex').slice(0, 16) + ext;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), data);
  return `/uploads/${name}`;
};

module.exports = function saveImage(data, ext, warnings = []) {
  ext = ext.toLowerCase();
  if (/^\.(emf|wmf)$/.test(ext)) {
    const png = convertToPng({ ['img' + ext]: data })['img' + ext];
    if (!png) { warnings.push('Có ảnh .emf/.wmf chưa chuyển được sang .png nên bị bỏ qua. Hãy cài LibreOffice (miễn phí) trên máy chạy backend rồi upload lại.'); return null; }
    return put(png, '.png');
  }
  return /^\.(png|jpe?g|gif|webp|svg|bmp)$/.test(ext) ? put(data, ext) : null;
};
