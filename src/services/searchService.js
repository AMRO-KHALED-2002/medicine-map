// خدمة البحث الذكي: دوال نقية تأخذ قاعدة البيانات كوسيط ليسهل اختبارها.
const { matchScore, haversineKm, normalizeSearch, stripStopWords } = require('../utils/text');

const RANK = { available: 0, low: 1, unavailable: 2 };

function splitAliases(s) {
  return String(s || '').split(/[,،]/).map((x) => x.trim()).filter(Boolean);
}

function scoreMedicine(query, med) {
  const names = [med.name_ar, med.name_en, ...splitAliases(med.aliases)];
  let best = null;
  let bestName = null;
  for (const n of names) {
    const s = matchScore(query, n);
    if (s !== null && (best === null || s < best)) { best = s; bestName = n; }
  }
  return best === null ? null : { score: best, via: bestName };
}

function scoreCategory(query, cat) {
  const names = [cat.name_ar, cat.name_en, ...splitAliases(cat.keywords)];
  let best = null;
  for (const n of names) {
    const s = matchScore(query, n);
    if (s !== null && (best === null || s < best)) best = s;
  }
  return best;
}

function rankMedicines(db, q) {
  const meds = db.prepare('SELECT * FROM medicines').all();
  return meds
    .map((m) => ({ m, r: scoreMedicine(q, m) }))
    .filter((x) => x.r)
    .map((x) => ({ m: x.m, score: x.r.score, via: x.r.via }))
    .sort((a, b) => a.score - b.score || b.m.is_scarce - a.m.is_scarce || a.m.name_en.localeCompare(b.m.name_en));
}

function rankCategories(db, q) {
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order, id').all();
  return cats
    .map((c) => ({ c, score: scoreCategory(q, c) }))
    .filter((x) => x.score !== null)
    .sort((a, b) => a.score - b.score);
}

const medOut = (m) => ({
  id: m.id, name_ar: m.name_ar, name_en: m.name_en, category_id: m.category_id,
  is_scarce: !!m.is_scarce, form: m.form,
});

// اقتراحات أثناء الكتابة
function suggest(db, q, limit = 8) {
  const query = String(q || '').trim();
  if (!query || normalizeSearch(query).length < 1) return { medicines: [], categories: [] };
  const catName = db.prepare('SELECT id, name_ar, name_en, icon FROM categories');
  const cats = new Map(catName.all().map((c) => [c.id, c]));
  const ranked = rankMedicines(db, query);
  // عند وجود تطابق جيد نُخفي التطابقات الضعيفة جداً (أخطاء إملائية صوتية بعيدة)
  const good = ranked.length && ranked[0].score < 4 ? ranked.filter((x) => x.score < 4) : ranked;
  const medicines = good.slice(0, limit).map(({ m, score, via }) => ({
    ...medOut(m),
    category: cats.get(m.category_id) || null,
    matched_name: via,
    fuzzy: score >= 3,
  }));
  const categories = rankCategories(db, query).filter((x) => x.score <= 3.6).slice(0, 2).map(({ c }) => ({
    id: c.id, name_ar: c.name_ar, name_en: c.name_en, icon: c.icon,
  }));
  return { medicines, categories };
}

// أدوية قسم مع عدد الصيدليات المتوفر فيها الدواء (الشحيحة أولاً)
function categoryMedicines(db, categoryId) {
  return db.prepare(
    `SELECT m.id, m.name_ar, m.name_en, m.category_id, m.is_scarce, m.form,
            (SELECT COUNT(*) FROM pharmacy_medicines pm JOIN pharmacies p ON p.id = pm.pharmacy_id
              WHERE pm.medicine_id = m.id AND p.status = 'approved' AND pm.status != 'unavailable') AS available_pharmacies
     FROM medicines m WHERE m.category_id = ?
     ORDER BY m.is_scarce DESC, m.name_en`
  ).all(categoryId).map((m) => ({ ...m, is_scarce: !!m.is_scarce }));
}

function pharmaciesFor(db, medicineId, { area, pos }) {
  const rows = db.prepare(
    `SELECT p.id AS pharmacy_id, p.name, p.area, p.address, p.phone, p.lat, p.lng,
            pm.status, pm.auto_flagged, pm.updated_at
     FROM pharmacy_medicines pm JOIN pharmacies p ON p.id = pm.pharmacy_id
     WHERE pm.medicine_id = ? AND p.status = 'approved' AND (? IS NULL OR p.area = ?)`
  ).all(medicineId, area, area).map((p) => ({
    ...p,
    distance_km: pos ? Math.round(haversineKm(pos.lat, pos.lng, p.lat, p.lng) * 10) / 10 : null,
  }));
  rows.sort((a, b) => {
    const ua = a.status === 'unavailable' ? 1 : 0;
    const ub = b.status === 'unavailable' ? 1 : 0;
    return (
      ua - ub ||
      (pos ? (a.distance_km ?? 1e9) - (b.distance_km ?? 1e9) : 0) ||
      RANK[a.status] - RANK[b.status] ||
      a.name.localeCompare(b.name)
    );
  });
  // أقرب صيدلية يتوفر فيها الدواء (متوفر أو قليل)
  const stocked = rows.filter((p) => p.status !== 'unavailable');
  let nearest = null;
  if (stocked.length) nearest = pos ? stocked[0] : null;
  return { pharmacies: rows, nearest_pharmacy_id: nearest ? nearest.pharmacy_id : null };
}

// البحث الرئيسي: q أو medicine_id أو category_id
function search(db, params = {}) {
  const lat = Number(params.lat);
  const lng = Number(params.lng);
  const pos = params.lat !== undefined && params.lat !== '' && params.lng !== undefined &&
    Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  const area = params.area ? String(params.area) : null;
  const ctx = { area, pos };
  const out = { query: params.q || null, user: pos, matches: [], category: null, category_medicines: [], did_you_mean: null, fuzzy: false };

  const attachCategory = (c) => {
    out.category = { id: c.id, name_ar: c.name_ar, name_en: c.name_en, icon: c.icon };
    out.category_medicines = categoryMedicines(db, c.id);
  };

  if (params.medicine_id) {
    const m = db.prepare('SELECT * FROM medicines WHERE id = ?').get(Number(params.medicine_id));
    if (m) out.matches.push({ medicine: medOut(m), ...pharmaciesFor(db, m.id, ctx) });
    return out;
  }

  if (params.category_id) {
    const c = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(params.category_id));
    if (c) attachCategory(c);
    return out;
  }

  const q = String(params.q || '').trim();
  if (!q) return out;
  out.query = q;

  const meds = rankMedicines(db, q);
  const cats = rankCategories(db, q);
  const bestMed = meds.length ? meds[0].score : null;
  const bestCat = cats.length ? cats[0].score : null;

  // الاستعلام يطابق قسماً (مثل "ضغط" أو "جلدية") بشكل أقوى من أي دواء
  const catMatches = bestCat !== null && bestCat <= 3.6 && (bestMed === null || bestCat <= bestMed || bestMed > 2);
  const categoryWins = catMatches && (bestMed === null || bestCat < bestMed || bestMed > 2);
  if (catMatches) attachCategory(cats[0].c);

  let chosen;
  if (bestMed === null) chosen = [];
  else if (bestMed <= 2) chosen = meds.filter((x) => x.score <= 3).slice(0, 6); // الاسم + الأسماء التجارية المتشابهة صوتياً
  else if (bestMed < 4) chosen = meds.filter((x) => x.score < 4).slice(0, 5);
  else chosen = meds.slice(0, 3);

  // عند مطابقة قسم أقوى من أي دواء تُعرض أدوية القسم نفسه (لا نخلطها بأدوية عشوائية)
  if (categoryWins) chosen = [];

  out.matches = chosen.map(({ m }) => ({ medicine: medOut(m), ...pharmaciesFor(db, m.id, ctx) }));
  if (chosen.length && bestMed >= 3) {
    out.fuzzy = true;
    out.did_you_mean = { id: chosen[0].m.id, name_ar: chosen[0].m.name_ar, name_en: chosen[0].m.name_en };
  }
  return out;
}

module.exports = { suggest, search, categoryMedicines, rankMedicines, rankCategories, scoreMedicine, splitAliases };
