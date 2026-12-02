// Link GeoGebra tự gắn cho mọi thuật ngữ thuộc danh mục Geometry (mở trang tìm kiếm GeoGebra theo tên thuật ngữ).
// Muốn trỏ tới một hình cụ thể thì điền link riêng vào cột `GeoGebra` / ô GeoGebra trong Admin.
module.exports = (term = '') =>
  'https://www.geogebra.org/search/' + encodeURIComponent(String(term).replace(/\$/g, '').replace(/\(.*?\)/g, '').trim());
