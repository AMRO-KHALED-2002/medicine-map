const db = require('../db');

const STATUSES = ['available', 'low', 'unavailable'];

const upsert = db.prepare(`
  INSERT INTO pharmacy_medicines (pharmacy_id, medicine_id, status, auto_flagged, updated_at, updated_by)
  VALUES (@pharmacyId, @medicineId, @status, @autoFlagged, datetime('now'), @userId)
  ON CONFLICT(pharmacy_id, medicine_id) DO UPDATE SET
    status = excluded.status,
    auto_flagged = excluded.auto_flagged,
    updated_at = excluded.updated_at,
    updated_by = excluded.updated_by
`);

const resolveReports = db.prepare(`
  UPDATE reports SET status = 'resolved'
  WHERE pharmacy_id = ? AND medicine_id = ? AND type = 'out_of_stock' AND status = 'pending'
`);

// تحديث يدوي من الصيدلي/المشرف: يمسح علامة التلقائي ويغلق البلاغات المعلّقة
function setStatusManual(pharmacyId, medicineId, status, userId) {
  db.transaction(() => {
    upsert.run({ pharmacyId, medicineId, status, autoFlagged: 0, userId });
    resolveReports.run(pharmacyId, medicineId);
  })();
}

// تحديث تلقائي بسبب البلاغات
function setStatusAuto(pharmacyId, medicineId) {
  upsert.run({ pharmacyId, medicineId, status: 'unavailable', autoFlagged: 1, userId: null });
}

module.exports = { STATUSES, setStatusManual, setStatusAuto };
