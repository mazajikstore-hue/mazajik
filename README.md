# 🧃 مزاجيك — Mazajik Platform

منصة توصيل مشروبات وسناكس سورية — 4 تطبيقات مترابطة بـ Supabase PostgreSQL

---

## 📁 هيكل الملفات

```
mazajik/
├── mazajik_schema.sql        ← قاعدة البيانات (شغّله في Supabase مرة واحدة)
├── mazajik_supabase.js       ← كل الـ API + Real-time + React Hooks
├── mazajik_customer.jsx      ← تطبيق العميل  (بنفسجي #1A0F3C)
├── mazajik_store.jsx         ← لوحة المتجر   (أخضر #0A3D2E)
├── mazajik_driver.jsx        ← تطبيق السائق  (ليلي #0F1923)
├── mazajik_admin.jsx         ← لوحة المسؤول  (بنفسجي عميق #1E1B4B)
├── package.json
├── vite.config.js
└── .env.example
```

---

## 🚀 خطوات التشغيل

### 1. إعداد Supabase

```bash
# 1. أنشئ مشروع جديد على supabase.com
# 2. انتقل إلى SQL Editor → New Query
# 3. الصق محتوى mazajik_schema.sql وشغّله
# 4. انتقل إلى Database → Replication → فعّل Real-time على:
#    orders, deliveries, messages, drivers
```

### 2. إعداد متغيرات البيئة

```bash
cp .env.example .env
# عدّل القيم في .env:
# VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY
# تجدهما في: Supabase → Settings → API
```

### 3. تثبيت المكتبات

```bash
npm install
```

### 4. هيكلة الملفات في المشروع

```
src/
├── customer/
│   ├── main.jsx      ← import MazajikApp from '../../mazajik_customer'
│   └── index.html
├── store/
│   ├── main.jsx      ← import StoreApp from '../../mazajik_store'
│   └── index.html
├── driver/
│   ├── main.jsx      ← import DriverApp from '../../mazajik_driver'
│   └── index.html
└── admin/
    ├── main.jsx      ← import AdminApp from '../../mazajik_admin'
    └── index.html
```

### 5. تشغيل التطبيقات

```bash
# كل تطبيق في terminal منفصل:
APP=customer npm run dev   # http://localhost:3000
APP=store    npm run dev   # http://localhost:3001
APP=driver   npm run dev   # http://localhost:3002
APP=admin    npm run dev   # http://localhost:3003
```

---

## 👤 إنشاء المستخدمين للاختبار

### إنشاء مسؤول (Admin)

```sql
-- في Supabase SQL Editor بعد إنشاء المستخدم يدوياً من Authentication → Users:
UPDATE public.profiles SET role = 'admin' WHERE phone = '0911111111';
```

### إنشاء متجر

```sql
-- 1. أنشئ المستخدم من Authentication → Add User
-- 2. شغّل في SQL Editor:
UPDATE public.profiles SET role = 'store' WHERE id = 'USER_ID_HERE';
INSERT INTO public.stores (owner_id, name, city, location, phone, lat, lng)
VALUES ('USER_ID_HERE', 'متجر مزاجيك الرئيسي', 'دمشق', 'المزة، شارع الجامعة', '011 234 5678', 33.4989, 36.2021);
```

### إنشاء سائق

```sql
UPDATE public.profiles SET role = 'driver' WHERE id = 'DRIVER_USER_ID';
INSERT INTO public.drivers (id, vehicle_type, vehicle_model, plate_number, zone)
VALUES ('DRIVER_USER_ID', 'دراجة نارية', 'دايهاتسو شاريد', 'ABC 1234', 'دمشق');
```

---

## 🗄️ جداول قاعدة البيانات

| الجدول | الوصف |
|--------|-------|
| `profiles` | بيانات المستخدمين (customer / store / driver / admin) |
| `stores` | المتاجر الشريكة |
| `products` | المنتجات مع المخزون |
| `categories` | فئات المنتجات |
| `orders` | الطلبات (رقم تسلسلي MZ-XXXX) |
| `order_items` | تفاصيل منتجات كل طلب |
| `drivers` | بيانات السائقين + الموقع الحي |
| `deliveries` | عمليات التوصيل + تتبع GPS |
| `payments` | المدفوعات |
| `reviews` | تقييمات المنتجات |
| `offers` | أكواد الخصم والعروض |
| `messages` | شات العميل-السائق |
| `zones` | مناطق التوصيل + الرسوم |

---

## ⚡ Real-time Subscriptions

| الحدث | الجدول | من يستمع |
|-------|--------|----------|
| طلب جديد | `orders` | المتجر، السائقون |
| تحديث حالة الطلب | `orders` | العميل |
| تحديث موقع السائق | `deliveries` | العميل |
| رسالة جديدة | `messages` | العميل، السائق |

---

## 📱 نشر التطبيقات

### Web (Vercel / Netlify)
```bash
APP=customer npm run build  # dist/customer/
APP=admin    npm run build  # dist/admin/
```

### Mobile (Capacitor)
```bash
npm install @capacitor/core @capacitor/ios @capacitor/android
npx cap init
APP=customer npm run build
npx cap add android
npx cap copy
npx cap open android
```

---

## 🔑 Supabase RLS Summary

- **العملاء**: يرون فقط طلباتهم ومنتجاتهم
- **المتاجر**: يديرون منتجاتهم وطلباتهم فقط
- **السائقون**: يرون ويعدّلون عمليات التوصيل المخصصة لهم
- **المسؤولون**: وصول كامل لكل البيانات

---

## 🏗️ Tech Stack

- **Frontend**: React 18 + Vite
- **Backend**: Supabase (PostgreSQL + Real-time + Auth + Storage)
- **Maps**: Google Maps API (تتبع السائق)
- **Notifications**: Firebase FCM
- **Language**: Arabic RTL — خط Cairo

---

*مزاجيك — نحو تجربة توصيل تعكس ذوقك ومزاجك الخاص 🧃*
