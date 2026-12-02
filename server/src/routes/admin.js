const router = require('express').Router();
const multer = require('multer');
const db = require('../db');
const parseFile = require('../utils/parser');
const requireAdmin = require('../middleware/admin');
const geogebraUrl = require('../utils/geogebra');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
router.use(requireAdmin);

// Khóa duy nhất: (english_term, category_id) -> thuật ngữ trùng tên trong cùng danh mục sẽ được gộp / cập nhật
const UPSERT = `INSERT INTO terms (english_term, vietnamese_meaning, ipa, category_id, definition_en, definition_vi, example, geogebra_url)
  VALUES (?, ?, ?, (SELECT id FROM categories WHERE name = ?), ?, ?, ?, ?)
  ON DUPLICATE KEY UPDATE vietnamese_meaning = VALUES(vietnamese_meaning), ipa = VALUES(ipa),
    definition_en = VALUES(definition_en), definition_vi = VALUES(definition_vi), example = VALUES(example), geogebra_url = VALUES(geogebra_url)`;
// Thuật ngữ Geometry chưa có link GeoGebra thì tự gắn (cả khi upload, thêm tay hay sửa)
const args = (r) => { const cat = r.category || 'Geometry';
  return [r.english_term, r.vietnamese_meaning, r.ipa || null, cat, r.definition_en || null, r.definition_vi || null, r.example || null,
    r.geogebra_url || (cat === 'Geometry' ? geogebraUrl(r.english_term) : null)]; };

// POST /api/admin/upload  (multipart: files[], mode=merge|replace, category? = ép danh mục cho cả đợt upload) - đọc nhiều file một lần
router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    const mode = req.body.mode === 'replace' ? 'replace' : 'merge';
    let all = []; const warnings = [];
    for (const f of req.files || []) {
      const rows = parseFile({ originalname: Buffer.from(f.originalname, 'latin1').toString('utf8'), buffer: f.buffer }, req.body.category, warnings);
      all = all.concat(rows);
      await db.query('INSERT INTO import_logs (file_name, mode, inserted) VALUES (?,?,?)', [f.originalname, mode, rows.length]);
    }
    if (!all.length) return res.status(400).json({ error: 'Không đọc được thuật ngữ nào. Kiểm tra tên cột.' });
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      if (mode === 'replace') await conn.query('DELETE FROM terms');
      for (const r of all) await conn.query(UPSERT, args(r));
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
    res.json({ imported: all.length, warnings: [...new Set(warnings)] });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.post('/terms', async (req, res) => {
  const r = req.body;
  if (!r.english_term || !r.vietnamese_meaning) return res.status(400).json({ error: 'Thiếu thuật ngữ hoặc nghĩa tiếng Việt' });
  const [out] = await db.query(UPSERT, args(r));
  res.status(201).json({ id: out.insertId });
});

router.put('/terms/:id', async (req, res) => {
  const r = req.body;
  await db.query(`UPDATE terms SET english_term=?, vietnamese_meaning=?, ipa=?, category_id=(SELECT id FROM categories WHERE name=?),
    definition_en=?, definition_vi=?, example=?, geogebra_url=? WHERE id=?`, [...args(r), req.params.id]);
  res.json({ ok: true });
});

router.delete('/terms/:id', async (req, res) => {
  await db.query('DELETE FROM terms WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
