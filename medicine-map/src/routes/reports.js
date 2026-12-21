const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { setStatusAuto } = require('../services/stock');

const router = express.Router();
const THRESHOLD = Number(process.env.REPORT_THRESHOLD) || 3;
const limiter =
  process.env.NODE_ENV === 'test'
    ? (req, res, next) => next()
    : rateLimit({ windowMs: 60 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false });

function fingerprint(req) {
  const raw = `${req.ip}|${req.headers['user-agent'] || ''}|${process.env.JWT_SECRET || 'salt'}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
}

// POST /api/reports  { pharmacy_id, medicine_id?, type: 'out_of_stock' | 'pharmacy_closed' }
router.post('/', limiter, (req, res) => {
  const { pharmacy_id, medicine_id, type } = req.body || {};
  if (!['out_of_stock', 'pharmacy_closed'].includes(type))
    return res.status(400).json({ error: 'Invalid type' });

  const pharmacy = db
    .prepare("SELECT id FROM pharmacies WHERE id = ? AND status = 'approved'")
    .get(Number(pharmacy_id));
  if (!pharmacy) return res.status(404).json({ error: 'Pharmacy not found' });

  let medId = null;
  if (type === 'out_of_stock') {
    medId = Number(medicine_id);
    const inStock = db
      .prepare('SELECT 1 FROM pharmacy_medicines WHERE pharmacy_id = ? AND medicine_id = ?')
      .get(pharmacy.id, medId);
    if (!inStock) return res.status(404).json({ error: 'This pharmacy does not list that medicine' });
  }

  const hash = fingerprint(req);
  const dup = db
    .prepare(
      `SELECT 1 FROM reports
       WHERE reporter_hash = ? AND pharmacy_id = ? AND type = ? AND IFNULL(medicine_id,0) = IFNULL(?,0)
         AND created_at >= datetime('now','-1 day')`
    )
    .get(hash, pharmacy.id, type, medId);
  if (dup) return res.status(409).json({ error: 'You already sent this report today' });

  db.prepare('INSERT INTO reports (pharmacy_id, medicine_id, type, reporter_hash) VALUES (?,?,?,?)').run(
    pharmacy.id, medId, type, hash
  );

  let flagged = false;
  if (type === 'out_of_stock') {
    const { n } = db
      .prepare(
        `SELECT COUNT(DISTINCT reporter_hash) AS n FROM reports
         WHERE pharmacy_id = ? AND medicine_id = ? AND type = 'out_of_stock'
           AND status = 'pending' AND created_at >= datetime('now','-1 day')`
      )
      .get(pharmacy.id, medId);
    if (n >= THRESHOLD) {
      setStatusAuto(pharmacy.id, medId);
      flagged = true;
    }
  }

  res.status(201).json({ ok: true, flagged });
});

module.exports = router;
