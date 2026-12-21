# تقسيم الملفات على الأعضاء

| العضو | ملفاته | ماذا يطوّر لاحقاً |
|---|---|---|
| **1 — الواجهة** | `public/` كاملاً (`index.html`, `pharmacist.html`, `admin.html`, `css/`, `js/common.js`, `js/picker.js`) | تحسين التصميم، إضافة ترجمات في `js/common.js`، (اختياري) إعادة البناء بـ React |
| **2 — الخادم والبيانات** | `database/` (بما فيها `catalog.json`), `src/db.js`, `src/routes/auth.js`, `pharmacies.js`, `medicines.js`, `categories.js`, `admin.js`, `src/middleware/`, `src/services/`, `docs/API.md`, `docs/ERD.md` | Swagger، استعلامات أسرع، إضافة جداول |
| **3 — البحث والخريطة والبلاغات والاختبارات** | `src/utils/text.js`, `src/services/searchService.js`, `src/routes/search.js`, `src/routes/reports.js`, `public/js/search.js` (الخريطة والاقتراحات), `tests/` | تحسين خوارزمية البحث، قواعد البلاغات، المزيد من الاختبارات |

## قواعد العمل على GitHub
1. كل عضو ينشئ فرعاً خاصاً: `git checkout -b feature/اسم-الميزة`
2. لا أحد يعدّل ملفات غيره دون إخباره.
3. بعد كل ميزة: `git add .` ثم `git commit -m "..."` ثم `git push` ثم Pull Request.
4. قبل البدء كل يوم: `git pull origin main`.
