# تقسيم العمل على أعضاء الفريق (4 أعضاء)

| العضو | الدور | الملفات | ما يشرحه في المناقشة |
|---|---|---|---|
| **عمرو خالد نبهان** | قائد الفريق | `src/app.js`, `src/middleware/auth.js`, `src/routes/auth.js`, `src/routes/admin.js`, `tests/api.test.js`, `README.md`, `docs/TEAM.md` | الفكرة والمعمارية، تسجيل الدخول والصلاحيات (JWT)، لوحة المدير، الاختبارات، تشغيل العرض، GitHub |
| **عبد الله لبد** | قاعدة البيانات وواجهات البيانات | `database/schema.sql`, `database/seed.js`, `src/db.js`, `src/routes/pharmacies.js`, `medicines.js`, `categories.js`, `reports.js`, `src/services/stock.js`, `docs/ERD.md`, `docs/API.md` | الجداول والعلاقات، البلاغات وقاعدة 3 بلاغات، المخزون |
| **طلحة صيام** | البحث الذكي والأقسام | `src/utils/text.js`, `src/services/searchService.js`, `src/routes/search.js`, `database/catalog.json`, `tests/search.test.js` | خوارزمية البحث، الاقتراحات، أقرب صيدلية |
| **محمود لبد** | الواجهة والخريطة | `public/` كاملاً (بما فيها `osm-shim.js`) | الشاشات، الخريطة، اللغتان، لقطات الشاشة، العرض التقديمي |

## قواعد العمل على GitHub
1. كل عضو ينشئ فرعاً خاصاً: `git checkout -b feature/اسم-الميزة`
2. لا أحد يعدّل ملفات غيره دون إخباره.
3. بعد كل ميزة: `git add .` ثم `git commit -m "..."` ثم `git push` ثم Pull Request.
4. قبل البدء كل يوم: `git pull origin main`.
