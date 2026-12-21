# توثيق الـ API

كل الردود JSON. الأخطاء بصيغة `{ "error": "..." }`.
للمسارات المحمية أرسل الهيدر: `Authorization: Bearer <token>`

## عام (بدون تسجيل دخول)
| الطريقة | المسار | الوصف |
|---|---|---|
| GET | `/api/search?q=&area=&lat=&lng=` | بحث ذكي (أسماء تجارية/أخطاء إملائية/تطابق صوتي). يمكن استخدام `medicine_id=` أو `category_id=` بدل `q`. مع `lat,lng` تُحسب المسافة ويُحدَّد `nearest_pharmacy_id` (أقرب صيدلية يتوفر فيها الدواء). |
| GET | `/api/search/suggest?q=` | اقتراحات أثناء الكتابة: `{medicines[], categories[]}` |
| GET | `/api/categories` | الأقسام مع `medicine_count` و`scarce_count` |
| GET | `/api/categories/:id/medicines` | أدوية القسم (الشحيحة أولاً) مع `available_pharmacies` |
| GET | `/api/pharmacies?area=` | الصيدليات المعتمدة |
| GET | `/api/pharmacies/areas` | قائمة المناطق |
| GET | `/api/pharmacies/:id/medicines` | أدوية صيدلية وحالتها |
| GET | `/api/medicines` | كتالوج الأدوية |
| POST | `/api/reports` | بلاغ مواطن: `{pharmacy_id, medicine_id?, type}` حيث type = `out_of_stock` أو `pharmacy_closed` |

## المصادقة
| الطريقة | المسار | الجسم |
|---|---|---|
| POST | `/api/auth/register` | `{name,email,password,pharmacy:{name,area,address,phone,lat,lng}}` |
| POST | `/api/auth/login` | `{email,password}` ← `{token,user}` |
| GET | `/api/auth/me` | بيانات المستخدم وصيدليته |

## صيدلي / مشرف
| الطريقة | المسار | الوصف |
|---|---|---|
| POST | `/api/pharmacies/:id/medicines` | `{medicine_id,status}` إضافة دواء للصيدلية |
| PUT | `/api/pharmacies/:id/medicines/:medId` | `{status}` تحديث الحالة (available / low / unavailable) |
| DELETE | `/api/pharmacies/:id/medicines/:medId` | إزالة الدواء |
| POST | `/api/medicines` | `{name_ar,name_en,aliases,category_id}` إضافة دواء للكتالوج |
| PUT | `/api/pharmacies/:id` | `{name,area,address,phone,lat,lng}` تعديل بيانات الصيدلية وموقعها |

الصيدلي يدير صيدليته فقط (يعطي 403 لغيرها).

## مشرف فقط
| الطريقة | المسار | الوصف |
|---|---|---|
| GET | `/api/admin/pharmacies` | كل الصيدليات (معلّقة ومعتمدة) |
| POST | `/api/admin/pharmacies` | إضافة صيدلية معتمدة |
| PUT | `/api/admin/pharmacies/:id/approve` | الموافقة على صيدلية |
| DELETE | `/api/admin/pharmacies/:id` | حذف صيدلية |
| GET | `/api/admin/reports?status=pending` | البلاغات |
| PUT | `/api/admin/reports/:id` | `{status:"approved"|"rejected"}` |
| PUT | `/api/medicines/:id` | `{is_scarce,category_id,aliases}` تعديل علامة الشحّ والقسم |

## مثال
```
GET /api/search?q=كونكر&lat=31.5&lng=34.46
```
```json
{ "query": "كونكر", "fuzzy": false, "category": null,
  "matches": [{
    "medicine": { "id": 2, "name_ar": "كونكور (بيسوبرولول)", "name_en": "Concor (Bisoprolol)", "is_scarce": true },
    "nearest_pharmacy_id": 7,
    "pharmacies": [{ "pharmacy_id": 7, "name": "صيدلية النصيرات (تجريبية)", "status": "low", "distance_km": 14.3, "lat": 31.451, "lng": 34.393 }]
  }] }
```
