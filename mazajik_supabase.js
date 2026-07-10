// ══════════════════════════════════════════════════════════════
//  mazajik_supabase.js — Supabase Client + All API Functions
//  Install: npm install @supabase/supabase-js
//  Import:  import { supabase, getProducts, ... } from './mazajik_supabase'
// ══════════════════════════════════════════════════════════════

import { createClient } from '@supabase/supabase-js';
import { useState, useEffect } from 'react';

// ── Replace with your Supabase project values ─────────────────
const SUPABASE_URL      = 'https://cmveqiwblhuzkxlooatn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNtdmVxaXdibGh1emt4bG9vYXRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NTc4NjEsImV4cCI6MjA5MTEzMzg2MX0.M_KhS22lI2Lp30xRHKBcIdZ8Rg1nQFi5UagZTQ38Weg';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  realtime: { params: { eventsPerSecond: 10 } },
});

// ══════════════════════════════════════════════════════════════
//  AUTH
// ══════════════════════════════════════════════════════════════

export const signUpCustomer = async ({ name, phone, password, address }) => {
  const email = `c_${phone.replace(/[^\d]/g, '')}@mazajik.sy`;
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { name, phone, role: 'customer' } },
  });
  if (error) throw error;
  if (data.user) {
    await supabase.from('profiles').upsert({ id: data.user.id, name, phone, address, role: 'customer' });
  }
  return data;
};

export const signInCustomer = async ({ phone, password }) => {
  const email = `c_${phone.replace(/[^\d]/g, '')}@mazajik.sy`;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
};

export const signInStore = async ({ phone, password }) => {
  const email = phone;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: store } = await supabase
    .from('stores').select('id').eq('owner_id', data.user.id).maybeSingle();
  if (!store) {
    await supabase.auth.signOut();
    throw new Error('هذا الحساب ليس حساب متجر. تأكد من استخدام التطبيق الصحيح.');
  }
  return data;
};

export const signInDriver = async ({ phone, password }) => {
  const email = phone;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const { data: drv } = await supabase
    .from('drivers').select('id').eq('id', data.user.id).maybeSingle();
  if (!drv) {
    await supabase.auth.signOut();
    throw new Error('هذا الحساب ليس حساب سائق. تأكد من استخدام التطبيق الصحيح.');
  }
  return data;
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// Google OAuth — يفتح صفحة جوجل ثم يعود للتطبيق
export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/' },
  });
  if (error) throw error;
  return data;
};

// Phone OTP — يرسل رمز SMS
export const sendPhoneOtp = async (phone) => {
  // تحويل 09XX → +96309XX (سوريا)
  const digits = phone.replace(/\D/g, '');
  const formatted = digits.startsWith('963') ? `+${digits}` : `+963${digits.replace(/^0/, '')}`;
  const { error } = await supabase.auth.signInWithOtp({ phone: formatted });
  if (error) throw error;
  return formatted;
};

// Phone OTP — التحقق من الرمز
export const verifyPhoneOtp = async (phone, token) => {
  const { data, error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) throw error;
  return data;
};

export const getSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
};

export const getCurrentUserId = async () => {
  const session = await getSession();
  return session?.user?.id ?? null;
};

// ── Profiles ──────────────────────────────────────────────────

export const getProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
};

export const updateProfile = async (userId, updates) => {
  const { data, error } = await supabase
    .from('profiles').update(updates).eq('id', userId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  CATEGORIES
// ══════════════════════════════════════════════════════════════

export const getCategories = async () => {
  const { data, error } = await supabase
    .from('categories').select('*').order('id');
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  PRODUCTS
// ══════════════════════════════════════════════════════════════

export const getProducts = async ({ categoryId, search, storeId, limit = 50 } = {}) => {
  let q = supabase
    .from('products')
    .select('*, categories(name, emoji, color)')
    .eq('is_active', true)
    .order('sold_count', { ascending: false })
    .limit(limit);

  if (categoryId) q = q.eq('category_id', categoryId);
  if (storeId)    q = q.eq('store_id', storeId);
  if (search)     q = q.ilike('name', `%${search}%`);

  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const getFeaturedProducts = async (limit = 8) => {
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name, emoji)')
    .eq('is_active', true)
    .not('badge', 'is', null)
    .order('sold_count', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
};

export const getProduct = async (id) => {
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name, emoji, color), reviews(rating, comment, profiles(name))')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
};

export const getStoreProducts = async (storeId) => {
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name, emoji)')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const upsertProduct = async (product) => {
  const { data, error } = await supabase
    .from('products').upsert(product).select().single();
  if (error) throw error;
  return data;
};

export const deleteProduct = async (productId) => {
  const { error } = await supabase
    .from('products').update({ is_active: false }).eq('id', productId);
  if (error) throw error;
};

export const toggleProductActive = async (productId, isActive) => {
  const { data, error } = await supabase
    .from('products').update({ is_active: isActive }).eq('id', productId).select().single();
  if (error) throw error;
  return data;
};

export const updateProductStock = async (productId, stock) => {
  const { data, error } = await supabase
    .from('products').update({ stock }).eq('id', productId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  ORDERS  —  ⚡️ معدّلة: تدعم الفاضي/المشغول/Queue
// ══════════════════════════════════════════════════════════════

export const createOrder = async ({
  userId, storeId, items, deliveryAddress,
  deliveryLat, deliveryLng, paymentMethod = 'cash',
  promoCode, discount = 0, notes = '',
}) => {
  const subtotal    = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryFee = 2000;
  const total       = subtotal + deliveryFee - discount;

  // 1. إنشاء الطلب بحالة pending
  const { data: order, error } = await supabase
    .from('orders')
    .insert({
      user_id: userId, store_id: storeId, status: 'pending',
      subtotal, delivery_fee: deliveryFee, discount, total,
      delivery_address: deliveryAddress,
      delivery_lat: deliveryLat, delivery_lng: deliveryLng,
      payment_method: paymentMethod, promo_code: promoCode, notes,
    })
    .select().single();
  if (error) throw error;

  // 2. إدراج العناصر
  const orderItems = items.map(i => ({
    order_id: order.id, product_id: i.id,
    product_name: i.name, product_price: i.price,
    product_emoji: i.emoji || '🥤',
    quantity: i.quantity, subtotal: i.price * i.quantity,
  }));
  const { error: itemsErr } = await supabase.from('order_items').insert(orderItems);
  if (itemsErr) throw itemsErr;

  // 3. سجل الدفع
  await supabase.from('payments').insert({
    order_id: order.id, amount: total, method: paymentMethod, status: 'pending',
  });

  // 4. زيادة عداد المبيعات
  items.forEach(i => {
    supabase.rpc('increment_sold', { p_product_id: i.id, p_qty: i.quantity }).then(() => {});
  });

  if (promoCode) {
    supabase.rpc('increment_offer_usage', { p_code: promoCode }).then(() => {});
  }

  // 5. 🚀 البحث عن أفضل سائق + التعامل مع 3 حالات
  if (!deliveryLat || !deliveryLng) return order;

  try {
    console.log('[ORDER] 🔒 Atomic assign for:', deliveryLat, deliveryLng);
    // 🔒 تعيين ذرّي آمن ضد التزامن (100 طلب متزامن = صفر تضارب)
    const { data: assignRows, error: assignErr } = await supabase.rpc('assign_order_to_driver', {
      p_order_id: order.id,
      p_lat: deliveryLat,
      p_lng: deliveryLng,
      p_rejected: [],
    });

    if (assignErr) {
      console.error('[ORDER] ❌ assign_order_to_driver failed:', assignErr);
      throw assignErr;
    }

    const assigned = Array.isArray(assignRows) ? assignRows[0] : assignRows;
    console.log('[ORDER] 🎯 Atomic result:', assigned);

    // ── ما في أي سائق متاح → رفض فوري (لا طوابير معلّقة) ──
    if (!assigned || !assigned.assigned_driver) {
      console.log('[ORDER] 🚫 No driver online — rejecting order');
      await supabase.from('orders').update({
        status: 'no_drivers',
        queued_at: new Date().toISOString(),
      }).eq('id', order.id);
      return {
        ...order,
        status: 'no_drivers',
        no_drivers: true,
        message: 'لا يوجد سائقون متاحون حالياً. الرجاء المحاولة بعد قليل.',
      };
    }

    const isBusy = assigned.is_busy;
    const newStatus = isBusy ? 'awaiting_driver_estimate' : 'confirmed';
    console.log('[ORDER] ✅ Assigned driver:', assigned.assigned_driver, 'busy:', isBusy);

    return {
      ...order,
      assigned_driver_id: assigned.assigned_driver,
      status: newStatus,
      is_busy_driver: isBusy,
      distance_km: assigned.distance_km,
      delivery_id: assigned.delivery_id,
    };
  } catch (e) {
    console.error('Auto-assign driver failed:', e);
    return order;
  }
};

export const getMyOrders = async (userId) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(product_name, product_emoji, quantity, product_price), stores(name)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const getOrderById = async (orderId) => {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items(product_name, product_emoji, quantity, product_price, subtotal),
      stores(name, phone, location),
      deliveries(*, drivers(id, vehicle_model, plate_number, current_lat, current_lng, profiles(name, phone)))
    `)
    .eq('id', orderId)
    .single();
  if (error) throw error;
  return data;
};

export const getStoreOrders = async (storeId, { status } = {}) => {
  let q = supabase
    .from('orders')
    .select(`
      *, order_items(product_name, product_emoji, quantity, product_price),
      profiles(name, phone)
    `)
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });

  if (status) q = q.eq('status', status);

  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const updateOrderStatus = async (orderId, status) => {
  const patch = { status };
  if (status === 'confirmed')  patch.confirmed_at  = new Date().toISOString();
  if (status === 'delivered')  patch.delivered_at  = new Date().toISOString();

  const { data, error } = await supabase
    .from('orders').update(patch).eq('id', orderId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  STORES
// ══════════════════════════════════════════════════════════════

export const getStoreByOwnerId = async (ownerId) => {
  const { data, error } = await supabase
    .from('stores').select('*').eq('owner_id', ownerId).single();
  if (error) throw error;
  return data;
};

export const updateStore = async (storeId, updates) => {
  const { data, error } = await supabase
    .from('stores').update(updates).eq('id', storeId).select().single();
  if (error) throw error;
  return data;
};

export const toggleStoreOpen = async (storeId, isOpen) => {
  return updateStore(storeId, { is_open: isOpen });
};

export const getStoreStats = async (storeId) => {
  const today = new Date().toISOString().split('T')[0];

  const [{ data: todayOrders }, { data: allOrders }, { data: lowStock }] = await Promise.all([
    supabase.from('orders').select('total, status')
      .eq('store_id', storeId).gte('created_at', `${today}T00:00:00`).neq('status', 'cancelled'),
    supabase.from('orders').select('total, status')
      .eq('store_id', storeId).neq('status', 'cancelled'),
    supabase.from('products').select('id').eq('store_id', storeId).lt('stock', 5).eq('is_active', true),
  ]);

  return {
    todayOrders:   todayOrders?.length ?? 0,
    todayRevenue:  todayOrders?.reduce((s, o) => s + o.total, 0) ?? 0,
    totalOrders:   allOrders?.length ?? 0,
    totalRevenue:  allOrders?.reduce((s, o) => s + o.total, 0) ?? 0,
    lowStockCount: lowStock?.length ?? 0,
    pendingOrders: todayOrders?.filter(o => o.status === 'pending').length ?? 0,
  };
};

// ══════════════════════════════════════════════════════════════
//  DRIVERS
// ══════════════════════════════════════════════════════════════

export const getDriverRecord = async (driverId) => {
  const { data, error } = await supabase
    .from('drivers')
    .select('*, profiles(name, phone)')
    .eq('id', driverId)
    .single();
  if (error) throw error;
  return data;
};

export const setDriverAvailable = async (driverId, isAvailable) => {
  const { data, error } = await supabase
    .from('drivers').update({ 
      is_available: isAvailable,
      is_online: isAvailable,
    }).eq('id', driverId).select().single();
  if (error) throw error;
  return data;
};

export const updateDriverLocation = async (driverId, lat, lng) => {
  console.log('[GPS] 📍 Updating driver location:', { driverId, lat, lng });
  const { error: err1 } = await supabase.from('drivers').update({ current_lat: lat, current_lng: lng }).eq('id', driverId);
  if (err1) {
    console.error('[GPS] ❌ Drivers table update failed:', err1);
    throw err1;
  }
  const { error: err2 } = await supabase.from('deliveries')
    .update({ driver_lat: lat, driver_lng: lng })
    .eq('driver_id', driverId)
    .in('status', ['assigned', 'heading_to_store', 'picked_up', 'on_the_way']);
  if (err2) {
    console.error('[GPS] ❌ Deliveries update failed:', err2);
  }
  console.log('[GPS] ✅ Location updated successfully');
};

export const getDriverActiveDelivery = async (driverId) => {
  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      orders(
        *, order_items(product_name, product_emoji, quantity, product_price, subtotal),
        profiles(name, phone),
        stores(name, location, lat, lng, phone)
      )
    `)
    .eq('driver_id', driverId)
    .in('status', ['assigned', 'heading_to_store', 'picked_up', 'on_the_way'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const getPendingDeliveries = async () => {
  const { data, error } = await supabase
    .from('orders')
    .select('*, stores(name, location, lat, lng), profiles(name, phone)')
    .in('status', ['confirmed', 'preparing'])
    .order('created_at')
    .limit(10);
  if (error) throw error;
  const orderIds = data?.map(o => o.id) ?? [];
  if (!orderIds.length) return [];
  const { data: existing } = await supabase.from('deliveries').select('order_id').in('order_id', orderIds);
  const takenIds = new Set((existing ?? []).map(d => d.order_id));
  return data.filter(o => !takenIds.has(o.id));
};

export const acceptDelivery = async (orderId, driverId, driverEarn = 12000) => {
  const { data, error } = await supabase
    .from('deliveries')
    .insert({ order_id: orderId, driver_id: driverId, status: 'assigned', driver_earn: driverEarn })
    .select().single();
  if (error) throw error;

  await supabase.from('orders').update({ status: 'on_the_way' }).eq('id', orderId);
  return data;
};

export const updateDeliveryStatus = async (deliveryId, status) => {
  const patch = { status };
  if (status === 'picked_up') patch.picked_up_at  = new Date().toISOString();
  if (status === 'delivered') patch.delivered_at  = new Date().toISOString();

  const { data, error } = await supabase
    .from('deliveries').update(patch).eq('id', deliveryId).select().single();
  if (error) throw error;
  return data;
};

export const getDriverEarnings = async (driverId) => {
  const today   = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: todayRows }, { data: weekRows }] = await Promise.all([
    supabase.from('deliveries').select('driver_earn, tip, delivered_at')
      .eq('driver_id', driverId).eq('status', 'delivered')
      .gte('delivered_at', `${today}T00:00:00`),
    supabase.from('deliveries')
      .select('driver_earn, tip, delivered_at, orders(order_number, profiles(name), stores(name, location))')
      .eq('driver_id', driverId).eq('status', 'delivered')
      .gte('delivered_at', weekAgo)
      .order('delivered_at', { ascending: false }),
  ]);

  const dayMap = {};
  (weekRows ?? []).forEach(d => {
    const day = new Date(d.delivered_at).toLocaleDateString('ar-SY', { weekday: 'long' });
    if (!dayMap[day]) dayMap[day] = { amount: 0, count: 0 };
    dayMap[day].amount += (d.driver_earn ?? 0) + (d.tip ?? 0);
    dayMap[day].count  += 1;
  });

  return {
    todayEarnings: (todayRows ?? []).reduce((s, d) => s + (d.driver_earn ?? 0) + (d.tip ?? 0), 0),
    todayOrders:   (todayRows ?? []).length,
    weekTotal:     (weekRows  ?? []).reduce((s, d) => s + (d.driver_earn ?? 0) + (d.tip ?? 0), 0),
    weekDeliveries: weekRows ?? [],
    weekByDay: dayMap,
  };
};

export const getDriverHistory = async (driverId, limit = 30) => {
  const { data, error } = await supabase
    .from('deliveries')
    .select('*, orders(order_number, delivery_address, profiles(name), stores(name))')
    .eq('driver_id', driverId)
    .eq('status', 'delivered')
    .order('delivered_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  OFFERS / PROMOS
// ══════════════════════════════════════════════════════════════

export const getActiveOffers = async () => {
  const { data, error } = await supabase
    .from('offers').select('*').eq('is_active', true).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const validatePromo = async (code, orderSubtotal) => {
  const { data, error } = await supabase
    .from('offers').select('*').eq('code', code.toUpperCase()).eq('is_active', true).maybeSingle();
  if (error || !data) return null;
  if (data.used_count >= data.max_uses) return null;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return null;
  if (orderSubtotal < data.min_order) return null;
  return data;
};

export const calcDiscount = (offer, subtotal, deliveryFee) => {
  if (!offer) return 0;
  if (offer.discount_type === 'percent')        return Math.floor(subtotal * offer.discount_value / 100);
  if (offer.discount_type === 'fixed')          return Math.min(offer.discount_value, subtotal);
  if (offer.discount_type === 'free_delivery')  return deliveryFee;
  return 0;
};

export const createOffer = async (offer) => {
  const { data, error } = await supabase.from('offers').insert(offer).select().single();
  if (error) throw error;
  return data;
};

export const toggleOffer = async (offerId, isActive) => {
  const { data, error } = await supabase
    .from('offers').update({ is_active: isActive }).eq('id', offerId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  REVIEWS
// ══════════════════════════════════════════════════════════════

export const submitReview = async ({ userId, productId, orderId, rating, comment }) => {
  const { data, error } = await supabase
    .from('reviews').insert({ user_id: userId, product_id: productId, order_id: orderId, rating, comment })
    .select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  CHAT / MESSAGES
// ══════════════════════════════════════════════════════════════

export const getMessages = async (orderId) => {
  const { data, error } = await supabase
    .from('messages')
    .select('id, order_id, sender_id, sender_role, text, created_at')
    .eq('order_id', orderId)
    .order('created_at');
  if (error) throw error;
  return data ?? [];
};

export const sendMessage = async ({ orderId, senderId, senderRole, text }) => {
  const { error } = await supabase
    .from('messages')
    .insert({ order_id: orderId, sender_id: senderId, sender_role: senderRole, text });
  if (error) throw error;
  return { id: `local-${Date.now()}`, order_id: orderId, sender_id: senderId, sender_role: senderRole, text, created_at: new Date().toISOString() };
};

// ══════════════════════════════════════════════════════════════
//  ADMIN
// ══════════════════════════════════════════════════════════════

export const getAdminStats = async () => {
  const today = new Date().toISOString().split('T')[0];

  const [orders, todayOrders, users, drivers, stores] = await Promise.all([
    supabase.from('orders').select('total, status'),
    supabase.from('orders').select('total, status').gte('created_at', `${today}T00:00:00`),
    supabase.from('profiles').select('id, role'),
    supabase.from('drivers').select('id, is_available, is_active'),
    supabase.from('stores').select('id, is_open, is_active'),
  ]);

  const allOrders    = orders.data       ?? [];
  const todayList    = todayOrders.data  ?? [];
  const allUsers     = users.data        ?? [];
  const allDrivers   = drivers.data      ?? [];
  const allStores    = stores.data       ?? [];

  return {
    totalOrders:      allOrders.length,
    todayOrders:      todayList.length,
    todayRevenue:     todayList.reduce((s, o) => s + o.total, 0),
    totalRevenue:     allOrders.reduce((s, o) => s + o.total, 0),
    pendingOrders:    allOrders.filter(o => o.status === 'pending').length,
    totalCustomers:   allUsers.filter(u => u.role === 'customer').length,
    totalDrivers:     allDrivers.length,
    availableDrivers: allDrivers.filter(d => d.is_available).length,
    totalStores:      allStores.length,
    openStores:       allStores.filter(s => s.is_open).length,
  };
};

export const adminGetOrders = async ({ status, limit = 100 } = {}) => {
  let q = supabase
    .from('orders')
    .select('*, profiles(name, phone), stores(name), order_items(product_name, product_emoji, quantity, product_price, subtotal), deliveries(status, driver_id, driver_earn, drivers(profiles(name, phone)))')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const adminGetUsers = async () => {
  const { data, error } = await supabase
    .from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminGetStores = async () => {
  const { data, error } = await supabase
    .from('stores').select('*, profiles(name, phone)').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminGetDrivers = async () => {
  const { data, error } = await supabase
    .from('drivers').select('*, profiles(name, phone)').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminToggleStore = async (storeId, isActive) => {
  const { data, error } = await supabase
    .from('stores').update({ is_active: isActive }).eq('id', storeId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  REAL-TIME SUBSCRIPTIONS
// ══════════════════════════════════════════════════════════════

export const subscribeToOrder = (orderId, onChange) => {
  const channel = supabase.channel(`order-${orderId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, onChange)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToDelivery = (orderId, onChange) => {
  const channel = supabase.channel(`delivery-${orderId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${orderId}` }, onChange)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToStoreOrders = (storeId, onNew) => {
  const channel = supabase.channel(`store-${storeId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders', filter: `store_id=eq.${storeId}` }, onNew)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToStoreOrderUpdates = (storeId, onChange) => {
  const channel = supabase.channel(`store-updates-${storeId}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `store_id=eq.${storeId}` }, onChange)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToNewDeliveries = (onNew) => {
  const channel = supabase.channel('pending-deliveries')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
      if (payload.new?.status === 'confirmed') onNew(payload);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToMessages = (orderId, onNew) => {
  const channel = supabase.channel(`chat-${orderId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `order_id=eq.${orderId}` }, onNew)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const subscribeToAllOrders = (onNew, onChange) => {
  const channel = supabase.channel('admin-orders')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, onNew)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, onChange)
    .subscribe();
  return () => supabase.removeChannel(channel);
};

// ── 🆕 Subscriptions جديدة للفلو الجديد ─────────────────────

// السائق: استلام طلبات وهو مشغول (تحتاج تقدير وقت)
export const subscribeToBusyDriverRequests = (driverId, onNew) => {
  console.log('[BUSY-SUB] 🔌 Setting up subscription for driver:', driverId);
  const channel = supabase.channel(`busy-req-${driverId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'deliveries',
      filter: `driver_id=eq.${driverId}`,
    }, (payload) => {
      console.log('[BUSY-SUB] 📨 INSERT received:', payload.new);
      if (payload.new?.customer_approval_status === 'pending_estimate') {
        console.log('[BUSY-SUB] ✅ Match! Calling onNew');
        onNew(payload);
      } else {
        console.log('[BUSY-SUB] ⏭️ Skipped — status:', payload.new?.customer_approval_status);
      }
    })
    .subscribe((status) => {
      console.log('[BUSY-SUB] 📡 Channel status:', status);
    });
  return () => {
    console.log('[BUSY-SUB] 🔌 Unsubscribing');
    supabase.removeChannel(channel);
  };
};

// العميل: استلام تقدير من السائق المشغول
export const subscribeToCustomerApprovalRequest = (orderId, onChange) => {
  const channel = supabase.channel(`approval-${orderId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'deliveries',
      filter: `order_id=eq.${orderId}`,
    }, (payload) => {
      if (payload.new?.customer_approval_status === 'pending_approval') {
        onChange(payload);
      }
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
};

// 🆕 السائق: استماع لتحديثات الـ deliveries الخاصة به
// (لمعرفة موافقة العميل + تفعيل الطلب المعلّق)
export const subscribeToDriverDeliveryUpdates = (driverId, onUpdate) => {
  console.log('[DRV-UPD] 🔌 Setting up updates listener for driver:', driverId);
  const channel = supabase.channel(`drv-upd-${driverId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'deliveries',
      filter: `driver_id=eq.${driverId}`,
    }, (payload) => {
      console.log('[DRV-UPD] 📨 Update received:', { old: payload.old, new: payload.new });
      onUpdate(payload);
    })
    .subscribe((status) => {
      console.log('[DRV-UPD] 📡 Channel status:', status);
    });
  return () => {
    console.log('[DRV-UPD] 🔌 Unsubscribing');
    supabase.removeChannel(channel);
  };
};

// ══════════════════════════════════════════════════════════════
//  AUTH HOOK
// ══════════════════════════════════════════════════════════════

export const useAuth = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session); setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  return { session, user: session?.user ?? null, loading };
};

// ══════════════════════════════════════════════════════════════
//  الشكاوى
// ══════════════════════════════════════════════════════════════

export const createComplaint = async ({ customerId, subject, description, imageFile, orderId = null }) => {
  let imageUrl = null;
  if (imageFile) {
    const ext = imageFile.name.split('.').pop();
    const name = `${customerId}_${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('complaints').upload(name, imageFile, { upsert: true });
    if (upErr) throw upErr;
    const { data: urlData } = supabase.storage.from('complaints').getPublicUrl(name);
    imageUrl = urlData.publicUrl;
  }
  const { data, error } = await supabase.from('complaints').insert({
    customer_id: customerId, subject, description, image_url: imageUrl, order_id: orderId,
  }).select().single();
  if (error) throw error;
  return data;
};

export const getMyComplaints = async (customerId) => {
  const { data, error } = await supabase.from('complaints')
    .select('*').eq('customer_id', customerId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminGetAllComplaints = async () => {
  const { data, error } = await supabase.from('complaints')
    .select('*, profiles(name, phone)').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminRespondComplaint = async (id, response, status = 'resolved') => {
  const { data, error } = await supabase.from('complaints').update({
    admin_response: response, status, resolved_at: new Date().toISOString(),
  }).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  الطلبات المؤجلة
// ══════════════════════════════════════════════════════════════

export const createScheduledOrder = async ({
  customerId, eventDate, eventTime, eventType, items, subtotal,
  deliveryAddress, deliveryLat, deliveryLng, notes
}) => {
  const { data, error } = await supabase.from('scheduled_orders').insert({
    customer_id: customerId,
    event_date: eventDate, event_time: eventTime, event_type: eventType,
    items, subtotal,
    delivery_address: deliveryAddress, delivery_lat: deliveryLat, delivery_lng: deliveryLng,
    notes,
  }).select().single();
  if (error) throw error;
  return data;
};

export const getMyScheduledOrders = async (customerId) => {
  const { data, error } = await supabase.from('scheduled_orders')
    .select('*').eq('customer_id', customerId).order('event_date', { ascending: true });
  if (error) throw error;
  return data;
};

export const adminGetScheduledOrders = async () => {
  const { data, error } = await supabase.from('scheduled_orders')
    .select('*, profiles(name, phone)').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminUpdateScheduledOrder = async (id, status, adminNotes = null) => {
  const updates = { status };
  if (adminNotes) updates.admin_notes = adminNotes;
  if (status === 'approved') updates.approved_at = new Date().toISOString();
  const { data, error } = await supabase.from('scheduled_orders').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  صلاحيات وتصنيف المتجر
// ══════════════════════════════════════════════════════════════

export const adminUpdateStorePermissions = async (storeId, permissions) => {
  const { data, error } = await supabase.from('stores')
    .update({ permissions }).eq('id', storeId).select().single();
  if (error) throw error;
  return data;
};

export const adminUpdateStoreRank = async (storeId, rank) => {
  if (!['A','B','C'].includes(rank)) throw new Error('التصنيف يجب أن يكون A أو B أو C');
  const { data, error } = await supabase.from('stores')
    .update({ rank }).eq('id', storeId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  VIP Rewards
// ══════════════════════════════════════════════════════════════

export const getMyVipRewards = async (customerId) => {
  const { data, error } = await supabase.from('vip_rewards')
    .select('*').eq('customer_id', customerId).order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const adminGetAllVipRewards = async () => {
  const { data, error } = await supabase.from('vip_rewards')
    .select('*, profiles(name, phone)').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const checkVipRewards = async (customerId = null) => {
  const { data, error } = await supabase.rpc('check_vip_rewards', {
    target_customer_id: customerId,
  });
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  Account Type
// ══════════════════════════════════════════════════════════════

export const updateAccountType = async (userId, accountType) => {
  if (!['customer','restaurant'].includes(accountType)) throw new Error('نوع الحساب غير صالح');
  const { data, error } = await supabase.from('profiles')
    .update({ account_type: accountType }).eq('id', userId).select().single();
  if (error) throw error;
  return data;
};

export const verifyAge = async (userId) => {
  const { data, error } = await supabase.from('profiles')
    .update({ age_verified: true }).eq('id', userId).select().single();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  ⚡️ تعيين السائق + Busy Driver Logic — معدّلة
// ══════════════════════════════════════════════════════════════

// 🆕 يستخدم الـ RPC الجديد find_best_driver_for_order
export const findBestDriverForOrder = async (lat, lng, excludeIds = []) => {
  console.log('[RPC] 🔎 find_best_driver_for_order params:', { lat, lng, excludeIds });
  const { data, error } = await supabase.rpc('find_best_driver_for_order', {
    p_lat: lat,
    p_lng: lng,
    p_rejected_ids: excludeIds,
  });
  if (error) {
    console.error('[RPC] ❌ Error:', error);
    throw error;
  }
  console.log('[RPC] 📊 Raw result:', data);
  // RPC يرجع: { id, distance_km, is_busy, current_status }
  return data?.[0] || null;
};

export const assignDriverToOrder = async (orderId, driverId) => {
  const { data, error } = await supabase.from('orders').update({
    assigned_driver_id: driverId,
    driver_assigned_at: new Date().toISOString(),
    status: 'confirmed',
  }).eq('id', orderId).select().single();
  if (error) throw error;
  return data;
};

export const reassignOrder = async (orderId) => {
  const { data: order } = await supabase.from('orders')
    .select('delivery_lat, delivery_lng, assigned_driver_id, rejected_driver_ids, reassignment_count')
    .eq('id', orderId).single();
  if (!order) throw new Error('الطلب غير موجود');

  const rejected = [...(order.rejected_driver_ids || []), order.assigned_driver_id].filter(Boolean);

  const best = await findBestDriverForOrder(order.delivery_lat, order.delivery_lng, rejected);
  if (!best) throw new Error('لا يوجد سائق متاح حالياً');

  const { data, error } = await supabase.from('orders').update({
    assigned_driver_id: best.id,
    driver_assigned_at: new Date().toISOString(),
    rejected_driver_ids: rejected,
    reassignment_count: (order.reassignment_count || 0) + 1,
  }).eq('id', orderId).select().single();
  if (error) throw error;
  return { ...data, distance: best.distance_km };
};

// ══════════════════════════════════════════════════════════════
//  🆕 Functions جديدة — منطق السائق المشغول
// ══════════════════════════════════════════════════════════════

/**
 * السائق المشغول يرسل تقديره للوقت (5/10/15/20/30 أو مخصص)
 */
export const submitDriverWaitEstimate = async (deliveryId, minutes) => {
  if (!minutes || minutes < 1 || minutes > 120) {
    throw new Error('الوقت يجب أن يكون بين 1 و 120 دقيقة');
  }
  const { data, error } = await supabase.rpc('submit_driver_wait_estimate', {
    p_delivery_id: deliveryId,
    p_minutes: minutes,
  });
  if (error) throw error;
  return data;
};

/**
 * العميل يوافق على الانتظار للسائق المشغول
 */
export const customerApproveBusyDriver = async (orderId) => {
  const { data, error } = await supabase.rpc('customer_approve_busy_driver', {
    p_order_id: orderId,
  });
  if (error) throw error;
  return data;
};

/**
 * العميل يرفض الانتظار → النظام يبحث عن سائق ثاني تلقائياً
 * يرجع: { queued: bool, driver_id, is_busy, distance_km, delivery_id }
 */
export const customerRejectBusyDriver = async (orderId) => {
  const { data, error } = await supabase.rpc('customer_reject_busy_driver', {
    p_order_id: orderId,
  });
  if (error) throw error;
  return data;
};

/**
 * السائق المشغول يرفض إعطاء تقدير → النظام يبحث عن غيره
 */
export const driverRejectBusyRequest = async (deliveryId) => {
  const { data, error } = await supabase.rpc('driver_reject_busy_request', {
    p_delivery_id: deliveryId,
  });
  if (error) throw error;
  return data;
};

/**
 * السائق: جلب الطلب الحالي اللي ينتظر منه تقدير وقت
 */
export const getDriverPendingEstimateRequest = async (driverId) => {
  console.log('[PENDING] 🔍 Fetching pending estimate for driver:', driverId);
  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      orders(
        *, order_items(product_name, product_emoji, quantity, product_price, subtotal),
        profiles(name, phone),
        stores(name, location, lat, lng)
      )
    `)
    .eq('driver_id', driverId)
    .eq('customer_approval_status', 'pending_estimate')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error('[PENDING] ❌ Error:', error);
    throw error;
  }
  console.log('[PENDING] 📦 Result:', data ? 'Found delivery ' + data.id : 'NULL');
  return data;
};

/**
 * العميل: جلب التقدير اللي ينتظر موافقته
 */
export const getPendingApprovalForOrder = async (orderId) => {
  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      drivers(*, profiles(name, phone))
    `)
    .eq('order_id', orderId)
    .eq('customer_approval_status', 'pending_approval')
    .maybeSingle();
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  طلبات السائق
// ══════════════════════════════════════════════════════════════

export const getDriverAssignedOrders = async (driverId) => {
  const { data, error } = await supabase.from('orders')
    .select('*, profiles(name, phone, account_type), order_items(*), stores(name, location, lat, lng, rank)')
    .eq('assigned_driver_id', driverId)
    .in('status', ['confirmed', 'preparing', 'on_the_way'])
    .order('is_restaurant_order', { ascending: false })
    .order('driver_assigned_at', { ascending: true });
  if (error) throw error;
  return data;
};

// ⚡️ معدّلة: تتعامل مع delivery موجود (لا تحذفه)
export const driverAcceptOrder = async (orderId, driverId) => {
  const { data: order } = await supabase.from('orders')
    .select('assigned_driver_id, status')
    .eq('id', orderId).maybeSingle();
  
  if (!order) throw new Error('الطلب غير موجود');
  if (order.assigned_driver_id !== driverId) throw new Error('هذا الطلب ليس معيّناً لك');

  // ابحث عن delivery موجود
  const { data: existing } = await supabase.from('deliveries')
    .select('id, customer_approval_status')
    .eq('order_id', orderId)
    .eq('driver_id', driverId)
    .maybeSingle();

  let delivery;
  if (existing) {
    // 🆕 لا تحذف — حدّث الموجود
    const { data, error } = await supabase.from('deliveries').update({
      status: 'heading_to_store',
      accepted_at: new Date().toISOString(),
    }).eq('id', existing.id).select().single();
    if (error) throw error;
    delivery = data;
  } else {
    // أنشئ جديد
    const { data, error } = await supabase.from('deliveries').insert({
      order_id: orderId, driver_id: driverId,
      status: 'heading_to_store',
      driver_earn: 12000,
      customer_approval_status: 'not_required',
    }).select().single();
    if (error) throw error;
    delivery = data;
  }

  await supabase.from('orders').update({ status: 'on_the_way' }).eq('id', orderId);
  return delivery;
};

export const driverRejectOrder = async (orderId, driverId) => {
  const { data, error } = await supabase.rpc('driver_reject_order', { p_order_id: orderId });
  if (error) throw error;
  return data;
};

// ══════════════════════════════════════════════════════════════
//  اختيار المتجر المناسب
// ══════════════════════════════════════════════════════════════

export const findBestStoreForOrder = async (orderItems, customerLat, customerLng) => {
  const { data: stores } = await supabase.from('stores')
    .select('id, name, location, lat, lng, rank, is_open, is_active')
    .eq('is_open', true).eq('is_active', true);

  if (!stores?.length) return null;

  const calcDist = (lat1, lng1, lat2, lng2) => {
    if (!lat1 || !lng1 || !lat2 || !lng2) return null;
    const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  const results = [];
  for (const store of stores) {
    const productIds = orderItems.map(i => i.product_id || i.id);
    const { data: products } = await supabase.from('products')
      .select('id, stock').eq('store_id', store.id).in('id', productIds);
    
    const allAvailable = orderItems.every(item => {
      const p = products?.find(x => x.id === (item.product_id || item.id));
      return p && p.stock >= item.quantity;
    });

    results.push({
      ...store,
      distance: calcDist(customerLat, customerLng, store.lat, store.lng),
      all_available: allAvailable,
    });
  }

  const rankOrder = { A: 0, B: 1, C: 2 };
  results.sort((a, b) => {
    const rA = rankOrder[a.rank] ?? 1;
    const rB = rankOrder[b.rank] ?? 1;
    if (rA !== rB) return rA - rB;
    return (a.distance || 999) - (b.distance || 999);
  });

  const fullMatch = results.find(s => s.all_available);
  return { best: fullMatch || results[0], all: results };
};
// ══════════════════════════════════════════════════════════════
//  💎 محفظة السائقين — Driver Wallet System
// ══════════════════════════════════════════════════════════════

/**
 * الأدمن: جلب كل السائقين مع أرصدتهم ونسبهم
 * يدمج drivers + profiles + driver_wallets في رد واحد
 */
export const adminGetDriverWallets = async () => {
  const { data: drivers, error: dErr } = await supabase
    .from('drivers')
    .select('id, commission_rate, avatar_url, profiles(name, phone)')
    .order('created_at', { ascending: false });
  if (dErr) throw dErr;

  const ids = (drivers || []).map(d => d.id);
  if (!ids.length) return [];

  const { data: wallets } = await supabase
    .from('driver_wallets')
    .select('driver_id, balance, total_charged, total_deducted')
    .in('driver_id', ids);

  const walletMap = {};
  (wallets || []).forEach(w => { walletMap[w.driver_id] = w; });

  return drivers.map(d => ({
    id: d.id,
    name: d.profiles?.name || '—',
    phone: d.profiles?.phone || '—',
    avatar_url: d.avatar_url,
    commission_rate: d.commission_rate ?? 5,
    balance: walletMap[d.id]?.balance ?? 0,
    total_charged: walletMap[d.id]?.total_charged ?? 0,
    total_deducted: walletMap[d.id]?.total_deducted ?? 0,
  }));
};

/**
 * الأدمن: شحن/خصم/تصفير/تعديل رصيد السائق
 * type: 'charge' | 'deduct' | 'reset' | 'manual_adjust'
 * - charge: amount موجب يضاف
 * - deduct: amount موجب يخصم
 * - reset: amount تجاهل (يصفّر دائماً)
 * - manual_adjust: amount موجب أو سالب يطبّق كما هو
 */
export const adminAdjustDriverWallet = async (driverId, type, amount, note = null) => {
  if (!['charge', 'deduct', 'reset', 'manual_adjust'].includes(type)) {
    throw new Error('نوع العملية غير صالح');
  }
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase.rpc('admin_adjust_driver_wallet', {
    p_driver_id: driverId,
    p_type: type,
    p_amount: parseFloat(amount) || 0,
    p_note: note,
    p_admin_id: user?.id || null,
  });
  if (error) throw error;
  // RPC يرجع جدول (مصفوفة بعنصر واحد)
  return Array.isArray(data) ? data[0] : data;
};

/**
 * جلب سجل عمليات محفظة سائق (الأحدث أولاً)
 */
export const adminGetWalletHistory = async (driverId, limit = 30) => {
  const { data, error } = await supabase
    .from('wallet_transactions')
    .select('*')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
};

/**
 * تحديث نسبة عمولة المنصة لسائق محدد
 * rate: 0 إلى 100
 */
export const adminUpdateDriverRate = async (driverId, rate) => {
  const r = parseFloat(rate);
  if (isNaN(r) || r < 0 || r > 100) throw new Error('النسبة يجب أن تكون بين 0 و 100');
  const { error } = await supabase
    .from('drivers')
    .update({ commission_rate: r })
    .eq('id', driverId);
  if (error) throw error;
  return { id: driverId, commission_rate: r };
};

/**
 * السائق: جلب محفظته الخاصة (الرصيد + النسبة + الإجماليات)
 */
export const getMyDriverWallet = async (driverId) => {
  const [{ data: drv }, { data: wallet }] = await Promise.all([
    supabase.from('drivers').select('commission_rate').eq('id', driverId).maybeSingle(),
    supabase.from('driver_wallets').select('balance, total_charged, total_deducted, updated_at').eq('driver_id', driverId).maybeSingle(),
  ]);
  return {
    commission_rate: drv?.commission_rate ?? 5,
    balance: wallet?.balance ?? 0,
    total_charged: wallet?.total_charged ?? 0,
    total_deducted: wallet?.total_deducted ?? 0,
    updated_at: wallet?.updated_at,
  };
};

/**
 * السائق: جلب سجل عمليات محفظته
 */
export const getMyWalletHistory = async (driverId, limit = 50) => {
  const { data, error } = await supabase
    .from('wallet_transactions')
    .select('*')
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
};
// ══════════════════════════════════════════════════════════════
//  🛡️ فحص قدرة السائق على قبول طلب — قبل قبول الطلب
// ══════════════════════════════════════════════════════════════

/**
 * يتحقق هل رصيد السائق يكفي لعمولة هذا الطلب
 * يرجع: { can_accept: bool, current_balance, required_amount, rate }
 */
export const checkDriverCanAcceptOrder = async (driverId, orderId) => {
  const { data, error } = await supabase.rpc('check_driver_can_accept_order', {
    p_driver_id: driverId,
    p_order_id: orderId,
  });
  if (error) {
    console.error('[BALANCE-CHECK] RPC error:', error);
    throw error;
  }
  // RPC يرجع مصفوفة بعنصر واحد
  return Array.isArray(data) ? data[0] : data;
};

// ══════════════════════════════════════════════════════════════
//  🎠 نظام البانرات الديناميكية — Banner Management
// ══════════════════════════════════════════════════════════════

/**
 * العميل: جلب البانرات النشطة فقط (مرتّبة)
 * يستخدم في HomeScreen — Carousel
 */
export const getActiveBanners = async () => {
  const { data, error } = await supabase
    .from('banners')
    .select('*')
    .eq('is_active', true)
    .lte('starts_at', new Date().toISOString())
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order('sort_order', { ascending: true });
  if (error) {
    console.error('[BANNERS] getActiveBanners failed:', error);
    return [];
  }
  return data || [];
};

/**
 * تسجيل مشاهدة بانر (atomic increment)
 */
export const recordBannerView = async (bannerId) => {
  try {
    await supabase.rpc('increment_banner_view', { p_banner_id: bannerId });
  } catch (e) { /* silent fail */ }
};

/**
 * تسجيل نقرة بانر (atomic increment)
 */
export const recordBannerClick = async (bannerId) => {
  try {
    await supabase.rpc('increment_banner_click', { p_banner_id: bannerId });
  } catch (e) { /* silent fail */ }
};

// ──────────────────────────────────────────────────────────────
//  الأدمن: إدارة البانرات
// ──────────────────────────────────────────────────────────────

/**
 * الأدمن: جلب كل البانرات (نشطة + غير نشطة + منتهية)
 */
export const adminGetAllBanners = async () => {
  const { data, error } = await supabase
    .from('banners')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

/**
 * الأدمن: إنشاء بانر جديد
 * banner: { title, subtitle, badge, image_url, emoji, bg_gradient, link_type, link_value, sort_order, expires_at }
 */
export const adminCreateBanner = async (banner) => {
  const { data, error } = await supabase
    .from('banners')
    .insert({
      title: banner.title,
      subtitle: banner.subtitle || null,
      badge: banner.badge || null,
      image_url: banner.image_url || null,
      emoji: banner.emoji || '🎁',
      bg_gradient: banner.bg_gradient || 'fuchsia',
      link_type: banner.link_type || 'none',
      link_value: banner.link_value || null,
      sort_order: parseInt(banner.sort_order) || 0,
      expires_at: banner.expires_at || null,
      is_active: banner.is_active !== false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
};

/**
 * الأدمن: تحديث بانر
 */
export const adminUpdateBanner = async (bannerId, updates) => {
  const patch = { ...updates, updated_at: new Date().toISOString() };
  // نتأكد إن sort_order رقم
  if (patch.sort_order !== undefined) patch.sort_order = parseInt(patch.sort_order) || 0;
  const { data, error } = await supabase
    .from('banners')
    .update(patch)
    .eq('id', bannerId)
    .select()
    .single();
  if (error) throw error;
  return data;
};

/**
 * الأدمن: تفعيل/إيقاف بانر
 */
export const adminToggleBanner = async (bannerId, isActive) => {
  const { error } = await supabase
    .from('banners')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', bannerId);
  if (error) throw error;
  return { id: bannerId, is_active: isActive };
};

/**
 * الأدمن: حذف بانر
 */
export const adminDeleteBanner = async (bannerId) => {
  const { error } = await supabase
    .from('banners')
    .delete()
    .eq('id', bannerId);
  if (error) throw error;
  return true;
};

/**
 * الأدمن: رفع صورة بانر للـ storage
 * يرجع: { publicUrl, path }
 */
export const adminUploadBannerImage = async (file) => {
  if (!file) throw new Error('لم يتم اختيار ملف');
  const ext = file.name.split('.').pop().toLowerCase();
  const fileName = `banner_${Date.now()}.${ext}`;
  
  const { error: upErr } = await supabase.storage
    .from('banners')
    .upload(fileName, file, { upsert: false, cacheControl: '3600' });
  if (upErr) throw upErr;
  
  const { data } = supabase.storage
    .from('banners')
    .getPublicUrl(fileName);
  
  return { publicUrl: data.publicUrl, path: fileName };
};

/**
 * الأدمن: رفع صورة قسم للـ storage (نفس bucket البانرات)
 */
export const adminUploadCategoryImage = async (file) => {
  if (!file) throw new Error('لم يتم اختيار ملف');
  const ext = file.name.split('.').pop().toLowerCase();
  const fileName = `cat_${Date.now()}.${ext}`;
  const { error: upErr } = await supabase.storage
    .from('banners')
    .upload(fileName, file, { upsert: false, cacheControl: '3600' });
  if (upErr) throw upErr;
  const { data } = supabase.storage.from('banners').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl };
};

/**
 * الأدمن: حذف صورة بانر من storage
 */
export const adminDeleteBannerImage = async (imagePath) => {
  if (!imagePath) return;
  // استخراج اسم الملف من URL
  const fileName = imagePath.split('/').pop().split('?')[0];
  if (!fileName) return;
  await supabase.storage.from('banners').remove([fileName]).catch(() => {});
};

// ══════════════════════════════════════════════════════════════
//  🔔 نظام الإشعارات الموحّد — Notification Management
// ══════════════════════════════════════════════════════════════

/**
 * جلب إشعارات المستخدم (الحالي مسجّل الدخول)
 * @param {number} limit - عدد الإشعارات (افتراضي 50)
 * @param {boolean} unreadOnly - فقط غير المقروءة
 */
export const getMyNotifications = async (limit = 50, unreadOnly = false) => {
  let q = supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (unreadOnly) q = q.eq('is_read', false);
  const { data, error } = await q;
  if (error) {
    console.error('[NOTIF] getMyNotifications:', error);
    return [];
  }
  return data || [];
};

/**
 * عدد الإشعارات غير المقروءة (سريع)
 */
export const getUnreadNotificationCount = async () => {
  try {
    const { data, error } = await supabase.rpc('my_unread_notification_count');
    if (error) throw error;
    return Number(data) || 0;
  } catch (e) {
    console.error('[NOTIF] unread count:', e);
    return 0;
  }
};

/**
 * تعليم إشعار واحد كمقروء
 */
export const markNotificationAsRead = async (notificationId) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId);
  if (error) throw error;
  return true;
};

/**
 * تعليم كل الإشعارات كمقروءة (للمستخدم الحالي)
 */
export const markAllNotificationsAsRead = async () => {
  try {
    const { data, error } = await supabase.rpc('mark_all_my_notifications_read');
    if (error) throw error;
    return Number(data) || 0;
  } catch (e) {
    console.error('[NOTIF] mark all read:', e);
    throw e;
  }
};

/**
 * حذف إشعار
 */
export const deleteNotification = async (notificationId) => {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId);
  if (error) throw error;
  return true;
};

/**
 * حذف كل الإشعارات المقروءة (cleanup)
 */
export const deleteReadNotifications = async () => {
  const { error, count } = await supabase
    .from('notifications')
    .delete({ count: 'exact' })
    .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
    .eq('is_read', true);
  if (error) throw error;
  return count || 0;
};

/**
 * 🔔 Realtime: الاشتراك بإشعارات المستخدم
 * @param {string} userId - معرّف المستخدم
 * @param {function} onNew - callback(notification) عند وصول إشعار جديد
 * @returns {function} unsubscribe
 */
export const subscribeToMyNotifications = (userId, onNew) => {
  if (!userId) return () => {};
  const channel = supabase
    .channel(`notif-${userId}`)
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'notifications',
      filter: `user_id=eq.${userId}`,
    }, (payload) => {
      console.log('[NOTIF-RT] new notification:', payload.new?.id);
      if (onNew && typeof onNew === 'function') onNew(payload.new);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
};

// ──────────────────────────────────────────────────────────────
//  🛡 الأدمن: إرسال إشعار broadcast
// ──────────────────────────────────────────────────────────────

/**
 * الأدمن: إرسال إشعار broadcast لفئة معيّنة
 * @param {object} options
 * @param {string} options.target - 'all' | 'customers' | 'drivers' | 'stores'
 * @param {string} options.title - العنوان
 * @param {string} options.body - النص
 * @param {string} [options.icon] - emoji
 * @param {string} [options.color] - fuchsia/indigo/blue/gold/success/red
 * @param {string} [options.linkType] - 'none' | 'order' | 'product' | etc.
 * @param {string} [options.linkValue] - قيمة الرابط
 * @returns {number} عدد المستلمين
 */
export const adminBroadcastNotification = async ({
  target = 'all',
  title,
  body = null,
  icon = '📢',
  color = 'fuchsia',
  linkType = 'none',
  linkValue = null,
}) => {
  if (!title || !title.trim()) throw new Error('العنوان مطلوب');
  const { data, error } = await supabase.rpc('admin_broadcast_notification', {
    p_target: target,
    p_title: title.trim(),
    p_body: body?.trim() || null,
    p_icon: icon,
    p_color: color,
    p_link_type: linkType,
    p_link_value: linkValue,
  });
  if (error) throw error;
  return Number(data) || 0;
};

/**
 * الأدمن: جلب الإشعارات المرسلة (broadcast فقط)
 * يجمعها حسب title + created_at بفرق صغير
 */
export const adminGetBroadcastHistory = async (limit = 50) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('title, body, icon, color, link_type, link_value, created_at')
    .eq('type', 'broadcast')
    .order('created_at', { ascending: false })
    .limit(limit * 20); // نأخذ أكثر لأن البث يولّد صف لكل مستخدم
  if (error) throw error;

  // نجمع حسب (title + body + created_at بدقيقة)
  const grouped = {};
  (data || []).forEach(n => {
    const minute = n.created_at.substring(0, 16); // YYYY-MM-DDTHH:MM
    const key = `${n.title}__${minute}`;
    if (!grouped[key]) {
      grouped[key] = { ...n, recipients: 0 };
    }
    grouped[key].recipients++;
  });

  return Object.values(grouped)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);
};

// ──────────────────────────────────────────────────────────────
//  إشعار رسالة جديدة للطرف الآخر
// ──────────────────────────────────────────────────────────────
export const notifyMessageRecipient = async ({ orderId, senderRole, text }) => {
  try {
    let recipientId = null;
    const titles = { customer:'💬 رسالة جديدة من العميل', driver:'💬 رسالة جديدة من السائق', store:'💬 رسالة جديدة من المتجر' };
    if (senderRole === 'driver' || senderRole === 'store') {
      const { data } = await supabase.from('orders').select('user_id').eq('id', orderId).maybeSingle();
      recipientId = data?.user_id;
    } else if (senderRole === 'customer') {
      const { data } = await supabase.from('deliveries').select('driver_id').eq('order_id', orderId).neq('status','delivered').limit(1).maybeSingle();
      recipientId = data?.driver_id;
    }
    if (!recipientId) return;
    await supabase.from('notifications').insert({
      user_id: recipientId,
      type: 'chat',
      title: titles[senderRole] || '💬 رسالة جديدة',
      body: text.length > 60 ? text.substring(0, 57) + '...' : text,
      icon: '💬',
      color: 'fuchsia',
      link_type: 'order',
      link_value: orderId,
    });
  } catch (e) {
    console.warn('[NOTIF-MSG]', e.message);
  }
};

// ══════════════════════════════════════════════════════════════
//  📢 إعلانات الترحيب — Splash Ads
// ══════════════════════════════════════════════════════════════

export const adminGetSplashAds = async () => {
  const { data, error } = await supabase
    .from('splash_ads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
};

export const adminCreateSplashAd = async (ad) => {
  const { data, error } = await supabase
    .from('splash_ads')
    .insert({
      image_url: ad.image_url || null,
      duration_seconds: parseInt(ad.duration_seconds) || 5,
      expires_at: ad.expires_at || null,
      is_active: ad.is_active !== false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const adminUpdateSplashAd = async (adId, updates) => {
  const patch = { ...updates, updated_at: new Date().toISOString() };
  if (patch.duration_seconds !== undefined) patch.duration_seconds = parseInt(patch.duration_seconds) || 5;
  const { data, error } = await supabase
    .from('splash_ads')
    .update(patch)
    .eq('id', adId)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const adminToggleSplashAd = async (adId, isActive) => {
  const { error } = await supabase
    .from('splash_ads')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', adId);
  if (error) throw error;
  return { id: adId, is_active: isActive };
};

export const adminDeleteSplashAd = async (adId) => {
  const { error } = await supabase
    .from('splash_ads')
    .delete()
    .eq('id', adId);
  if (error) throw error;
  return true;
};

export const adminUploadSplashImage = async (file) => {
  if (!file) throw new Error('لم يتم اختيار ملف');
  const ext = file.name.split('.').pop().toLowerCase();
  const fileName = `splash_${Date.now()}.${ext}`;
  const { error: upErr } = await supabase.storage
    .from('banners')
    .upload(fileName, file, { upsert: false, cacheControl: '3600' });
  if (upErr) throw upErr;
  const { data } = supabase.storage.from('banners').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl, path: fileName };
};

export const adminUploadSplashVideo = async (file) => {
  if (!file) throw new Error('لم يتم اختيار ملف');
  const ext = file.name.split('.').pop().toLowerCase();
  const fileName = `splash_video_${Date.now()}.${ext}`;
  const { error: upErr } = await supabase.storage
    .from('banners')
    .upload(fileName, file, { upsert: false, cacheControl: '3600' });
  if (upErr) throw upErr;
  const { data } = supabase.storage.from('banners').getPublicUrl(fileName);
  return { publicUrl: data.publicUrl, path: fileName };
};

export const submitDriverRating = async ({ orderId, driverId, customerId, rating, comment }) => {
  const { data, error } = await supabase
    .from('driver_ratings')
    .insert({ order_id: orderId, driver_id: driverId, customer_id: customerId, rating, comment })
    .select().single();
  if (error) throw error;
  return data;
};

// ── الدعم الفني للعملاء ────────────────────────────────────────
export const getOrCreateSupportChat = async (customerId) => {
  const { data: existing } = await supabase
    .from('support_chats')
    .select('*')
    .eq('customer_id', customerId)
    .eq('status', 'open')
    .maybeSingle();
  if (existing) return existing;
  const { data, error } = await supabase
    .from('support_chats')
    .insert({ customer_id: customerId, status: 'open' })
    .select().single();
  if (error) throw error;
  return data;
};

export const getSupportMessages = async (chatId) => {
  const { data, error } = await supabase
    .from('support_messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const sendSupportMessage = async (chatId, senderId, role, text) => {
  const { data, error } = await supabase
    .from('support_messages')
    .insert({ chat_id: chatId, sender_id: senderId, sender_role: role, text })
    .select().single();
  if (error) throw error;
  await supabase.from('support_chats').update({ updated_at: new Date().toISOString() }).eq('id', chatId);
  return data;
};

export const subscribeToSupportMessages = (chatId, onNew) => {
  return supabase.channel(`support-${chatId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `chat_id=eq.${chatId}` }, p => onNew(p.new))
    .subscribe();
};

// ── إعلان الترحيب للعملاء ──────────────────────────────────────
export const getSplashAd = async () => {
  const { data, error } = await supabase
    .from('splash_ads')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const getSplashVideoUrl = () => '/splash.mp4';
