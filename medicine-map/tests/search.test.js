// اختبارات البحث الذكي على كتالوج الأدوية الكامل (أقسام + أسماء تجارية + أخطاء إملائية)
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');
const { phoneticKey, matchScore } = require('../src/utils/text');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'database', 'catalog.json'), 'utf8'));
const stockedIn = {};

beforeAll(() => {
  const insC = db.prepare('INSERT INTO categories (name_ar,name_en,icon,keywords,sort_order) VALUES (?,?,?,?,?)');
  const catId = {};
  catalog.categories.forEach((c, i) => (catId[c.key] = insC.run(c.name_ar, c.name_en, c.icon, c.keywords, i).lastInsertRowid));
  const insM = db.prepare('INSERT INTO medicines (name_ar,name_en,aliases,category_id,is_scarce,form) VALUES (?,?,?,?,?,?)');
  const ids = catalog.medicines.map((m) => insM.run(m.ar, m.en, m.aliases, catId[m.cat], m.scarce, m.form).lastInsertRowid);
  const pA = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('قريبة','غزة',31.50,34.46,'approved')").run().lastInsertRowid;
  const pB = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('بعيدة','رفح',31.29,34.24,'approved')").run().lastInsertRowid;
  const pC = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('متوسطة','خان يونس',31.34,34.30,'approved')").run().lastInsertRowid;
  const pD = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('معلقة','غزة',31.50,34.46,'pending')").run().lastInsertRowid;
  const concor = ids[catalog.medicines.findIndex((m) => m.en.startsWith('Concor'))];
  const ins = db.prepare('INSERT INTO pharmacy_medicines (pharmacy_id,medicine_id,status) VALUES (?,?,?)');
  ins.run(pA, concor, 'unavailable'); // الأقرب لكن غير متوفر عندها
  ins.run(pC, concor, 'low');
  ins.run(pB, concor, 'available');
  ins.run(pD, concor, 'available'); // صيدلية غير معتمدة يجب ألا تظهر
  stockedIn.concor = concor; stockedIn.pA = pA; stockedIn.pB = pB; stockedIn.pC = pC; stockedIn.pD = pD;
});

const search = async (q, extra = {}) => (await request(app).get('/api/search').query({ q, ...extra })).body;
const names = (b) => b.matches.map((m) => m.medicine.name_en);

describe('catalog integrity', () => {
  test('every medicine has valid category and names', () => {
    const keys = new Set(catalog.categories.map((c) => c.key));
    for (const m of catalog.medicines) {
      expect(keys.has(m.cat)).toBe(true);
      expect(!!m.ar && !!m.en).toBe(true);
    }
    expect(new Set(catalog.medicines.map((m) => m.en.toLowerCase())).size).toBe(catalog.medicines.length);
  });
});

describe('phonetic key', () => {
  test('Arabic and Latin spellings share a key', () => {
    expect(phoneticKey('اكامول')).toBe(phoneticKey('Acamol'));
    expect(phoneticKey('كونكور')).toBe(phoneticKey('Concor'));
    expect(phoneticKey('باراسيتامول')).toBe(phoneticKey('Paracetamol'));
    expect(phoneticKey('بنسلين')).toBe(phoneticKey('Penicillin'));
    expect(phoneticKey('انسولين')).toBe(phoneticKey('Insulin'));
  });
  test('unrelated words do not match', () => {
    expect(matchScore('xyzabc', 'Paracetamol')).toBeNull();
  });
});

describe('smart search', () => {
  test.each(['اكامول', 'Acamol', 'acamol', 'الاكامول', 'باراسيتمول', 'بنادول'])('"%s" finds Acamol/paracetamol', async (q) => {
    expect(names(await search(q)).some((n) => n.startsWith('Paracetamol'))).toBe(true);
  });
  test.each(['كونكور', 'Concor', 'concore', 'كونكر', 'concor 5mg', 'كونكور 5 ملغ', 'bisoprolol'])('"%s" finds Concor', async (q) => {
    expect(names(await search(q))[0]).toBe('Concor (Bisoprolol)');
  });
  test.each(['انسولين', 'insulin', 'Insulen', 'انسولن', 'انسولين عربي'])('"%s" finds insulin products', async (q) => {
    const n = names(await search(q));
    expect(n).toContain('Insulin');
    expect(n.length).toBeGreaterThan(1);
  });
  test.each(['بنسلين', 'penicillin', 'Penicilin', 'بنسلين انجليزي'])('"%s" finds penicillin', async (q) => {
    expect(names(await search(q))).toContain('Penicillin V');
  });
  test.each([['فلامازين', 'Silver Sulfadiazine (Flamazine)'], ['كريم حروق', 'Silver Sulfadiazine (Flamazine)'], ['جرب', 'Permethrin Cream (Scabies)'],
    ['فنتولين', 'Salbutamol (Ventolin Inhaler)'], ['اوجمنتين', 'Augmentin (Amoxicillin + Clavulanate)']])('"%s" finds %s', async (q, expected) => {
    expect(names(await search(q))).toContain(expected);
  });
  test('gibberish returns nothing', async () => {
    const b = await search('xyzabcq');
    expect(b.matches).toHaveLength(0);
    expect(b.category).toBeNull();
  });
  test('typo sets did_you_mean', async () => {
    const b = await search('metfromin');
    expect(b.fuzzy).toBe(true);
    expect(b.did_you_mean.name_en).toBe('Metformin');
  });
});

describe('categories', () => {
  test('GET /categories lists categories with scarce counts', async () => {
    const r = await request(app).get('/api/categories');
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(catalog.categories.length);
    expect(r.body[0].scarce_count).toBeGreaterThan(0);
  });
  test('category medicines list scarce first', async () => {
    const cats = (await request(app).get('/api/categories')).body;
    const bp = cats.find((c) => c.name_en === 'Blood Pressure');
    const r = await request(app).get(`/api/categories/${bp.id}/medicines`);
    expect(r.body.medicines.length).toBe(bp.medicine_count);
    const flags = r.body.medicines.map((m) => (m.is_scarce ? 1 : 0));
    expect(flags).toEqual([...flags].sort((a, b) => b - a));
    expect(r.body.medicines.map((m) => m.name_en)).toContain('Concor (Bisoprolol)');
  });
  test('unknown category is 404', async () => {
    expect((await request(app).get('/api/categories/9999/medicines')).status).toBe(404);
  });
  test.each([['ضغط', 'Blood Pressure'], ['دواء الضغط', 'Blood Pressure'], ['السكري', 'Diabetes & Hormones'], ['القلب', 'Heart & Blood Thinners'],
    ['جلدية', 'Skin & Ointments'], ['مرهم', 'Skin & Ointments'], ['حروق', 'Burns & Wounds'], ['burns', 'Burns & Wounds']])('query "%s" opens category %s', async (q, en) => {
    const b = await search(q);
    expect(b.category.name_en).toBe(en);
    expect(b.category_medicines.length).toBeGreaterThan(3);
  });
});

describe('suggestions', () => {
  test('suggests medicines while typing', async () => {
    const r = await request(app).get('/api/search/suggest').query({ q: 'كونك' });
    expect(r.body.medicines[0].name_en).toBe('Concor (Bisoprolol)');
  });
  test('suggests categories', async () => {
    const r = await request(app).get('/api/search/suggest').query({ q: 'ضغ' });
    expect(r.body.categories.length).toBeGreaterThan(0);
  });
  test('empty query gives nothing', async () => {
    const r = await request(app).get('/api/search/suggest').query({ q: '' });
    expect(r.body.medicines).toHaveLength(0);
  });
  test('works with Latin typing for Arabic-named drug', async () => {
    const r = await request(app).get('/api/search/suggest').query({ q: 'conc' });
    expect(r.body.medicines.map((m) => m.name_en)).toContain('Concor (Bisoprolol)');
  });
});

describe('nearest pharmacy with user location', () => {
  const user = { lat: 31.5, lng: 34.46 }; // بجوار "قريبة"
  test('nearest is the closest pharmacy that actually has the medicine', async () => {
    const b = await search('concor', user);
    const m = b.matches[0];
    // "قريبة" أقرب لكن الدواء غير متوفر فيها، فالأقرب الفعلي هي "متوسطة"
    expect(m.nearest_pharmacy_id).toBe(stockedIn.pC);
    expect(m.pharmacies[0].pharmacy_id).toBe(stockedIn.pC);
    expect(m.pharmacies[m.pharmacies.length - 1].status).toBe('unavailable');
  });
  test('distances are returned and sorted', async () => {
    const m = (await search('concor', user)).matches[0];
    const stocked = m.pharmacies.filter((p) => p.status !== 'unavailable');
    expect(stocked[0].distance_km).toBeLessThan(stocked[1].distance_km);
    expect(stocked[0].distance_km).toBeGreaterThan(5);
  });
  test('pending pharmacies are hidden', async () => {
    const m = (await search('concor', user)).matches[0];
    expect(m.pharmacies.map((p) => p.pharmacy_id)).not.toContain(stockedIn.pD);
  });
  test('no location → no nearest, no distance', async () => {
    const m = (await search('concor')).matches[0];
    expect(m.nearest_pharmacy_id).toBeNull();
    expect(m.pharmacies[0].distance_km).toBeNull();
  });
  test('area filter works', async () => {
    const m = (await search('concor', { area: 'رفح' })).matches[0];
    expect(m.pharmacies).toHaveLength(1);
  });
  test('search by medicine_id and category_id', async () => {
    const b = (await request(app).get('/api/search').query({ medicine_id: stockedIn.concor, ...user })).body;
    expect(b.matches[0].medicine.name_en).toBe('Concor (Bisoprolol)');
    const cats = (await request(app).get('/api/categories')).body;
    const c = (await request(app).get('/api/search').query({ category_id: cats[0].id })).body;
    expect(c.category.id).toBe(cats[0].id);
  });
});
