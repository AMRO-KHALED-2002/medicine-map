-- ============================================================
-- مخطط قاعدة البيانات: ميديسن ماب (Medicine Map)  (SQLite)
-- ============================================================

CREATE TABLE IF NOT EXISTS pharmacies (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  area        TEXT NOT NULL,
  address     TEXT,
  phone       TEXT,
  lat         REAL NOT NULL,
  lng         REAL NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('pharmacist','admin')),
  pharmacy_id    INTEGER REFERENCES pharmacies(id) ON DELETE CASCADE,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar     TEXT NOT NULL,
  name_en     TEXT NOT NULL UNIQUE,
  icon        TEXT NOT NULL DEFAULT '💊',
  keywords    TEXT NOT NULL DEFAULT '',   -- كلمات بحث مرتبطة بالقسم (عربي/إنجليزي)
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS medicines (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar     TEXT NOT NULL,
  name_en     TEXT NOT NULL UNIQUE,
  aliases     TEXT NOT NULL DEFAULT '',   -- أسماء تجارية وبديلة وأخطاء شائعة مفصولة بفاصلة
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  is_scarce   INTEGER NOT NULL DEFAULT 0, -- 1 = دواء شحيح/مفقود في غزة (يظهر أولاً في القسم)
  form        TEXT NOT NULL DEFAULT '',   -- الشكل الدوائي: أقراص، شراب، حقن...
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pharmacy_medicines (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  pharmacy_id   INTEGER NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  medicine_id   INTEGER NOT NULL REFERENCES medicines(id)  ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','low','unavailable')),
  auto_flagged  INTEGER NOT NULL DEFAULT 0,  -- 1 = غُيّرت الحالة تلقائياً بسبب بلاغات المواطنين
  updated_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE (pharmacy_id, medicine_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  pharmacy_id    INTEGER NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  medicine_id    INTEGER REFERENCES medicines(id) ON DELETE CASCADE, -- NULL عند بلاغ "الصيدلية مغلقة"
  type           TEXT NOT NULL CHECK (type IN ('out_of_stock','pharmacy_closed')),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','resolved')),
  reporter_hash  TEXT NOT NULL,            -- بصمة مجهولة للمُبلِّغ لمنع التكرار
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- فهرس medicines(category_id) يُنشأ في src/db.js بعد التأكد من وجود العمود
CREATE INDEX IF NOT EXISTS idx_pm_medicine   ON pharmacy_medicines(medicine_id);
CREATE INDEX IF NOT EXISTS idx_pm_pharmacy   ON pharmacy_medicines(pharmacy_id);
CREATE INDEX IF NOT EXISTS idx_reports_pair  ON reports(pharmacy_id, medicine_id, type, status);
CREATE INDEX IF NOT EXISTS idx_pharm_status  ON pharmacies(status, area);
