const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const db = require('../src/db');
const { matchScore, normalize } = require('../src/utils/text');

let pharmacist, otherToken, adminToken, pid1, pid2, medId;

beforeAll(async () => {
  pid1 = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('P1','غزة',31.5,34.46,'approved')").run().lastInsertRowid;
  pid2 = db.prepare("INSERT INTO pharmacies (name,area,lat,lng,status) VALUES ('P2','رفح',31.29,34.24,'approved')").run().lastInsertRowid;
  medId = db.prepare("INSERT INTO medicines (name_ar,name_en,aliases) VALUES ('باراسيتامول','Paracetamol','بنادول,panadol')").run().lastInsertRowid;
  db.prepare("INSERT INTO pharmacy_medicines (pharmacy_id,medicine_id,status) VALUES (?,?,'available')").run(pid1, medId);
  const h = bcrypt.hashSync('secret123', 4);
  db.prepare("INSERT INTO users (name,email,password_hash,role,pharmacy_id) VALUES ('ph','ph@t.com',?,'pharmacist',?)").run(h, pid1);
  db.prepare("INSERT INTO users (name,email,password_hash,role,pharmacy_id) VALUES ('ph2','ph2@t.com',?,'pharmacist',?)").run(h, pid2);
  db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES ('ad','ad@t.com',?,'admin')").run(h);
  pharmacist = (await request(app).post('/api/auth/login').send({ email: 'ph@t.com', password: 'secret123' })).body.token;
  otherToken = (await request(app).post('/api/auth/login').send({ email: 'ph2@t.com', password: 'secret123' })).body.token;
  adminToken = (await request(app).post('/api/auth/login').send({ email: 'ad@t.com', password: 'secret123' })).body.token;
});

describe('text utils', () => {
  test('normalize unifies Arabic letters', () => {
    expect(normalize('أُسبرين')).toBe(normalize('اسبرين'));
  });
  test('typo within tolerance matches', () => {
    expect(matchScore('paracetamul', 'Paracetamol')).not.toBeNull();
    expect(matchScore('xyz', 'Paracetamol')).toBeNull();
  });
});

describe('search', () => {
  test.each(['paracetamol', 'باراسيتامول', 'panadol', 'paracetamul'])('finds "%s"', async (q) => {
    const res = await request(app).get('/api/search').query({ q });
    expect(res.status).toBe(200);
    expect(res.body.matches[0].medicine.name_en).toBe('Paracetamol');
    expect(res.body.matches[0].pharmacies).toHaveLength(1);
  });
  test('requires q', async () => {
    expect((await request(app).get('/api/search')).status).toBe(400);
  });
  test('distance is returned when position given', async () => {
    const res = await request(app).get('/api/search').query({ q: 'paracetamol', lat: 31.5, lng: 34.46 });
    expect(res.body.matches[0].pharmacies[0].distance_km).toBeLessThan(1);
  });
});

describe('pharmacy location (map picker)', () => {
  const reg = (pharmacy) => request(app).post('/api/auth/register').send({ name: 'x', email: `r${Math.random()}@t.com`, password: 'secret123', pharmacy });
  test('registration needs a valid map location', async () => {
    expect((await reg({ name: 'N', area: 'غزة' })).status).toBe(400);
    expect((await reg({ name: 'N', area: 'غزة', lat: 120, lng: 34 })).status).toBe(400);
    expect((await reg({ name: 'N', area: 'غزة', lat: '', lng: '' })).status).toBe(400);
    expect((await reg({ name: 'N', area: 'غزة', lat: 31.5, lng: 34.4 })).status).toBe(201);
  });
  test('new pharmacy is pending and hidden from the public list', async () => {
    const r = await reg({ name: 'HiddenPh', area: 'غزة', lat: 31.5, lng: 34.4 });
    expect(r.status).toBe(201);
    const list = (await request(app).get('/api/pharmacies')).body;
    expect(list.map((p) => p.name)).not.toContain('HiddenPh');
  });
  test('pharmacist can move own pharmacy pin; others cannot', async () => {
    const ok = await request(app).put(`/api/pharmacies/${pid1}`).set('Authorization', `Bearer ${pharmacist}`).send({ lat: 31.51, lng: 34.47 });
    expect(ok.status).toBe(200);
    expect(ok.body.lat).toBe(31.51);
    const no = await request(app).put(`/api/pharmacies/${pid1}`).set('Authorization', `Bearer ${otherToken}`).send({ lat: 31.6, lng: 34.5 });
    expect(no.status).toBe(403);
    const bad = await request(app).put(`/api/pharmacies/${pid1}`).set('Authorization', `Bearer ${pharmacist}`).send({ lat: 999, lng: 34.5 });
    expect(bad.status).toBe(400);
    const anon = await request(app).put(`/api/pharmacies/${pid1}`).send({ lat: 31.6, lng: 34.5 });
    expect(anon.status).toBe(401);
  });
  test('admin adds pharmacy only with valid location', async () => {
    const bad = await request(app).post('/api/admin/pharmacies').set('Authorization', `Bearer ${adminToken}`).send({ name: 'A', area: 'غزة' });
    expect(bad.status).toBe(400);
    const ok = await request(app).post('/api/admin/pharmacies').set('Authorization', `Bearer ${adminToken}`).send({ name: 'A', area: 'غزة', lat: 31.4, lng: 34.3 });
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe('approved');
  });
  test('new medicine can be added with a category', async () => {
    const cat = db.prepare("INSERT INTO categories (name_ar,name_en) VALUES ('قسم','Cat')").run().lastInsertRowid;
    const r = await request(app).post('/api/medicines').set('Authorization', `Bearer ${pharmacist}`).send({ name_ar: 'دواء جديد', name_en: 'NewMed', category_id: cat });
    expect(r.status).toBe(201);
    expect(r.body.category_id).toBe(Number(cat));
    expect(r.body.is_scarce).toBe(0); // الصيدلي لا يحدد علامة الشحّ
  });
});

describe('auth & permissions', () => {
  test('wrong password rejected', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'ph@t.com', password: 'nope' });
    expect(r.status).toBe(401);
  });
  test('update requires login', async () => {
    const r = await request(app).put(`/api/pharmacies/${pid1}/medicines/${medId}`).send({ status: 'low' });
    expect(r.status).toBe(401);
  });
  test('pharmacist can update own pharmacy', async () => {
    const r = await request(app).put(`/api/pharmacies/${pid1}/medicines/${medId}`)
      .set('Authorization', `Bearer ${pharmacist}`).send({ status: 'low' });
    expect(r.status).toBe(200);
  });
  test('pharmacist cannot update another pharmacy', async () => {
    const r = await request(app).put(`/api/pharmacies/${pid1}/medicines/${medId}`)
      .set('Authorization', `Bearer ${otherToken}`).send({ status: 'low' });
    expect(r.status).toBe(403);
  });
  test('admin routes need admin', async () => {
    const r = await request(app).get('/api/admin/reports').set('Authorization', `Bearer ${pharmacist}`);
    expect(r.status).toBe(403);
  });
});

describe('reports', () => {
  test('3 independent reports flag medicine as unavailable', async () => {
    let last;
    for (let i = 0; i < 3; i++) {
      last = await request(app).post('/api/reports').set('User-Agent', `agent-${i}`)
        .send({ pharmacy_id: pid1, medicine_id: medId, type: 'out_of_stock' });
      expect(last.status).toBe(201);
    }
    expect(last.body.flagged).toBe(true);
    const row = db.prepare('SELECT status, auto_flagged FROM pharmacy_medicines WHERE pharmacy_id=? AND medicine_id=?').get(pid1, medId);
    expect(row).toEqual({ status: 'unavailable', auto_flagged: 1 });
  });
  test('same reporter cannot repeat', async () => {
    const r = await request(app).post('/api/reports').set('User-Agent', 'agent-0')
      .send({ pharmacy_id: pid1, medicine_id: medId, type: 'out_of_stock' });
    expect(r.status).toBe(409);
  });
  test('pharmacist update clears the flag', async () => {
    await request(app).put(`/api/pharmacies/${pid1}/medicines/${medId}`)
      .set('Authorization', `Bearer ${pharmacist}`).send({ status: 'available' });
    const row = db.prepare('SELECT status, auto_flagged FROM pharmacy_medicines WHERE pharmacy_id=? AND medicine_id=?').get(pid1, medId);
    expect(row).toEqual({ status: 'available', auto_flagged: 0 });
  });
  test('admin can approve a pharmacy', async () => {
    const id = db.prepare("INSERT INTO pharmacies (name,area,lat,lng) VALUES ('New','غزة',31,34)").run().lastInsertRowid;
    const r = await request(app).put(`/api/admin/pharmacies/${id}/approve`).set('Authorization', `Bearer ${adminToken}`);
    expect(r.status).toBe(200);
    expect(db.prepare('SELECT status FROM pharmacies WHERE id=?').get(id).status).toBe('approved');
  });
});
