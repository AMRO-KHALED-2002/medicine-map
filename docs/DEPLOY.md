# نشر ميديسن ماب على الإنترنت (Render.com – مجاني)

1. أنشئ حساباً على github.com وارفع المشروع (مجلد medicine-map كاملاً) إلى مستودع جديد.
   - لا ترفع `.env` ولا ملف `*.db` (مستثنيان في .gitignore).
2. أنشئ حساباً على render.com بحساب GitHub.
3. New + ← **Blueprint** ← اختر المستودع ← يقرأ `render.yaml` تلقائياً. (أو New + ← Web Service وضع: Build `npm install`، Start `npm start`.)
4. في Environment اكتب `ADMIN_PASSWORD` (كلمة مرور قوية للمدير). `JWT_SECRET` يُولَّد تلقائياً.
5. بعد النشر تحصل على رابط مثل `https://medicine-map.onrender.com`. إن كان الاسم مأخوذاً اختر اسماً آخر.
6. أول تشغيل يحمّل البيانات التجريبية تلقائياً (قاعدة فارغة ← seed).

## ملاحظات الخطة المجانية
- تنام الصفحة بعد ~15 دقيقة خمول، وأول فتح يأخذ حوالي دقيقة. افتحها قبل العرض بدقائق.
- قاعدة SQLite تُمسح عند كل إعادة نشر/تشغيل، فتعود البيانات التجريبية. (للاستمرارية تلزم خطة مدفوعة بقرص دائم.)
- حسابات المدير: البريد `ADMIN_EMAIL` وكلمة `ADMIN_PASSWORD`. حساب الصيدلي التجريبي pharmacist@example.com موجود بكلمة مرور معروفة؛ **احذفه أو غيّره قبل نشر علني** إن أردت.

## الظهور في جوجل
1. استبدل `YOUR-SITE.onrender.com` برابطك في `public/robots.txt` و`public/sitemap.xml`.
2. افتح search.google.com/search-console ← Add property ← URL prefix ← رابطك.
3. اختر التحقق بوسم HTML، وضع الوسم داخل `<head>` في `public/index.html` (مكانه معلَّم بتعليق)، وانشر ثم اضغط Verify.
4. من Sitemaps أضف `sitemap.xml`، ومن URL Inspection اطلب Request indexing.
5. يستغرق الظهور من أيام إلى أسابيع.

## مفتاح خرائط جوجل (اختياري)
قيّد المفتاح في Google Cloud بـ HTTP referrers: `https://رابطك/*`، وضعه في `public/js/config.js`. بدونه تعمل خرائط OpenStreetMap.
