const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const isTest = process.env.NODE_ENV === 'test';
const file = isTest
  ? ':memory:'
  : process.env.DB_PATH || path.join(__dirname, '..', 'database', 'medicine-map.db');

const db = new Database(file);
db.pragma('foreign_keys = ON');
if (!isTest) db.pragma('journal_mode = WAL');

db.exec(fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8'));

// ترحيل قواعد البيانات القديمة (قبل إضافة الأقسام) دون فقدان البيانات
const cols = db.prepare('PRAGMA table_info(medicines)').all().map((c) => c.name);
if (!cols.includes('category_id')) db.exec('ALTER TABLE medicines ADD COLUMN category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL');
if (!cols.includes('is_scarce')) db.exec('ALTER TABLE medicines ADD COLUMN is_scarce INTEGER NOT NULL DEFAULT 0');
if (!cols.includes('form')) db.exec("ALTER TABLE medicines ADD COLUMN form TEXT NOT NULL DEFAULT ''");
db.exec('CREATE INDEX IF NOT EXISTS idx_med_category ON medicines(category_id)');

module.exports = db;
