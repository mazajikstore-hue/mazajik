
-- ══════════════════════════════════════════════════════════════
--  مزاجيك — Mazajik Platform Database Schema
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ══════════════════════════════════════════════════════════════

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Clean slate (safe drop order) ────────────────────────────
DROP TABLE IF EXISTS public.messages    CASCADE;
DROP TABLE IF EXISTS public.reviews     CASCADE;
DROP TABLE IF EXISTS public.deliveries  CASCADE;
DROP TABLE IF EXISTS public.payments    CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders      CASCADE;
DROP TABLE IF EXISTS public.offers      CASCADE;
DROP TABLE IF EXISTS public.products    CASCADE;
DROP TABLE IF EXISTS public.categories  CASCADE;
DROP TABLE IF EXISTS public.drivers     CASCADE;
DROP TABLE IF EXISTS public.stores      CASCADE;
DROP TABLE IF EXISTS public.zones       CASCADE;
DROP TABLE IF EXISTS public.profiles    CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user()    CASCADE;
DROP FUNCTION IF EXISTS public.increment_sold(UUID, INT) CASCADE;
DROP FUNCTION IF EXISTS public.generate_order_number() CASCADE;
DROP SEQUENCE IF EXISTS public.order_seq;

-- ══════════════════════════════════════════════════════════════
--  TABLES
-- ══════════════════════════════════════════════════════════════

-- ── Profiles (extends auth.users) ────────────────────────────
CREATE TABLE public.profiles (
  id          UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name        TEXT NOT NULL,
  phone       TEXT UNIQUE,
  address     TEXT,
  role        TEXT NOT NULL DEFAULT 'customer'
              CHECK (role IN ('customer','store','driver','admin')),
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Zones / Geofencing ────────────────────────────────────────
CREATE TABLE public.zones (
  id           SERIAL PRIMARY KEY,
  city         TEXT NOT NULL DEFAULT 'دمشق',
  zone_name    TEXT NOT NULL,
  delivery_fee INTEGER NOT NULL DEFAULT 2000,
  is_active    BOOLEAN DEFAULT TRUE,
  coordinates  JSONB
);

-- ── Stores ────────────────────────────────────────────────────
CREATE TABLE public.stores (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id      UUID REFERENCES public.profiles(id),
  name          TEXT NOT NULL,
  city          TEXT DEFAULT 'دمشق',
  location      TEXT,
  lat           DECIMAL(10,8),
  lng           DECIMAL(11,8),
  phone         TEXT,
  working_hours TEXT DEFAULT '9:00 ص – 12:00 م',
  is_open       BOOLEAN DEFAULT TRUE,
  is_active     BOOLEAN DEFAULT TRUE,
  rating        DECIMAL(3,2) DEFAULT 5.0,
  review_count  INTEGER DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── Categories ────────────────────────────────────────────────
CREATE TABLE public.categories (
  id        SERIAL PRIMARY KEY,
  name      TEXT NOT NULL,
  emoji     TEXT,
  color     TEXT DEFAULT '#FF6635',
  parent_id INTEGER REFERENCES public.categories(id)
);

-- ── Products ──────────────────────────────────────────────────
CREATE TABLE public.products (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id     UUID REFERENCES public.stores(id) ON DELETE CASCADE,
  category_id  INTEGER REFERENCES public.categories(id),
  name         TEXT NOT NULL,
  description  TEXT,
  price        INTEGER NOT NULL CHECK (price > 0),
  size         TEXT,
  image_url    TEXT,
  emoji        TEXT DEFAULT '🥤',
  stock        INTEGER NOT NULL DEFAULT 100 CHECK (stock >= 0),
  is_active    BOOLEAN DEFAULT TRUE,
  badge        TEXT,
  badge_color  TEXT,
  rating       DECIMAL(3,2) DEFAULT 5.0,
  review_count INTEGER DEFAULT 0,
  sold_count   INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Order sequence (for human-readable numbers) ───────────────
CREATE SEQUENCE public.order_seq START 7800 INCREMENT 1;

-- ── Orders ────────────────────────────────────────────────────
CREATE TABLE public.orders (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_number     TEXT UNIQUE DEFAULT 'MZ-' || nextval('order_seq'),
  user_id          UUID REFERENCES public.profiles(id),
  store_id         UUID REFERENCES public.stores(id),
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN (
                     'pending','confirmed','preparing',
                     'picked_up','on_the_way','delivered','cancelled'
                   )),
  subtotal         INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_fee     INTEGER NOT NULL DEFAULT 2000,
  discount         INTEGER DEFAULT 0,
  total            INTEGER NOT NULL CHECK (total >= 0),
  delivery_address TEXT NOT NULL,
  delivery_lat     DECIMAL(10,8),
  delivery_lng     DECIMAL(11,8),
  notes            TEXT,
  payment_method   TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash','card','wallet')),
  promo_code       TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at     TIMESTAMPTZ,
  delivered_at     TIMESTAMPTZ
);

-- ── Order Items ───────────────────────────────────────────────
CREATE TABLE public.order_items (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id        UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id      UUID REFERENCES public.products(id),
  product_name    TEXT NOT NULL,
  product_price   INTEGER NOT NULL,
  product_emoji   TEXT,
  quantity        INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  subtotal        INTEGER NOT NULL
);

-- ── Drivers ───────────────────────────────────────────────────
CREATE TABLE public.drivers (
  id              UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  vehicle_type    TEXT DEFAULT 'دراجة نارية',
  vehicle_model   TEXT,
  plate_number    TEXT UNIQUE,
  zone            TEXT DEFAULT 'دمشق',
  is_available    BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  current_lat     DECIMAL(10,8),
  current_lng     DECIMAL(11,8),
  rating          DECIMAL(3,2) DEFAULT 5.0,
  total_orders    INTEGER DEFAULT 0,
  total_earnings  INTEGER DEFAULT 0,
  accept_rate     INTEGER DEFAULT 100 CHECK (accept_rate BETWEEN 0 AND 100),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Deliveries ────────────────────────────────────────────────
CREATE TABLE public.deliveries (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id        UUID REFERENCES public.orders(id) ON DELETE CASCADE UNIQUE,
  driver_id       UUID REFERENCES public.drivers(id),
  status          TEXT NOT NULL DEFAULT 'assigned'
                  CHECK (status IN (
                    'assigned','heading_to_store','picked_up','on_the_way','delivered'
                  )),
  driver_lat      DECIMAL(10,8),
  driver_lng      DECIMAL(11,8),
  tracking_token  TEXT DEFAULT gen_random_uuid()::TEXT,
  driver_earn     INTEGER DEFAULT 0,
  tip             INTEGER DEFAULT 0,
  assigned_at     TIMESTAMPTZ DEFAULT NOW(),
  picked_up_at    TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ
);

-- ── Payments ──────────────────────────────────────────────────
CREATE TABLE public.payments (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id       UUID REFERENCES public.orders(id) ON DELETE CASCADE UNIQUE,
  amount         INTEGER NOT NULL CHECK (amount >= 0),
  method         TEXT DEFAULT 'cash',
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','completed','refunded')),
  transaction_id TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── Reviews ───────────────────────────────────────────────────
CREATE TABLE public.reviews (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES public.profiles(id),
  product_id  UUID REFERENCES public.products(id),
  order_id    UUID REFERENCES public.orders(id),
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, order_id, product_id)
);

-- ── Offers / Promo Codes ──────────────────────────────────────
CREATE TABLE public.offers (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id       UUID REFERENCES public.stores(id),  -- NULL = platform-wide
  code           TEXT UNIQUE NOT NULL,
  title          TEXT,
  discount_type  TEXT DEFAULT 'percent'
                 CHECK (discount_type IN ('percent','fixed','free_delivery')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_order      INTEGER DEFAULT 0,
  max_uses       INTEGER DEFAULT 100,
  used_count     INTEGER DEFAULT 0,
  is_active      BOOLEAN DEFAULT TRUE,
  expires_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── Messages (Chat) ───────────────────────────────────────────
CREATE TABLE public.messages (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id    UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  sender_id   UUID REFERENCES public.profiles(id),
  sender_role TEXT CHECK (sender_role IN ('customer','driver','support')),
  text        TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════════
--  FUNCTIONS & TRIGGERS
-- ══════════════════════════════════════════════════════════════

-- Auto-create profile on new auth user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', 'مستخدم'),
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Increment product sold count (RPC callable from client)
CREATE OR REPLACE FUNCTION public.increment_sold(p_product_id UUID, p_qty INT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE public.products
  SET sold_count = sold_count + p_qty,
      stock      = GREATEST(stock - p_qty, 0)
  WHERE id = p_product_id;
END;
$$;

-- Recalculate product rating after review
CREATE OR REPLACE FUNCTION public.update_product_rating()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.products
  SET rating       = (SELECT ROUND(AVG(rating)::NUMERIC, 2) FROM public.reviews WHERE product_id = NEW.product_id),
      review_count = (SELECT COUNT(*)                        FROM public.reviews WHERE product_id = NEW.product_id)
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER after_review_insert
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_product_rating();

-- Auto-update driver total_orders on delivery completed
CREATE OR REPLACE FUNCTION public.update_driver_stats()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
    UPDATE public.drivers
    SET total_orders   = total_orders + 1,
        total_earnings = total_earnings + COALESCE(NEW.driver_earn, 0) + COALESCE(NEW.tip, 0)
    WHERE id = NEW.driver_id;
    
    UPDATE public.orders
    SET status = 'delivered', delivered_at = NOW()
    WHERE id = NEW.order_id;
    
    UPDATE public.payments
    SET status = 'completed'
    WHERE order_id = NEW.order_id;
  END IF;
  
  IF NEW.status = 'on_the_way' AND OLD.status != 'on_the_way' THEN
    UPDATE public.orders SET status = 'on_the_way' WHERE id = NEW.order_id;
  END IF;
  
  IF NEW.status = 'picked_up' AND OLD.status != 'picked_up' THEN
    NEW.picked_up_at = NOW();
    UPDATE public.orders SET status = 'picked_up' WHERE id = NEW.order_id;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER after_delivery_update
  BEFORE UPDATE ON public.deliveries
  FOR EACH ROW EXECUTE FUNCTION public.update_driver_stats();

-- updated_at auto-set
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ══════════════════════════════════════════════════════════════
--  ROW LEVEL SECURITY
-- ══════════════════════════════════════════════════════════════

ALTER TABLE public.profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones       ENABLE ROW LEVEL SECURITY;

-- profiles
-- ملاحظة: السياسة الأولى تسمح للأدمن بقراءة كل الملفات الشخصية عبر JWT metadata
-- إذا كانت صلاحية JWT موجودة (user_metadata.role = 'admin') بدلاً من قراءة مستقلة من الجدول
CREATE POLICY "users read own profile or admin" ON public.profiles FOR SELECT USING (
  auth.uid() = id
  OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- [MIGRATION] لتطبيق هذا الإصلاح على قاعدة بيانات موجودة، نفّذ في Supabase SQL Editor:
-- DROP POLICY IF EXISTS "users read own profile" ON public.profiles;
-- CREATE POLICY "users read own profile or admin" ON public.profiles FOR SELECT USING (
--   auth.uid() = id OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
-- );

-- categories & zones — public read
CREATE POLICY "public read categories" ON public.categories FOR SELECT USING (TRUE);
CREATE POLICY "public read zones"      ON public.zones      FOR SELECT USING (TRUE);

-- stores — public read active, owner full access
CREATE POLICY "public read stores"   ON public.stores FOR SELECT USING (is_active = TRUE);
CREATE POLICY "owner manage store"   ON public.stores FOR ALL   USING (owner_id = auth.uid());

-- products — public read active, store owner full access
CREATE POLICY "public read products" ON public.products FOR SELECT USING (is_active = TRUE);
CREATE POLICY "owner manage products" ON public.products FOR ALL
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid()));

-- orders — customer sees own, store sees theirs, driver sees assigned
CREATE POLICY "customer own orders" ON public.orders FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "customer create order" ON public.orders FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "store own orders" ON public.orders FOR SELECT
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid()));
CREATE POLICY "store update order status" ON public.orders FOR UPDATE
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid()));
CREATE POLICY "driver see assigned orders" ON public.orders FOR SELECT
  USING (id IN (SELECT order_id FROM public.deliveries WHERE driver_id = auth.uid()));

-- order_items — follow order access
CREATE POLICY "order_items via order" ON public.order_items FOR SELECT
  USING (order_id IN (SELECT id FROM public.orders WHERE user_id = auth.uid()
    OR store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())));
CREATE POLICY "insert order_items" ON public.order_items FOR INSERT WITH CHECK (TRUE);

-- drivers — own profile + public availability read
CREATE POLICY "driver own profile" ON public.drivers FOR ALL   USING (id = auth.uid());
CREATE POLICY "public driver avail" ON public.drivers FOR SELECT USING (TRUE);

-- deliveries — driver sees/updates own, customer reads own order's delivery
CREATE POLICY "driver own deliveries" ON public.deliveries FOR ALL   USING (driver_id = auth.uid());
CREATE POLICY "driver insert delivery" ON public.deliveries FOR INSERT WITH CHECK (driver_id = auth.uid());
CREATE POLICY "customer track delivery" ON public.deliveries FOR SELECT
  USING (order_id IN (SELECT id FROM public.orders WHERE user_id = auth.uid()));
CREATE POLICY "store see deliveries" ON public.deliveries FOR SELECT
  USING (order_id IN (SELECT id FROM public.orders WHERE
    store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())));

-- payments — own orders
CREATE POLICY "payment own order" ON public.payments FOR SELECT
  USING (order_id IN (SELECT id FROM public.orders WHERE user_id = auth.uid()));
CREATE POLICY "insert payment" ON public.payments FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "update payment" ON public.payments FOR UPDATE USING (TRUE);

-- reviews — public read, own write
CREATE POLICY "public read reviews" ON public.reviews FOR SELECT USING (TRUE);
CREATE POLICY "user write review"   ON public.reviews FOR INSERT WITH CHECK (user_id = auth.uid());

-- offers — public read active
CREATE POLICY "public read offers"  ON public.offers FOR SELECT USING (is_active = TRUE);
CREATE POLICY "manage offers"       ON public.offers FOR ALL
  USING (store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
    OR store_id IS NULL);

-- messages — parties of the order
CREATE POLICY "order chat access" ON public.messages FOR ALL
  USING (order_id IN (
    SELECT id FROM public.orders WHERE user_id = auth.uid()
    UNION
    SELECT order_id FROM public.deliveries WHERE driver_id = auth.uid()
  ));

-- ══════════════════════════════════════════════════════════════
--  ENABLE REAL-TIME
-- ══════════════════════════════════════════════════════════════
-- Run in Supabase Dashboard → Database → Replication → enable these tables:
-- orders, deliveries, messages, drivers

-- ══════════════════════════════════════════════════════════════
--  SEED DATA
-- ══════════════════════════════════════════════════════════════

-- Categories
INSERT INTO public.categories (name, emoji, color) VALUES
  ('غازيات',   '🥤', '#FF6635'),
  ('عصائر',    '🍹', '#22C55E'),
  ('مياه',     '💧', '#3B82F6'),
  ('طاقة',     '⚡', '#F59E0B'),
  ('سناكس',    '🍿', '#EC4899'),
  ('مكسرات',   '🥜', '#8B5CF6'),
  ('ساخنة',    '☕', '#92400E'),
  ('صحية',     '🌿', '#059669');

-- Zones
INSERT INTO public.zones (city, zone_name, delivery_fee) VALUES
  ('دمشق', 'المزة',       2000),
  ('دمشق', 'الأمين',      2500),
  ('دمشق', 'الميدان',     2500),
  ('دمشق', 'القصاع',      3000),
  ('دمشق', 'كفرسوسة',     3000),
  ('دمشق', 'باب توما',    3500),
  ('دمشق', 'المزرعة',     2000),
  ('دمشق', 'الشعلان',     2500);

-- NOTE: Stores, products, and user profiles are created via the app.
-- To seed a test store, create a user via auth first, then:
/*
INSERT INTO public.stores (owner_id, name, city, location, phone, lat, lng)
VALUES ('<your-user-id>', 'متجر مزاجيك الرئيسي', 'دمشق', 'المزة، شارع الجامعة', '011 234 5678', 33.4989, 36.2021);

INSERT INTO public.products (store_id, category_id, name, description, price, size, emoji, stock, badge, badge_color) VALUES
  ('<store-id>', 1, 'كوكا كولا',        'المشروب الغازي الأشهر',        1500,  '500 مل',      '🥤', 100, 'الأكثر طلباً', '#FF6635'),
  ('<store-id>', 2, 'عصير برتقال طبيعي','عصير طازج 100%',               3500,  '300 مل',      '🍊', 50,  'صحي',         '#22C55E'),
  ('<store-id>', 4, 'ريد بول',          'مشروب طاقة',                   5000,  '250 مل',      '⚡', 60,  'مشهور',       '#F59E0B'),
  ('<store-id>', 3, 'مياه نبع',         'مياه معدنية طبيعية',           800,   '500 مل',      '💧', 200, NULL,          NULL),
  ('<store-id>', 5, 'شيبس ليز جبن',    'رقائق بطاطس بالجبن',           2500,  '150 غ',       '🍿', 80,  'جديد',        '#8B5CF6'),
  ('<store-id>', 6, 'فستق حلبي محمص',  'مكسرات محلية طازجة',           8000,  '200 غ',       '🥜', 40,  'محلي',        '#059669'),
  ('<store-id>', 1, 'سبرايت',           'مشروب ليمون غازي',             1500,  '500 مل',      '🫧', 100, NULL,          NULL),
  ('<store-id>', 1, 'فانتا برتقال',     'مشروب غازي بالبرتقال',         1500,  '500 مل',      '🍊', 100, NULL,          NULL),
  ('<store-id>', 2, 'عصير مانجا',       'مانجا طبيعية',                 2000,  '330 مل',      '🥭', 60,  NULL,          NULL),
  ('<store-id>', 4, 'باور هورس',        'مشروب طاقة',                   4500,  '250 مل',      '🐴', 40,  NULL,          NULL),
  ('<store-id>', 3, 'مياه ليمون منكهة', 'مياه بنكهة الليمون الطازجة',   1200,  '500 مل',      '🍋', 80,  'جديد',        '#3B82F6'),
  ('<store-id>', 6, 'لوز مقشر طبيعي',  'لوز طبيعي خام',                6500,  '150 غ',       '🌰', 30,  NULL,          NULL);

-- Offers
INSERT INTO public.offers (code, title, discount_type, discount_value, min_order, max_uses) VALUES
  ('MAZAJ15',  'خصم 15% على كل الطلبات',  'percent',       15,  0,     100),
  ('FREE1',    'توصيل مجاني',              'free_delivery', 2000,10000,  50),
  ('WELCOME',  'خصم ترحيب 5000 ل.س',      'fixed',         5000,20000,  200);
*/
