const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { signToken, auth } = require('../middleware/auth');
const { validCoords } = require('../utils/geo');

const router = express.Router();
const limiter =
  process.env.NODE_ENV === 'test'
    ? (req, res, next) => next()
    : rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, pharmacy_id: u.pharmacy_id,
});

// تسجيل صيدلي جديد مع صيدليته (تبقى "pending" حتى يوافق المشرف)
router.post('/register', limiter, (req, res) => {
  const { name, email, password, pharmacy } = req.body || {};
  if (!name || !email || !password || !pharmacy)
    return res.status(400).json({ error: 'name, email, password and pharmacy are required' });
  if (String(password).length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const { name: pName, area, address, phone, lat, lng } = pharmacy;
  if (!pName || !area || !validCoords(lat, lng))
    return res.status(400).json({ error: 'pharmacy.name, area and a valid map location (lat, lng) are required' });

  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(String(password), 10);
  const user = db.transaction(() => {
    const p = db
      .prepare('INSERT INTO pharmacies (name, area, address, phone, lat, lng) VALUES (?,?,?,?,?,?)')
      .run(pName, area, address || null, phone || null, Number(lat), Number(lng));
    const u = db
      .prepare('INSERT INTO users (name, email, password_hash, role, pharmacy_id) VALUES (?,?,?,?,?)')
      .run(name, String(email).toLowerCase(), hash, 'pharmacist', p.lastInsertRowid);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(u.lastInsertRowid);
  })();

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', limiter, (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase());
  if (!user || !bcrypt.compareSync(String(password), user.password_hash))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', auth(), (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(401).json({ error: 'User no longer exists' });
  const pharmacy = user.pharmacy_id
    ? db.prepare('SELECT * FROM pharmacies WHERE id = ?').get(user.pharmacy_id)
    : null;
  res.json({ user: publicUser(user), pharmacy });
});

module.exports = router;
