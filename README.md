# 🧃 مزاجيك — Mazajik Platform
منصة توصيل مشروبات وسناكس سورية — 4 تطبيقات مترابطة بـ Supabase PostgreSQL

## ✅ حالة المشروع
كل شيء جاهز ومُهيَّأ مسبقاً — Supabase، قاعدة البيانات، الحسابات، وتطبيقات الموبايل.
الخطوة الوحيدة المتبقية هي **رفع لوحة الأدمن على الاستضافة**.

---

## 📁 هيكل الملفات
```
mazajik/
├── mazajik_schema.sql        ← قاعدة البيانات (مُشغَّلة مسبقاً على Supabase)
├── mazajik_supabase.js       ← كل الـ API + Real-time + React Hooks
├── mazajik_customer.jsx      ← تطبيق العميل  (بنفسجي #1A0F3C)
├── mazajik_store.jsx         ← لوحة المتجر   (أخضر #0A3D2E)
├── mazajik_driver.jsx        ← تطبيق السائق  (ليلي #0F1923)
├── mazajik_admin.jsx         ← لوحة المسؤول  (بنفسجي عميق #1E1B4B)
├── APKs/                     ← تطبيقات الموبايل الجاهزة للتثبيت
│   ├── mazajik_customer.apk
│   ├── mazajik_store.apk
│   └── mazajik_driver.apk
├── dist/admin/               ← لوحة الأدمن المبنية — جاهزة للرفع
├── package.json
├── vite.config.js
└── .env                      ← متغيرات البيئة (مُهيَّأة مسبقاً)
```

---

## 🚀 الخطوة الوحيدة المتبقية — رفع لوحة الأدمن

### على Hostinger
1. ادخل على **hPanel** → **File Manager**
2. افتح مجلد `public_html`
3. ارفع كل محتويات مجلد `dist/admin/` مباشرةً داخله
4. تأكد أن ملف `.htaccess` موجود (موجود داخل المجلد)

---

## 📱 تطبيقات الموبايل
ملفات APK جاهزة في مجلد `APKs/` — ثبّتها مباشرةً على الأجهزة.

---

## 🔑 بيانات الدخول

### لوحة الأدمن
| | |
|-|-|
| اسم المستخدم | `admin` |
| كلمة المرور | `superadmin` |

> يمكن تغييرهما من داخل اللوحة: **إدارة المسؤولين ← تغيير بياناتي**

---

## 🏗️ Tech Stack
- **Frontend:** React 18 + Vite
- **Backend:** Supabase (PostgreSQL + Real-time + Auth + Storage)
- **Maps:** Mapbox (تتبع السائق)
- **Notifications:** Firebase FCM
- **Mobile:** Capacitor (Android)
- **Language:** Arabic RTL — خط Cairo

---

*مزاجيك — نحو تجربة توصيل تعكس ذوقك ومزاجك الخاص 🧃*
