const db = require('./db');
const app = require('./app');

// أول تشغيل على استضافة جديدة: إن كانت القاعدة فارغة نحمّل البيانات التجريبية تلقائياً
if (!db.prepare('SELECT COUNT(*) AS n FROM medicines').get().n) {
  console.log('Empty database: loading sample data...');
  require('../database/seed');
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Medicine Map running on http://localhost:${PORT}`));
