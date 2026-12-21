const express = require('express');
const db = require('../db');
const { categoryMedicines } = require('../services/searchService');

const router = express.Router();

// الأقسام مع عدد الأدوية وعدد الأدوية الشحيحة
router.get('/', (req, res) => {
  res.json(
    db.prepare(
      `SELECT c.id, c.name_ar, c.name_en, c.icon, c.sort_order,
              COUNT(m.id) AS medicine_count,
              COALESCE(SUM(m.is_scarce), 0) AS scarce_count
       FROM categories c LEFT JOIN medicines m ON m.category_id = c.id
       GROUP BY c.id ORDER BY c.sort_order, c.id`
    ).all()
  );
});

router.get('/:id/medicines', (req, res) => {
  const c = db.prepare('SELECT id, name_ar, name_en, icon FROM categories WHERE id = ?').get(Number(req.params.id));
  if (!c) return res.status(404).json({ error: 'Category not found' });
  res.json({ category: c, medicines: categoryMedicines(db, c.id) });
});

module.exports = router;
