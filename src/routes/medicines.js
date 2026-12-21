const express = require('express');
const db = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// قائمة كل الأدوية (للقوائم المنسدلة وللصيدلي)
router.get('/', (req, res) => {
  res.json(
    db.prepare(
      'SELECT id, name_ar, name_en, aliases, category_id, is_scarce, form FROM medicines ORDER BY name_en'
    ).all()
  );
});

// إضافة دواء جديد للكتالوج
router.post('/', auth(['pharmacist', 'admin']), (req, res) => {
  const { name_ar, name_en, aliases, category_id, form } = req.body || {};
  if (!name_ar || !name_en) return res.status(400).json({ error: 'name_ar and name_en are required' });
  const existing = db.prepare('SELECT * FROM medicines WHERE lower(name_en) = lower(?)').get(String(name_en).trim());
  if (existing) return res.status(200).json(existing);

  let catId = null;
  if (category_id) {
    if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(Number(category_id)))
      return res.status(400).json({ error: 'Invalid category_id' });
    catId = Number(category_id);
  }
  // علامة "شحيح" يحدّدها المشرف فقط
  const scarce = req.user.role === 'admin' && req.body.is_scarce ? 1 : 0;
  const r = db
    .prepare('INSERT INTO medicines (name_ar, name_en, aliases, category_id, is_scarce, form) VALUES (?,?,?,?,?,?)')
    .run(String(name_ar).trim(), String(name_en).trim(), String(aliases || '').trim(), catId, scarce, String(form || '').trim());
  res.status(201).json(db.prepare('SELECT * FROM medicines WHERE id = ?').get(r.lastInsertRowid));
});

// تعديل علامة الشحّ أو القسم (للمشرف)
router.put('/:id', auth(['admin']), (req, res) => {
  const id = Number(req.params.id);
  const m = db.prepare('SELECT * FROM medicines WHERE id = ?').get(id);
  if (!m) return res.status(404).json({ error: 'Medicine not found' });
  const { is_scarce, category_id, aliases } = req.body || {};
  db.prepare('UPDATE medicines SET is_scarce = ?, category_id = ?, aliases = ? WHERE id = ?').run(
    is_scarce === undefined ? m.is_scarce : is_scarce ? 1 : 0,
    category_id === undefined ? m.category_id : category_id ? Number(category_id) : null,
    aliases === undefined ? m.aliases : String(aliases),
    id
  );
  res.json(db.prepare('SELECT * FROM medicines WHERE id = ?').get(id));
});

module.exports = router;
