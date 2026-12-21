// تشغيل: npm run seed  (يمسح البيانات القديمة ويضيف الأقسام والأدوية وصيدليات تجريبية)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/db');

const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));

// صيدليات تجريبية بإحداثيات تقريبية داخل قطاع غزة (للعرض فقط وليست صيدليات حقيقية)
const pharmacies = [
  ['صيدلية الشفاء (تجريبية)', 'مدينة غزة - الرمال', 'شارع الوحدة', '0590000001', 31.5226, 34.4436],
  ['صيدلية الأمل (تجريبية)', 'مدينة غزة - الزيتون', 'شارع صلاح الدين', '0590000002', 31.4879, 34.4655],
  ['صيدلية الشجاعية (تجريبية)', 'مدينة غزة - الشجاعية', 'قرب المسجد', '0590000003', 31.4985, 34.4805],
  ['صيدلية جباليا (تجريبية)', 'جباليا', 'قرب السوق', '0590000004', 31.5322, 34.4833],
  ['صيدلية بيت لاهيا (تجريبية)', 'بيت لاهيا', 'الشارع الرئيسي', '0590000005', 31.5517, 34.4989],
  ['صيدلية بيت حانون (تجريبية)', 'بيت حانون', 'قرب المدرسة', '0590000006', 31.5392, 34.5365],
  ['صيدلية النصيرات (تجريبية)', 'النصيرات', 'الشارع الرئيسي', '0590000007', 31.451, 34.393],
  ['صيدلية البريج (تجريبية)', 'البريج', 'قرب المركز الصحي', '0590000008', 31.4432, 34.4029],
  ['صيدلية دير البلح (تجريبية)', 'دير البلح', 'شارع صلاح الدين', '0590000009', 31.418, 34.3503],
  ['صيدلية الرحمة (تجريبية)', 'خان يونس', 'قرب المستشفى', '0590000010', 31.3462, 34.3063],
  ['صيدلية الحياة (تجريبية)', 'خان يونس', 'شارع جمال عبد الناصر', '0590000011', 31.3411, 34.3039],
  ['صيدلية السلام (تجريبية)', 'رفح', 'وسط المدينة', '0590000012', 31.2969, 34.2436],
];

// مولّد أرقام شبه عشوائي ثابت (حتى تكون البيانات التجريبية متكررة)
function rnd(i, j) {
  const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// الأدوية الشحيحة أقل توفراً في البيانات التجريبية
function statusFor(scarce, r) {
  if (scarce) return r < 0.25 ? 'available' : r < 0.55 ? 'low' : 'unavailable';
  return r < 0.65 ? 'available' : r < 0.85 ? 'low' : 'unavailable';
}

db.transaction(() => {
  for (const t of ['reports', 'pharmacy_medicines', 'users', 'medicines', 'categories', 'pharmacies'])
    db.prepare(`DELETE FROM ${t}`).run();
  db.prepare('DELETE FROM sqlite_sequence').run();

  const insC = db.prepare('INSERT INTO categories (name_ar, name_en, icon, keywords, sort_order) VALUES (?,?,?,?,?)');
  const catId = {};
  catalog.categories.forEach((c, i) => {
    catId[c.key] = insC.run(c.name_ar, c.name_en, c.icon, c.keywords, i).lastInsertRowid;
  });

  const insM = db.prepare(
    'INSERT INTO medicines (name_ar, name_en, aliases, category_id, is_scarce, form) VALUES (?,?,?,?,?,?)'
  );
  const meds = catalog.medicines.map((m) => ({
    id: insM.run(m.ar, m.en, m.aliases, catId[m.cat], m.scarce ? 1 : 0, m.form || '').lastInsertRowid,
    scarce: !!m.scarce,
  }));

  const insP = db.prepare(
    "INSERT INTO pharmacies (name, area, address, phone, lat, lng, status) VALUES (?,?,?,?,?,?, 'approved')"
  );
  const pIds = pharmacies.map((p) => insP.run(...p).lastInsertRowid);

  const insPM = db.prepare('INSERT INTO pharmacy_medicines (pharmacy_id, medicine_id, status) VALUES (?,?,?)');
  pIds.forEach((pid, i) =>
    meds.forEach((m, j) => {
      if (rnd(i + 1, j + 101) < 0.72) insPM.run(pid, m.id, statusFor(m.scarce, rnd(i + 7, j + 3)));
    })
  );

  const insU = db.prepare('INSERT INTO users (name, email, password_hash, role, pharmacy_id) VALUES (?,?,?,?,?)');
  insU.run('المشرف', process.env.ADMIN_EMAIL || 'admin@example.com',
    bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10), 'admin', null);
  insU.run('صيدلي تجريبي', 'pharmacist@example.com', bcrypt.hashSync('pharma123', 10), 'pharmacist', pIds[0]);
  // حساب تجريبي لكل صيدلية: pharmacy1@example.com ... pharmacy12@example.com (كلمة المرور pharma123)
  const hash = bcrypt.hashSync('pharma123', 10);
  pIds.forEach((id, i) => insU.run('صيدلي ' + pharmacies[i][0], `pharmacy${i + 1}@example.com`, hash, 'pharmacist', id));
})();

console.log('✅ Seed done:', catalog.categories.length, 'categories,', catalog.medicines.length, 'medicines,', pharmacies.length, 'sample pharmacies.');
console.log('   Admin:      ', process.env.ADMIN_EMAIL || 'admin@example.com', '/', process.env.ADMIN_PASSWORD || 'admin123');
console.log('   Pharmacist: pharmacist@example.com / pharma123  (also pharmacy1..%d@example.com)', pharmacies.length);
