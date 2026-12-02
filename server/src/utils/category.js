// Danh sách 11 danh mục và bộ đoán danh mục khi file không có cột Category.
// Quy tắc chỉ là gợi ý ban đầu - admin có thể sửa lại từng thuật ngữ.
const CATEGORIES = ['Algebra', 'Calculus', 'Trigonometry', 'Probability', 'Statistics', 'Number Theory',
  'Discrete Mathematics', 'Mathematical Logic', 'Linear Algebra', 'Mathematical Proofs', 'Geometry'];

// Thứ tự quan trọng: quy tắc đứng trước được ưu tiên.
const RULES = [
  ['Statistics', ['variance', 'deviation', 'regression', 'hypothesis', 'sample', 'phương sai', 'độ lệch chuẩn']],
  ['Probability', ['probability', 'random', 'expectation', 'xác suất', 'biến ngẫu nhiên']],
  ['Calculus', ['derivative', 'integral', 'limit', 'differential', 'đạo hàm', 'tích phân', 'giới hạn']],
  ['Trigonometry', ['trigonometr', 'sine', 'cosine', 'cotangent', 'radian', 'lượng giác']],
  ['Number Theory', ['prime', 'divisor', 'modulo', 'gcd', 'số nguyên tố', 'ước số']],
  ['Mathematical Logic', ['logic', 'proposition', 'predicate', 'quantifier', 'mệnh đề']],
  ['Mathematical Proofs', ['proof', 'theorem', 'lemma', 'induction', 'contradiction', 'chứng minh', 'định lý']],
  ['Discrete Mathematics', ['binary relation', 'equivalence', 'partition', 'reflexive', 'symmetric property', 'transitive', 'graph', 'combinat', 'permutation', 'quan hệ']],
  ['Linear Algebra', ['vector', 'vectơ', 'matrix', 'ma trận', 'determinant', 'định thức', 'basis', 'scalar', 'product', 'linear', 'space', 'trihedron', 'eigen']],
  ['Geometry', ['ellipse', 'hyperbola', 'parabola', 'circle', 'tangent', 'asymptote', 'directrix', 'focus', 'plane', 'line', 'quadric',
                'triangle', 'parallelogram', 'tetrahedron', 'rotation', 'translation', 'point', 'axis', 'coordinate', 'angle', 'median', 'midsegment']],
];

function guessCategory(text = '') {
  const t = text.toLowerCase();
  for (const [cat, words] of RULES)
    if (words.some((w) => new RegExp('(^|[^\\p{L}])' + w, 'u').test(t))) return cat; // khớp đầu từ: 'invariance' không khớp 'variance'
  return 'Algebra'; // không khớp gì -> Algebra (danh mục chung nhất)
}

// Danh mục theo TÊN FILE:
//  - file có "chương/chuong + số" (vd. Thuật_ngữ_chương_2, Thuat_ngu_Chuong_3) -> mặc định Geometry
//  - file khác: tên file chứa tên danh mục (vd. "Thuật ngữ môn Algebra" -> Algebra). Cụm dài được ưu tiên
//    ("Linear Algebra" thắng "Algebra"). Có thêm vài tên tiếng Việt thông dụng.
const NAME_HINTS = [
  ...CATEGORIES.map((c) => [c.toLowerCase(), c]),
  ['đại số tuyến tính', 'Linear Algebra'], ['đại số', 'Algebra'], ['giải tích', 'Calculus'], ['lượng giác', 'Trigonometry'],
  ['xác suất', 'Probability'], ['thống kê', 'Statistics'], ['lý thuyết số', 'Number Theory'], ['toán rời rạc', 'Discrete Mathematics'],
  ['logic toán', 'Mathematical Logic'], ['chứng minh', 'Mathematical Proofs'], ['hình học', 'Geometry'],
].sort((a, b) => b[0].length - a[0].length);

function categoryFromFileName(fileName = '') {
  const n = fileName.normalize('NFC').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[_\-]+/g, ' ');
  if (/(ch[uư][oơ]ng|chapter)\s*\d+/.test(n)) return 'Geometry';
  const hit = NAME_HINTS.find(([phrase]) => n.includes(phrase));
  return hit ? hit[1] : null;
}

module.exports = guessCategory;
module.exports.CATEGORIES = CATEGORIES;
module.exports.categoryFromFileName = categoryFromFileName;
