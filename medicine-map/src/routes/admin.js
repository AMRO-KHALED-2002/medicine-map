const express = require('express');
const db = require('../db');
const { auth } = require('../middleware/auth');
const { validCoords } = require('../utils/geo');

const router = express.Router();
router.use(auth(['admin']));

router.get('/pharmacies', (req, res) => {
  res.json(db.prepare('SELECT * FROM pharmacies ORDER BY status, created_at DESC').all());
});

// إضافة صيدلية مباشرة (معتمدة)
router.post('/pharmacies', (req, res) => {
  const { name, area, address, phone, lat, lng } = req.body || {};
  if (!name || !area || !validCoords(lat, lng))
    return res.status(400).json({ error: 'name, area and a valid map location (lat, lng) are required' });
  const r = db
    .prepare("INSERT INTO pharmacies (name, area, address, phone, lat, lng, status) VALUES (?,?,?,?,?,?, 'approved')")
    .run(name, area, address || null, phone || null, Number(lat), Number(lng));
  res.status(201).json(db.prepare('SELECT * FROM pharmacies WHERE id = ?').get(r.lastInsertRowid));
});

router.put('/pharmacies/:id/approve', (req, res) => {
  const r = db.prepare("UPDATE pharmacies SET status='approved' WHERE id = ?").run(Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Pharmacy not found' });
  res.json({ ok: true });
});

router.delete('/pharmacies/:id', (req, res) => {
  db.prepare('DELETE FROM pharmacies WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// البلاغات (الافتراضي: المعلّقة)
router.get('/reports', (req, res) => {
  const status = req.query.status || 'pending';
  const rows = db
    .prepare(
      `SELECT r.id, r.type, r.status, r.created_at, r.pharmacy_id, r.medicine_id,
              p.name AS pharmacy_name, m.name_ar, m.name_en
       FROM reports r
       JOIN pharmacies p ON p.id = r.pharmacy_id
       LEFT JOIN medicines m ON m.id = r.medicine_id
       WHERE r.status = ? ORDER BY r.created_at DESC LIMIT 200`
    )
    .all(status);
  res.json(rows);
});

router.put('/reports/:id', (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected'].includes(status))
    return res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
  const r = db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Report not found' });
  res.json({ ok: true });
});

module.exports = router;
