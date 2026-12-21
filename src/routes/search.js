const express = require('express');
const db = require('../db');
const { search, suggest } = require('../services/searchService');

const router = express.Router();

// GET /api/search/suggest?q=كونك   ← اقتراحات أثناء الكتابة
router.get('/suggest', (req, res) => {
  res.json(suggest(db, req.query.q));
});

// GET /api/search?q=...&area=...&lat=..&lng=..   أو medicine_id=  أو category_id=
router.get('/', (req, res) => {
  const { q, medicine_id, category_id } = req.query;
  if (!q && !medicine_id && !category_id)
    return res.status(400).json({ error: 'q, medicine_id or category_id is required' });
  res.json(search(db, req.query));
});

module.exports = router;
