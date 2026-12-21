# مخطط قاعدة البيانات (ERD)

> يظهر الرسم تلقائياً على GitHub وفي VS Code (إضافة Markdown Preview Mermaid Support).

```mermaid
erDiagram
    PHARMACIES ||--o{ USERS : "يعمل فيها"
    PHARMACIES ||--o{ PHARMACY_MEDICINES : "تخزّن"
    CATEGORIES |o--o{ MEDICINES : "تصنّف"
    MEDICINES  ||--o{ PHARMACY_MEDICINES : "موجود في"
    USERS      ||--o{ PHARMACY_MEDICINES : "حدّث"
    PHARMACIES ||--o{ REPORTS : "بلاغ عن"
    MEDICINES  |o--o{ REPORTS : "بلاغ عن"

    PHARMACIES {
        int id PK
        text name
        text area
        text address
        text phone
        real lat
        real lng
        text status "pending | approved"
        text created_at
    }
    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role "pharmacist | admin"
        int pharmacy_id FK "NULL للمشرف"
        text created_at
    }
    CATEGORIES {
        int id PK
        text name_ar
        text name_en UK
        text icon
        text keywords "كلمات بحث القسم"
        int sort_order
    }
    MEDICINES {
        int id PK
        text name_ar
        text name_en UK
        text aliases "أسماء تجارية وأخطاء شائعة"
        int category_id FK "NULL مسموح"
        int is_scarce "0 | 1 شحيح في غزة"
        text form "الشكل الدوائي"
        text created_at
    }
    PHARMACY_MEDICINES {
        int id PK
        int pharmacy_id FK
        int medicine_id FK
        text status "available | low | unavailable"
        int auto_flagged "0 | 1"
        text updated_at
        int updated_by FK "NULL إذا تلقائي"
    }
    REPORTS {
        int id PK
        int pharmacy_id FK
        int medicine_id FK "NULL عند: الصيدلية مغلقة"
        text type "out_of_stock | pharmacy_closed"
        text status "pending | approved | rejected | resolved"
        text reporter_hash
        text created_at
    }
```

## شرح العلاقات

| العلاقة | النوع | المعنى |
|---|---|---|
| pharmacies ← users | 1:N | صيدلية واحدة قد يكون لها أكثر من مستخدم. المشرف بلا صيدلية. |
| pharmacies ↔ medicines | N:M عبر `pharmacy_medicines` | كل صيدلية فيها أدوية كثيرة، والدواء يوجد في صيدليات كثيرة. الحالة تُخزَّن في الجدول الوسيط. |
| categories ← medicines | 1:N (اختياري) | كل دواء يتبع قسماً واحداً (ON DELETE SET NULL). |
| pharmacies ← reports | 1:N | البلاغات تخص صيدلية. |
| medicines ← reports | 1:N (اختياري) | بلاغ "نفد الدواء" يخص دواءً، أما "الصيدلية مغلقة" فلا. |

## قواعد مهمة
- `UNIQUE(pharmacy_id, medicine_id)`: لا يتكرر نفس الدواء في نفس الصيدلية.
- `auto_flagged = 1` تعني أن النظام غيّر الحالة بعد وصول 3 بلاغات مستقلة، وتُمسح عندما يحدّثها الصيدلي.
- `reporter_hash` بصمة مجهولة (IP + المتصفح) لمنع تكرار البلاغ من نفس الشخص خلال 24 ساعة.
- الصيدلية الجديدة `pending` ولا تظهر في البحث إلا بعد موافقة المشرف.
- `lat`/`lng` في `pharmacies` يحدّدهما الصيدلي بالضغط على خريطة جوجل (مع التحقق: خط العرض ضمن ±90 والطول ضمن ±180).
- `is_scarce` تقدير مبدئي لندرة الدواء في غزة؛ يعدّله المشرف.
