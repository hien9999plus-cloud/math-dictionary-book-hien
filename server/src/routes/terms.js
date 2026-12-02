const router = require('express').Router();
const db = require('../db');

const SELECT = `SELECT t.id, t.english_term, t.vietnamese_meaning, t.ipa, c.name AS category,
  t.definition_en, t.definition_vi, t.example, t.geogebra_url, t.first_letter
  FROM terms t JOIN categories c ON c.id = t.category_id`;

// GET /api/terms?q=&lang=all|en|vi&category=&letter=
router.get('/terms', async (req, res) => {
  const { q = '', lang = 'all', category, letter } = req.query;
  const where = [], args = [];
  if (q.trim()) {
    const like = `%${q.trim()}%`;
    if (lang === 'en') { where.push('t.english_term LIKE ?'); args.push(like); }
    else if (lang === 'vi') { where.push('t.vietnamese_meaning LIKE ?'); args.push(like); }
    else { where.push('(t.english_term LIKE ? OR t.vietnamese_meaning LIKE ?)'); args.push(like, like); }
  }
  if (category) { where.push('c.name = ?'); args.push(category); }
  if (letter) { where.push('t.first_letter = ?'); args.push(letter.toUpperCase()); }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.english_term ASC`;
  const [rows] = await db.query(sql, args);
  res.json(rows);
});

router.get('/terms/:id', async (req, res) => {
  const [rows] = await db.query(`${SELECT} WHERE t.id = ?`, [req.params.id]);
  rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Không tìm thấy' });
});

router.get('/categories', async (_req, res) => res.json((await db.query('SELECT id, name FROM categories'))[0]));

// Các chữ cái có thuật ngữ (để tô sáng thanh A-Z)
router.get('/letters', async (_req, res) =>
  res.json((await db.query('SELECT first_letter AS letter, COUNT(*) AS total FROM terms GROUP BY first_letter ORDER BY first_letter'))[0]));

module.exports = router;
