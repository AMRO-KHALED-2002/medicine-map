const express = require('express');
const db = require('../db');
const { auth, canManagePharmacy } = require('../middleware/auth');
const { STATUSES, setStatusManual } = require('../services/stock');
const { validCoords } = require('../utils/geo');

const router = express.Router();

// الصيدليات المعتمدة فقط (يمكن التصفية بالمنطقة)
router.get('/', (req, res) => {
  const { area } = req.query;
  const rows = area
    ? db.prepare("SELECT * FROM pharmacies WHERE status='approved' AND area = ? ORDER BY name").all(area)
    : db.prepare("SELECT * FROM pharmacies WHERE status='approved' ORDER BY name").all();
  res.json(rows);
});

router.get('/areas', (req, res) => {
  const rows = db
    .prepare("SELECT DISTINCT area FROM pharmacies WHERE status='approved' ORDER BY area")
    .all();
  res.json(rows.map((r) => r.area));
});

// تعديل بيانات الصيدلية وموقعها على الخريطة (الصيدلي لصيدليته فقط، والمشرف للجميع)
router.put('/:id', auth(['pharmacist', 'admin']), canManagePharmacy, (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare('SELECT * FROM pharmacies WHERE id = ?').get(id);
  if (!p) return res.status(404).json({ error: 'Pharmacy not found' });
  const b = req.body || {};
  const lat = b.lat === undefined ? p.lat : b.lat;
  const lng = b.lng === undefined ? p.lng : b.lng;
  if (!validCoords(lat, lng)) return res.status(400).json({ error: 'Invalid map location' });
  const name = b.name === undefined ? p.name : String(b.name).trim();
  const area = b.area === undefined ? p.area : String(b.area).trim();
  if (!name || !area) return res.status(400).json({ error: 'name and area cannot be empty' });
  db.prepare('UPDATE pharmacies SET name=?, area=?, address=?, phone=?, lat=?, lng=? WHERE id=?').run(
    name, area,
    b.address === undefined ? p.address : b.address || null,
    b.phone === undefined ? p.phone : b.phone || null,
    Number(lat), Number(lng), id
  );
  res.json(db.prepare('SELECT * FROM pharmacies WHERE id = ?').get(id));
});

// أدوية صيدلية معيّنة (عامة)
router.get('/:id/medicines', (req, res) => {
  const rows = db
    .prepare(
      `SELECT m.id AS medicine_id, m.name_ar, m.name_en, m.is_scarce, pm.status, pm.auto_flagged, pm.updated_at
       FROM pharmacy_medicines pm JOIN medicines m ON m.id = pm.medicine_id
       WHERE pm.pharmacy_id = ? ORDER BY m.name_en`
    )
    .all(Number(req.params.id));
  res.json(rows);
});

// إضافة/تحديث دواء في صيدلية
router.post('/:id/medicines', auth(['pharmacist', 'admin']), canManagePharmacy, (req, res) => {
  const pharmacyId = Number(req.params.id);
  if (!db.prepare('SELECT 1 FROM pharmacies WHERE id = ?').get(pharmacyId))
    return res.status(404).json({ error: 'Pharmacy not found' });

  const { medicine_id, status = 'available' } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  if (!db.prepare('SELECT 1 FROM medicines WHERE id = ?').get(Number(medicine_id)))
    return res.status(404).json({ error: 'Medicine not found' });

  setStatusManual(pharmacyId, Number(medicine_id), status, req.user.id);
  res.status(201).json({ ok: true });
});

router.put('/:id/medicines/:medId', auth(['pharmacist', 'admin']), canManagePharmacy, (req, res) => {
  const pharmacyId = Number(req.params.id);
  const medId = Number(req.params.medId);
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const row = db
    .prepare('SELECT 1 FROM pharmacy_medicines WHERE pharmacy_id = ? AND medicine_id = ?')
    .get(pharmacyId, medId);
  if (!row) return res.status(404).json({ error: 'Medicine is not in this pharmacy' });
  setStatusManual(pharmacyId, medId, status, req.user.id);
  res.json({ ok: true });
});

router.delete('/:id/medicines/:medId', auth(['pharmacist', 'admin']), canManagePharmacy, (req, res) => {
  db.prepare('DELETE FROM pharmacy_medicines WHERE pharmacy_id = ? AND medicine_id = ?').run(
    Number(req.params.id), Number(req.params.medId)
  );
  res.json({ ok: true });
});

module.exports = router;
