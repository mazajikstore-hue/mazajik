import { useState, useEffect, useRef, useCallback, memo } from "react";
import { App as CapApp } from "@capacitor/app";
import { PushNotifications } from "@capacitor/push-notifications";
import { Geolocation } from "@capacitor/geolocation";
import {
  supabase, signUpCustomer, signInCustomer, signOut, getProfile,
  signInWithGoogle, sendPhoneOtp, verifyPhoneOtp,
  getCategories, getProducts, getFeaturedProducts, getProduct,
  createOrder, getMyOrders, getOrderById,
  getActiveOffers, validatePromo, calcDiscount,
  submitReview, submitDriverRating, getMessages, sendMessage,
  subscribeToOrder, subscribeToDelivery, subscribeToMessages,
  findBestDriverForOrder,
  // 🆕 منطق السائق المشغول
  customerApproveBusyDriver, customerRejectBusyDriver,
  getPendingApprovalForOrder, subscribeToCustomerApprovalRequest,
  // 🎠 نظام البانرات الديناميكية
  getActiveBanners, recordBannerView, recordBannerClick,
  // 🔔 نظام الإشعارات
  getMyNotifications, getUnreadNotificationCount,
  markNotificationAsRead, markAllNotificationsAsRead,
  deleteReadNotifications, subscribeToMyNotifications,
  notifyMessageRecipient,
  useAuth,
  // 📢 إعلان الترحيب
  getSplashAd,
  getSplashVideoUrl,
  // 💬 الدعم الفني
  getOrCreateSupportChat, getSupportMessages, sendSupportMessage, subscribeToSupportMessages,
} from "./mazajik_supabase";

// ── Color System ──────────────────────────────────────────────
const C = {
  p:"#16151A", s:"#FA097F", a:"#01A7F4",
  bg:"#FAFAFB", card:"#FFFFFF", muted:"#9A98A6",
  border:"#EFEEF2", success:"#16A34A",
  ink:"#16151A", sub:"#6E6C7A",
  fuchsia:"#FA097F", fuchsiaDeep:"#C20899",
  indigo:"#01A7F4", indigoDeep:"#0784C4",
  violet:"#9715AB", gold:"#E0A82E", surface:"#F4F3F7",
};
// ألوان النسخة الفاتحة (للرجوع إليها)
const LC = {...C};
// ألوان الوضع الليلي
const DC = {
  ...LC,
  p:"#E8E6F0", bg:"#111018", card:"#1C1A28",
  muted:"#8E8CA4", border:"#302D42",
  ink:"#F0EFF5", sub:"#8E8CA4", surface:"#252336",
};
// تطبيق الوضع الليلي فوراً عند التحميل (قبل أول render)
if (typeof localStorage!=="undefined" && localStorage.getItem("mzj_dark")==="1") {
  Object.assign(C, DC);
}

const fp = p => p.toLocaleString("ar-SY") + " ل.س";

const useSmallScreen = () => {
  const [ss, setSs] = useState(() => window.innerWidth < 360);
  useEffect(() => {
    const h = () => setSs(window.innerWidth < 360);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);
  return ss;
};

const STATUS_MAP = {
  pending:    { label: "قيد المعالجة",  color: C.a,       emoji: "⏳" },
  confirmed:  { label: "مؤكد",          color: C.p,       emoji: "✅" },
  preparing:  { label: "يُجهَّز",       color: "#8B5CF6", emoji: "🛒" },
  picked_up:  { label: "مع السائق",     color: C.s,       emoji: "🛵" },
  on_the_way: { label: "في الطريق",     color: C.s,       emoji: "🛵" },
  delivered:  { label: "تم التوصيل",   color: C.success,  emoji: "🎉" },
  cancelled:  { label: "ملغي",          color: "#EF4444",  emoji: "❌" },
  queued:     { label: "في الانتظار",  color: "#8B5CF6", emoji: "⏳" },
  awaiting_driver_estimate: { label: "ننتظر رد السائق", color: C.a, emoji: "📞" },
  awaiting_customer_approval: { label: "بانتظار موافقتك", color: C.s, emoji: "⏳" },
};

const ICONS = {
  home:"M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75",
  search:"M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.803 7.5 7.5 0 0016.803 15.803z",
  cart:"M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
  user:"M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z",
  orders:"M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z",
  bell:"M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
  back:"M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18",
  plus:"M12 4.5v15m7.5-7.5h-15",
  minus:"M19.5 12h-15",
  star:"M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  location:"M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z",
  check:"M4.5 12.75l6 6 9-13.5",
  phone:"M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z",
  x:"M6 18L18 6M6 6l12 12",
  send:"M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5",
  heart:"M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z",
  gift:"M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  logout:"M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9",
  moon:"M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z",
  sun:"M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z",
  key:"M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z",
  settings:"M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z",
  chat:"M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z",
  map:"M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z",
  clock:"M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z",
  lock:"M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
  eye:"M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178zM15 12a3 3 0 11-6 0 3 3 0 016 0z",
};

const Ic = ({n,size=20,color="currentColor"}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={ICONS[n]}/>
  </svg>
);

const Skel = ({h=14,w="100%",r=8,mb=0,style={}}) => (
  <div style={{height:h,width:w,borderRadius:r,marginBottom:mb,background:`linear-gradient(90deg,${C.surface} 25%,#ECEAF0 50%,${C.surface} 75%)`,backgroundSize:"200% 100%",animation:"shimmer 1.4s ease-in-out infinite",...style}}/>
);
const HomeSkeleton = () => (
  <div style={{padding:"16px 18px"}}>
    <Skel h={130} r={22} mb={22}/>
    <Skel h={18} w={120} mb={14}/>
    <div style={{display:"flex",gap:12,marginBottom:24}}>
      {[1,2,3].map(i=><Skel key={i} h={150} w={148} r={18}/>)}
    </div>
    <Skel h={18} w={140} mb={14}/>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
      {[1,2,3,4].map(i=><Skel key={i} h={150} r={20}/>)}
    </div>
  </div>
);
const Spinner = () => (
  <div style={{display:"flex",justifyContent:"center",padding:40}}>
    <div style={{width:32,height:32,borderRadius:"50%",border:`3px solid ${C.border}`,borderTop:`3px solid ${C.s}`,animation:"spin 0.8s linear infinite"}}/>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);

const ErrMsg = ({msg}) => (
  <div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:12,padding:"12px 16px",color:"#991B1B",fontSize:13,margin:"8px 0"}}>
    ⚠️ {msg}
  </div>
);

const TopBar = ({title,back,go,extra}) => (
  <div className="mzj-topbar" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",background:C.card,borderBottom:`1px solid ${C.border}`}}>
    {back?<button onClick={()=>go(back)} style={{padding:8,borderRadius:12,background:C.bg}}><Ic n="back" size={18} color={C.p}/></button>:<div style={{width:36}}/>}
    <span className="mzj-topbar-title" style={{fontWeight:700,fontSize:17,color:C.p}}>{title}</span>
    {extra||<div style={{width:36}}/>}
  </div>
);

const BottomNav = ({screen,go,cartCount,isGuest}) => {
  const items = isGuest
    ? [{id:"home",l:"الرئيسية",i:"home"},{id:"search",l:"بحث",i:"search"},{id:"offers",l:"العروض",i:"gift"},{id:"guestlogin",l:"دخول",i:"user"}]
    : [{id:"home",l:"الرئيسية",i:"home"},{id:"search",l:"بحث",i:"search"},{id:"cart",l:"السلة",i:"cart"},{id:"orders",l:"طلباتي",i:"orders"},{id:"profile",l:"حسابي",i:"user"}];
  const ai = items.findIndex(t=>t.id===screen);
  const pct = 100/items.length;
  return (
    <div style={{position:"relative",background:`${C.card}EE`,backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",borderTop:`1px solid ${C.border}`,padding:"12px 0 24px",flexShrink:0}}>
      {/* الحبّة السائلة المتحرّكة */}
      {ai>=0&&(
        <div style={{position:"absolute",top:-1,height:3,width:34,borderRadius:"0 0 6px 6px",background:`linear-gradient(90deg,${C.fuchsia},${C.indigo})`,right:`calc(${ai*pct}% + ${pct/2}% - 17px)`,transition:"right .48s cubic-bezier(.34,1.56,.64,1)",boxShadow:`0 2px 10px ${C.fuchsia}55`}}/>
      )}
      <div style={{display:"flex"}}>
        {items.map(t=>{
          const act=screen===t.id, hot=act||t.id==="guestlogin";
          return (
            <button key={t.id} onClick={()=>go(t.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:5,padding:"3px 0",position:"relative",background:"none",border:"none",cursor:"pointer",WebkitTapHighlightColor:"transparent"}}>
              {t.id==="cart"&&cartCount>0&&<div style={{position:"absolute",top:-3,left:"calc(50% - 20px)",background:`linear-gradient(135deg,#FA097F,#C20899)`,color:"white",fontSize:9,fontWeight:800,borderRadius:9,minWidth:18,height:18,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px",zIndex:3,boxShadow:`0 3px 9px ${C.fuchsia}55`}}>{cartCount}</div>}
              <div className="mzj-nav-icon" style={{width:44,height:44,borderRadius:15,display:"flex",alignItems:"center",justifyContent:"center",background:act?`linear-gradient(135deg,${C.fuchsia}1C,${C.indigo}1C)`:"transparent",transform:act?"translateY(-4px) scale(1.06)":"translateY(0) scale(1)",transition:"all .42s cubic-bezier(.34,1.56,.64,1)"}}>
                <Ic n={t.i} size={act?24:21} color={hot?C.fuchsia:C.muted}/>
              </div>
              <span className="mzj-nav-label" style={{fontSize:10,fontWeight:hot?800:500,color:hot?C.fuchsia:C.muted,transition:"all .3s",opacity:act?1:0.85}}>{t.l}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ProductCard = memo(function ProductCard({p,onAdd,onOpen,isGuest,onGuestAction}) {
  const [added,setAdded]=useState(false);
  const handleAdd=(e)=>{
    e.stopPropagation();
    if(isGuest){onGuestAction();return;}
    onAdd(p);
    setAdded(true);
    setTimeout(()=>setAdded(false),1100);
  };
  return (
  <div className="mzj-press" style={{background:C.card,borderRadius:20,overflow:"hidden",boxShadow:"0 6px 20px rgba(20,18,30,0.07)",cursor:"pointer",border:`1px solid ${C.border}`,position:"relative",display:"flex",flexDirection:"column"}} onClick={()=>onOpen(p)}>
    <div className="mzj-product-img" style={{position:"relative",height:128,overflow:"hidden",background:`linear-gradient(150deg,${C.surface},#FCE7EF)`}}>
      {p.image_url
        ?<img src={p.image_url} loading="lazy" decoding="async" style={{width:"100%",height:"100%",objectFit:"cover"}} alt={p.name}/>
        :<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:56}}>{p.emoji}</div>
      }
      <div style={{position:"absolute",inset:0,background:"linear-gradient(135deg,rgba(255,255,255,0.18) 0%,transparent 40%)"}}/>
      {p.badge&&<div style={{position:"absolute",top:9,right:9,background:`linear-gradient(135deg,${C.fuchsia},${C.fuchsiaDeep})`,color:"white",fontSize:9.5,fontWeight:800,borderRadius:8,padding:"3px 9px",boxShadow:`0 3px 8px ${C.fuchsia}45`}}>{p.badge}</div>}
    </div>
    <div className="mzj-product-content" style={{padding:"12px 13px 13px",flex:1,display:"flex",flexDirection:"column"}}>
      <div className="mzj-product-name" style={{fontWeight:700,fontSize:13.5,color:C.ink,marginBottom:3,lineHeight:1.35,minHeight:18,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
      <div className="mzj-product-desc" style={{fontSize:11,color:C.muted,marginBottom:11,fontWeight:500}}>{p.size||p.description||" "}</div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:"auto"}}>
        <div style={{display:"flex",flexDirection:"column"}}>
          <span className="mzj-product-price" style={{fontWeight:800,fontSize:15,color:C.ink,letterSpacing:-0.3}}>{fp(p.price)}</span>
        </div>
        <button onClick={handleAdd} className="mzj-press"
          style={{background:added?C.success:(isGuest?C.muted:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`),borderRadius:12,minWidth:34,height:34,padding:"0 9px",display:"flex",alignItems:"center",justifyContent:"center",gap:5,border:"none",cursor:"pointer",boxShadow:added?`0 4px 12px ${C.success}45`:`0 4px 12px ${C.fuchsia}3A`,transition:"all .3s"}}>
          {added
            ? <><Ic n="check" size={15} color="white"/><span style={{color:"white",fontSize:11,fontWeight:800}}>تمت</span></>
            : <Ic n="plus" size={16} color="white"/>}
        </button>
      </div>
    </div>
  </div>
  );
});

// ══════════════════════════════════════════════════════════════
// 🎨 OVERLAYS & MODALS
// ══════════════════════════════════════════════════════════════

function SearchingDriverOverlay() {
  return (
    <div style={{position:"absolute",inset:0,zIndex:10000,background:`linear-gradient(160deg,${C.p} 0%,#C20899 60%,#0784C4 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"24px",animation:"fadeIn 0.3s ease"}}>
      <div style={{position:"relative",width:200,height:200,marginBottom:36,display:"flex",alignItems:"center",justifyContent:"center"}}>
        {[0,1,2].map(i=>(<div key={i} style={{position:"absolute",inset:0,borderRadius:"50%",border:`2px solid ${C.s}`,opacity:0,animation:`radarPulse 2.4s ease-out ${i*0.8}s infinite`}}/>))}
        <div style={{position:"relative",width:96,height:96,borderRadius:"50%",background:`linear-gradient(135deg,${C.s},#C20899)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:48,boxShadow:`0 0 40px ${C.s}, 0 0 80px ${C.s}40`,animation:"breathe 2s ease-in-out infinite"}}>🛵</div>
      </div>
      <div style={{color:"white",fontSize:22,fontWeight:900,textAlign:"center",marginBottom:8,animation:"fadeUp 0.5s ease"}}>نبحث عن أقرب سائق</div>
      <div style={{color:"rgba(255,255,255,0.6)",fontSize:14,textAlign:"center",lineHeight:1.7,maxWidth:280,animation:"fadeUp 0.7s ease"}}>نحدد موقعك ونرشّح أفضل سائق متاح بقربك...</div>
      <div style={{display:"flex",gap:8,marginTop:32}}>
        {[0,1,2].map(i=>(<div key={i} style={{width:10,height:10,borderRadius:"50%",background:C.s,animation:`dotPulse 1.4s ease-in-out ${i*0.2}s infinite`}}/>))}
      </div>
    </div>
  );
}

// 🆕 شاشة: ننتظر رد السائق المشغول
function ContactingBusyDriverOverlay({onCancel}) {
  return (
    <div style={{position:"absolute",inset:0,zIndex:10000,background:`linear-gradient(160deg,${C.p} 0%,#C20899 60%,#0784C4 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"24px",animation:"fadeIn 0.3s ease"}}>
      <div style={{position:"relative",width:200,height:200,marginBottom:32,display:"flex",alignItems:"center",justifyContent:"center"}}>
        {[0,1].map(i=>(<div key={i} style={{position:"absolute",inset:0,borderRadius:"50%",border:`2px solid ${C.a}`,opacity:0,animation:`radarPulse 2.8s ease-out ${i*1.2}s infinite`}}/>))}
        <div style={{position:"relative",width:100,height:100,borderRadius:"50%",background:`linear-gradient(135deg,${C.a},#01A7F4)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:50,boxShadow:`0 0 40px ${C.a}, 0 0 80px ${C.a}40`,animation:"breathe 2s ease-in-out infinite"}}>📞</div>
      </div>
      <div style={{
        display:"inline-flex",alignItems:"center",gap:8,
        background:"rgba(245,158,11,0.15)",
        border:`1.5px solid ${C.a}50`,
        borderRadius:30,padding:"6px 16px",marginBottom:18,
      }}>
        <span style={{fontSize:13}}>⏳</span>
        <span style={{fontSize:12,fontWeight:700,color:C.a}}>السائق الأقرب مشغول حالياً</span>
      </div>
      <div style={{color:"white",fontSize:22,fontWeight:900,textAlign:"center",marginBottom:10,animation:"fadeUp 0.5s ease"}}>
        نتواصل مع السائق...
      </div>
      <div style={{color:"rgba(255,255,255,0.65)",fontSize:14,textAlign:"center",lineHeight:1.8,maxWidth:300,animation:"fadeUp 0.7s ease"}}>
        نطلب منه تقدير الوقت المتوقع للوصول إليك<br/>قد يستغرق هذا حتى دقيقة
      </div>
      <div style={{display:"flex",gap:8,marginTop:28}}>
        {[0,1,2].map(i=>(<div key={i} style={{width:10,height:10,borderRadius:"50%",background:C.a,animation:`dotPulse 1.4s ease-in-out ${i*0.2}s infinite`}}/>))}
      </div>
      {onCancel && (
        <button onClick={onCancel} style={{marginTop:36,background:"rgba(255,255,255,0.1)",border:"1px solid rgba(255,255,255,0.2)",color:"white",borderRadius:14,padding:"10px 24px",fontSize:13,fontWeight:600,cursor:"pointer"}}>
          إلغاء الطلب
        </button>
      )}
    </div>
  );
}

// 🆕 مودال: موافقة العميل على وقت السائق المشغول
// ════════════════════════════════════════════════════════════════
// 🗺️ AddressAutocomplete — حقل عنوان مع اقتراحات (Nominatim Syria)
// ════════════════════════════════════════════════════════════════
function AddressAutocomplete({ value, onChange, onSelect, placeholder, style }) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef(null);
  const lastQueryRef = useRef("");

  useEffect(() => {
    const q = (value || "").trim();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) { setSuggestions([]); return; }
    if (q === lastQueryRef.current) return;

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&countrycodes=sy&format=json&limit=6&accept-language=ar&addressdetails=1`;
        const res = await fetch(url, {
          headers: { "User-Agent": "Mazajik/1.0" },
        });
        if (!res.ok) throw new Error("fetch failed");
        const data = await res.json();
        lastQueryRef.current = q;
        setSuggestions(Array.isArray(data) ? data : []);
        setShowDropdown(true);
      } catch (e) {
        console.error("[AUTOCOMPLETE]", e);
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => debounceRef.current && clearTimeout(debounceRef.current);
  }, [value]);

  const handleSelect = (s) => {
    const display = s.display_name || "";
    // نختصر الاسم الطويل (نأخذ أول 3 أجزاء)
    const parts = display.split(", ");
    const shortName = parts.slice(0, 3).join("، ");
    onSelect({
      address: shortName,
      lat: parseFloat(s.lat),
      lng: parseFloat(s.lon),
      fullAddress: display,
    });
    setSuggestions([]);
    setShowDropdown(false);
  };

  return (
    <div style={{ position: "relative", ...style }}>
      <div style={{ position: "relative" }}>
        <input
          value={value}
          onChange={e => { onChange(e.target.value); setShowDropdown(true); }}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
          placeholder={placeholder || "🔍 ابدأ الكتابة للبحث..."}
          style={{
            width: "100%",
            background: C.bg,
            border: `1.5px solid ${C.border}`,
            borderRadius: 14,
            padding: "12px 40px 12px 14px",
            fontSize: 13,
            color: C.ink,
            outline: "none",
            fontFamily: "inherit",
          }}
        />
        <div style={{
          position: "absolute",
          right: 12,
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: 16,
          color: loading ? C.fuchsia : C.muted,
          pointerEvents: "none",
        }}>
          {loading ? "⏳" : "🔍"}
        </div>
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div style={{
          position: "absolute",
          top: "calc(100% + 6px)",
          left: 0,
          right: 0,
          background: C.card,
          borderRadius: 14,
          boxShadow: "0 12px 32px rgba(20,18,30,0.15)",
          border: `1px solid ${C.border}`,
          zIndex: 100,
          maxHeight: 280,
          overflowY: "auto",
          animation: "slideDown .2s ease",
        }}>
          {suggestions.map((s, i) => {
            const display = s.display_name || "";
            const parts = display.split(", ");
            const primary = parts[0] || "";
            const secondary = parts.slice(1, 3).join("، ");
            return (
              <button
                key={s.place_id || i}
                onClick={() => handleSelect(s)}
                style={{
                  width: "100%",
                  background: "transparent",
                  border: "none",
                  borderBottom: i < suggestions.length - 1 ? `1px solid ${C.border}` : "none",
                  padding: "11px 14px",
                  textAlign: "right",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  transition: "background 0.15s",
                }}
                onMouseEnter={e => e.currentTarget.style.background = C.bg}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <div style={{ fontSize: 16, flexShrink: 0 }}>📍</div>
                <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
                  <div style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: C.ink,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>{primary}</div>
                  {secondary && (
                    <div style={{
                      fontSize: 11,
                      color: C.muted,
                      marginTop: 2,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}>{secondary}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// 🛒 FloatingCart — زر السلة العائم
// ════════════════════════════════════════════════════════════════
function FloatingCart({ count, total, onClick, visible }) {
  const [pulse, setPulse] = useState(false);
  const prevCountRef = useRef(count);

  useEffect(() => {
    if (count > prevCountRef.current && count > 0) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 600);
      prevCountRef.current = count;
      return () => clearTimeout(t);
    }
    prevCountRef.current = count;
  }, [count]);

  if (!visible || count === 0) return null;

  return (
    <div style={{
      position: "absolute",
      bottom: 90, // فوق الـ BottomNav
      left: 16,
      zIndex: 950,
      animation: "slideUpFloat 0.5s cubic-bezier(0.34,1.4,0.64,1)",
    }}>
      <button
        onClick={onClick}
        style={{
          background: "linear-gradient(135deg, #FA097F, #9715AB, #01A7F4)",
          backgroundSize: "200% 200%",
          color: "white",
          border: "none",
          borderRadius: 24,
          padding: "12px 18px 12px 14px",
          cursor: "pointer",
          boxShadow: pulse
            ? "0 12px 32px rgba(250,9,127,0.55), 0 0 0 6px rgba(250,9,127,0.15)"
            : "0 10px 28px rgba(250,9,127,0.4)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          minWidth: 130,
          fontFamily: "inherit",
          animation: pulse ? "cartPulse 0.6s ease, gradientMove 4s ease infinite" : "gradientMove 4s ease infinite",
          transform: pulse ? "scale(1.05)" : "scale(1)",
          transition: "all 0.25s cubic-bezier(0.34,1.4,0.64,1)",
        }}
      >
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 22 }}>🛒</div>
          <div style={{
            position: "absolute",
            top: -6,
            right: -8,
            background: "white",
            color: "#FA097F",
            fontSize: 10,
            fontWeight: 900,
            borderRadius: 10,
            minWidth: 18,
            height: 18,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 4px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
          }}>{count}</div>
        </div>
        <div style={{ textAlign: "right", flex: 1 }}>
          <div style={{ fontSize: 9, fontWeight: 600, opacity: 0.85, marginBottom: 1 }}>
            عرض السلة
          </div>
          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: -0.2 }}>
            {(total || 0).toLocaleString("ar-SY")} ل.س
          </div>
        </div>
        <div style={{
          width: 26,
          height: 26,
          borderRadius: 9,
          background: "rgba(255,255,255,0.18)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          fontWeight: 800,
          flexShrink: 0,
        }}>←</div>
      </button>

      <style>{`
        @keyframes slideUpFloat {
          from { opacity: 0; transform: translateY(60px) scale(0.8); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes cartPulse {
          0%, 100% { transform: scale(1.05); }
          50% { transform: scale(1.1); }
        }
        @keyframes gradientMove {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════
//  🔔 NotificationDrawer — درج الإشعارات
// ══════════════════════════════════════════════════════════════
function NotificationDrawer({ open, onClose, notifications, onMarkAllRead, onCleanup, onNotifClick, loading }) {
  if (!open) return null;
  const COLOR_MAP = { fuchsia:"#FA097F",indigo:"#9715AB",blue:"#01A7F4",gold:"#E0A82E",success:"#16A34A",red:"#EF4444",muted:"#64748B" };
  const relTime = (iso) => {
    if (!iso) return "";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "الآن";
    if (diff < 3600) return `منذ ${Math.floor(diff/60)} د`;
    if (diff < 86400) return `منذ ${Math.floor(diff/3600)} س`;
    if (diff < 604800) return `منذ ${Math.floor(diff/86400)} يوم`;
    return new Date(iso).toLocaleDateString("ar-SY",{day:"numeric",month:"short"});
  };
  const unreadCount = notifications.filter(n=>!n.is_read).length;
  const hasRead = notifications.some(n=>n.is_read);

  return (<>
    <div onClick={onClose} style={{position:"absolute",inset:0,background:"rgba(20,18,30,0.55)",backdropFilter:"blur(6px)",zIndex:9990,animation:"fadeIn 0.25s ease"}}/>
    <div style={{position:"absolute",top:0,left:0,right:0,background:C.card,borderRadius:"0 0 24px 24px",zIndex:9991,maxHeight:"85%",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,0.25)",animation:"slideDownDrawer 0.35s cubic-bezier(0.34,1.4,0.64,1)",overflow:"hidden"}}>
      <div style={{padding:"16px 20px 14px",background:`linear-gradient(135deg, ${C.fuchsia}10, ${C.blue}10)`,borderBottom:`1px solid ${C.border}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${C.fuchsia},${C.blue})`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 4px 12px ${C.fuchsia}40`}}><span style={{fontSize:18}}>🔔</span></div>
            <div>
              <div style={{fontWeight:800,fontSize:15,color:C.ink}}>الإشعارات</div>
              {unreadCount > 0 && (<div style={{fontSize:11,color:C.fuchsia,fontWeight:700}}>{unreadCount} جديدة</div>)}
            </div>
          </div>
          <button onClick={onClose} style={{width:34,height:34,borderRadius:11,background:C.surface,border:"none",cursor:"pointer",fontSize:16,color:C.muted}}>✕</button>
        </div>
        {notifications.length > 0 && (
          <div style={{display:"flex",gap:8,marginTop:6}}>
            {unreadCount > 0 && (<button onClick={onMarkAllRead} style={{flex:1,background:C.card,border:`1.5px solid ${C.fuchsia}40`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:C.fuchsia,cursor:"pointer"}}>✓ تعليم الكل كمقروء</button>)}
            {hasRead && (<button onClick={onCleanup} style={{flex:1,background:C.card,border:`1.5px solid ${C.muted}30`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:C.muted,cursor:"pointer"}}>🗑️ حذف القديم</button>)}
          </div>
        )}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"8px 14px 14px"}}>
        {loading ? (
          <div style={{textAlign:"center",padding:30,color:C.muted}}>جارٍ التحميل...</div>
        ) : notifications.length === 0 ? (
          <div style={{textAlign:"center",padding:"40px 20px",color:C.muted}}>
            <div style={{fontSize:48,marginBottom:10,opacity:0.4}}>🔕</div>
            <div style={{fontSize:14,fontWeight:700,color:C.ink,marginBottom:4}}>لا توجد إشعارات</div>
            <div style={{fontSize:12}}>ستظهر هنا إشعارات طلباتك والعروض</div>
          </div>
        ) : notifications.map(n => {
          const accent = COLOR_MAP[n.color] || C.fuchsia;
          return (
            <div key={n.id} onClick={() => onNotifClick(n)} style={{background:n.is_read?C.card:`${accent}08`,borderRadius:14,padding:"12px 14px",marginTop:8,cursor:"pointer",border:n.is_read?`1px solid ${C.border}`:`1.5px solid ${accent}30`,transition:"all 0.2s",position:"relative"}}>
              {!n.is_read && (<div style={{position:"absolute",top:12,right:12,width:8,height:8,borderRadius:"50%",background:accent,boxShadow:`0 0 8px ${accent}`}}/>)}
              <div style={{display:"flex",alignItems:"flex-start",gap:11}}>
                <div style={{width:42,height:42,borderRadius:12,background:`${accent}15`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>{n.icon || "🔔"}</div>
                <div style={{flex:1,minWidth:0,paddingLeft:16}}>
                  <div style={{fontWeight:n.is_read?600:800,fontSize:13.5,color:C.ink,marginBottom:3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n.title}</div>
                  {n.body && (<div style={{fontSize:11.5,color:C.muted,lineHeight:1.6,marginBottom:4,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{n.body}</div>)}
                  <div style={{fontSize:10,color:C.muted,fontWeight:600,opacity:0.7}}>{relTime(n.created_at)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    <style>{`@keyframes slideDownDrawer{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
  </>);
}

// ══════════════════════════════════════════════════════════════
//  🔔 NotificationToast — تنبيه فوري عند وصول إشعار
// ══════════════════════════════════════════════════════════════
function NotificationToast({ notification, onClick, onClose }) {
  if (!notification) return null;
  const COLOR_MAP = { fuchsia:"#FA097F",indigo:"#9715AB",blue:"#01A7F4",gold:"#E0A82E",success:"#16A34A",red:"#EF4444",muted:"#64748B" };
  const accent = COLOR_MAP[notification.color] || C.fuchsia;
  return (
    <div style={{position:"absolute",top:16,left:12,right:12,background:C.card,borderRadius:18,padding:"14px 14px",zIndex:9995,boxShadow:`0 16px 48px rgba(0,0,0,0.25), 0 0 0 1.5px ${accent}50`,cursor:"pointer",animation:"slideDownToast 0.4s cubic-bezier(0.34,1.4,0.64,1)",display:"flex",alignItems:"center",gap:12}} onClick={onClick}>
      <div style={{width:44,height:44,borderRadius:13,background:`linear-gradient(135deg, ${accent}, ${accent}cc)`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:22,boxShadow:`0 4px 14px ${accent}40`}}>{notification.icon || "🔔"}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontWeight:800,fontSize:13,color:C.ink,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.title}</div>
        {notification.body && (<div style={{fontSize:11,color:C.muted,lineHeight:1.5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.body}</div>)}
      </div>
      <button onClick={(e) => { e.stopPropagation(); onClose(); }} style={{width:26,height:26,borderRadius:9,background:C.surface,border:"none",cursor:"pointer",fontSize:13,color:C.muted,flexShrink:0}}>✕</button>
      <style>{`@keyframes slideDownToast{from{transform:translateY(-100px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </div>
  );
}


function BusyDriverApprovalModal({approval, timer, onApprove, onReject, submitting}) {
  if (!approval) return null;
  const driver = approval.drivers;
  const minutes = approval.estimated_wait_minutes;
  const isUrgent = timer < 15;

  return (
    <div style={{
      position:"absolute",inset:0,zIndex:10000,
      background:"rgba(26,15,60,0.85)",
      backdropFilter:"blur(8px)",
      display:"flex",alignItems:"flex-end",justifyContent:"center",
      animation:"fadeIn 0.3s ease",
    }}>
      <div style={{
        background:C.card,
        borderRadius:"32px 32px 0 0",
        width:"100%",
        maxHeight:"94%",
        overflowY:"auto",
        boxShadow:"0 -20px 80px rgba(0,0,0,0.4)",
        animation:"slideUp 0.4s cubic-bezier(0.34,1.4,0.64,1)",
      }}>
        {/* Drag handle */}
        <div style={{display:"flex",justifyContent:"center",padding:"10px 0 4px"}}>
          <div style={{width:40,height:4,borderRadius:2,background:C.border}}/>
        </div>

        {/* Timer */}
        <div style={{padding:"6px 20px",display:"flex",justifyContent:"center"}}>
          <div style={{
            display:"inline-flex",alignItems:"center",gap:8,
            background: isUrgent ? "#FEE2E2" : `${C.s}15`,
            border:`1.5px solid ${isUrgent ? "#EF4444" : C.s}40`,
            borderRadius:30,padding:"6px 16px",
            animation: isUrgent ? "pulseUrgent 1s ease-in-out infinite" : "none",
          }}>
            <Ic n="clock" size={14} color={isUrgent ? "#EF4444" : C.s}/>
            <span style={{fontSize:12,fontWeight:800,color: isUrgent ? "#EF4444" : C.s}}>
              بقي {timer} ثانية للقرار
            </span>
          </div>
        </div>

        {/* Header */}
        <div style={{padding:"10px 24px 0",textAlign:"center"}}>
          <div style={{
            display:"inline-flex",alignItems:"center",gap:6,
            background:`${C.a}15`,border:`1px solid ${C.a}40`,
            borderRadius:30,padding:"4px 12px",marginBottom:12,
          }}>
            <span style={{fontSize:13}}>⏰</span>
            <span style={{fontSize:11,fontWeight:700,color:"#B45309"}}>السائق متاح بعد {minutes} دقيقة</span>
          </div>
          <div style={{fontWeight:900,fontSize:22,color:C.p,marginBottom:6}}>
            هل توافق على الانتظار؟
          </div>
          <div style={{fontSize:13,color:C.muted,lineHeight:1.7}}>
            السائق الأقرب لك مشغول حالياً<br/>وسيتفرّغ لتوصيل طلبك خلال {minutes} دقيقة
          </div>
        </div>

        {/* Driver Card */}
        <div style={{padding:"18px 20px 0"}}>
          <div style={{
            background:`linear-gradient(140deg,#1B1A2E 0%,#2A1730 100%)`,
            borderRadius:20,padding:"18px",position:"relative",overflow:"hidden",
          }}>
            <div style={{position:"absolute",top:-25,left:-25,width:90,height:90,borderRadius:"50%",background:`${C.s}30`,filter:"blur(28px)"}}/>
            <div style={{position:"absolute",bottom:-15,right:-15,width:70,height:70,borderRadius:"50%",background:`${C.a}30`,filter:"blur(22px)"}}/>

            <div style={{display:"flex",alignItems:"center",gap:14,position:"relative",zIndex:1}}>
              <div style={{position:"relative",width:66,height:66,flexShrink:0}}>
                <div style={{position:"absolute",inset:-2,borderRadius:"50%",background:`conic-gradient(${C.s},${C.a},${C.s})`,animation:"rotate 4s linear infinite"}}/>
                <div style={{position:"absolute",inset:0,borderRadius:"50%",background:C.p,padding:2}}>
                  {driver?.avatar_url
                    ?<img src={driver.avatar_url} style={{width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover",display:"block"}} alt="driver"/>
                    :<div style={{width:"100%",height:"100%",borderRadius:"50%",background:`linear-gradient(135deg,${C.s},#C20899)`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:22,color:"white"}}>{(driver?.profiles?.name||"س")[0]}</div>
                  }
                </div>
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{color:"white",fontWeight:800,fontSize:17}}>{driver?.profiles?.name||"السائق"}</div>
                <div style={{color:"rgba(255,255,255,0.65)",fontSize:12,marginTop:3}}>
                  ⭐ {driver?.rating||"5.0"} • {driver?.total_orders||0} طلب • 🚗 {driver?.vehicle_model||driver?.vehicle_type||"—"}
                </div>
              </div>
              <div style={{
                background:`${C.a}20`,
                border:`1.5px solid ${C.a}60`,
                borderRadius:14,
                padding:"8px 14px",
                textAlign:"center",
                position:"relative",
                zIndex:1,
              }}>
                <div style={{fontSize:22,fontWeight:900,color:C.a,lineHeight:1}}>{minutes}</div>
                <div style={{fontSize:9,fontWeight:600,color:"rgba(252,176,32,0.85)",marginTop:2}}>دقيقة</div>
              </div>
            </div>
          </div>
        </div>

        {/* Info box */}
        <div style={{padding:"14px 20px 0"}}>
          <div style={{
            background:`${C.s}08`,
            border:`1px solid ${C.s}25`,
            borderRadius:12,
            padding:"10px 12px",
            fontSize:11,
            color:"#9A3F1E",
            lineHeight:1.7,
          }}>
            💡 <span style={{fontWeight:700}}>لو رفضت:</span> سنبحث عن سائق آخر تلقائياً
          </div>
        </div>

        {/* Action buttons */}
        <div style={{padding:"16px 20px 28px",display:"flex",flexDirection:"column",gap:10}}>
          <button onClick={onApprove} disabled={submitting}
            style={{
              width:"100%",
              background: submitting ? "#94A3B8" : `linear-gradient(135deg,${C.success},#16A34A)`,
              color:"white",borderRadius:18,padding:"16px",
              fontSize:16,fontWeight:800,border:"none",
              cursor: submitting ? "not-allowed" : "pointer",
              boxShadow: submitting ? "none" : `0 8px 24px ${C.success}40`,
              display:"flex",alignItems:"center",justifyContent:"center",gap:8,
            }}>
            {submitting ? (
              <><div style={{width:18,height:18,borderRadius:"50%",border:"2.5px solid rgba(255,255,255,0.3)",borderTopColor:"white",animation:"spin 0.7s linear infinite"}}/>جارٍ الموافقة...</>
            ) : (
              <>✅ موافق — انتظر السائق</>
            )}
          </button>
          <button onClick={onReject} disabled={submitting}
            style={{
              width:"100%",
              background:"transparent",
              color: "#EF4444",
              borderRadius:14,padding:"12px",
              fontSize:13,fontWeight:700,
              border:`1.5px solid #EF444430`,
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.4 : 1,
            }}>
            ❌ ابحث عن سائق آخر
          </button>
        </div>
      </div>
    </div>
  );
}

// 🆕 شاشة Queue: كل السائقين مشغولين
function QueueModeOverlay({onClose}) {
  return (
    <div style={{
      position:"absolute",inset:0,zIndex:10000,
      background:`linear-gradient(160deg,${C.p} 0%,#C20899 100%)`,
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      padding:"24px",animation:"fadeIn 0.3s ease",
    }}>
      <div style={{fontSize:80,marginBottom:24,animation:"bounceIn 0.6s ease"}}>📋</div>
      <div style={{
        background:`${C.a}20`,border:`1.5px solid ${C.a}50`,
        borderRadius:30,padding:"6px 16px",marginBottom:16,
      }}>
        <span style={{fontSize:12,fontWeight:700,color:C.a}}>قائمة الانتظار</span>
      </div>
      <div style={{color:"white",fontSize:22,fontWeight:900,textAlign:"center",marginBottom:10}}>
        كل السائقين مشغولين حالياً 😔
      </div>
      <div style={{color:"rgba(255,255,255,0.7)",fontSize:14,textAlign:"center",lineHeight:1.8,maxWidth:300}}>
        نعتذر منك على التأخير<br/>
        طلبك مسجّل في قائمة الانتظار وسنبلغك فور توفّر سائق
      </div>
      <div style={{
        background:"rgba(255,255,255,0.08)",
        border:"1px solid rgba(255,255,255,0.15)",
        borderRadius:16,padding:"14px 18px",marginTop:24,maxWidth:340,
      }}>
        <div style={{color:C.s,fontSize:12,fontWeight:700,marginBottom:8}}>💡 شو يصير الآن:</div>
        <div style={{color:"rgba(255,255,255,0.75)",fontSize:11,lineHeight:2}}>
          <div>• أول سائق يخلّص طلبه راح يستلم طلبك تلقائياً</div>
          <div>• راح تستلم إشعار فوراً</div>
          <div>• تقدر تتابع حالة الطلب من "طلباتي"</div>
        </div>
      </div>
      <button onClick={onClose} style={{
        marginTop:32,background:C.s,color:"white",borderRadius:16,
        padding:"14px 32px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",
        boxShadow:`0 8px 24px ${C.s}50`,
      }}>
        حسناً — العودة للرئيسية
      </button>
    </div>
  );
}

function DriverFoundModal({driver,distance,total,itemsCount,onConfirm,onCancel,confirming}) {
  const [show,setShow]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setShow(true),50);return()=>clearTimeout(t);},[]);
  if(!driver) return null;
  const phone=driver.profiles?.phone;

  return (
    <div style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(26,15,60,0.7)",backdropFilter:"blur(8px)",display:"flex",alignItems:"flex-end",justifyContent:"center",animation:"fadeIn 0.3s ease"}}>
      <div style={{background:C.card,borderRadius:"32px 32px 0 0",width:"100%",maxHeight:"94%",overflowY:"auto",boxShadow:"0 -20px 80px rgba(0,0,0,0.4)",transform:show?"translateY(0)":"translateY(100%)",transition:"transform 0.5s cubic-bezier(0.34,1.4,0.64,1)",position:"relative"}}>
        <div style={{display:"flex",justifyContent:"center",padding:"10px 0 4px"}}>
          <div style={{width:40,height:4,borderRadius:2,background:C.border}}/>
        </div>
        <div style={{padding:"12px 24px 0",textAlign:"center"}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:`${C.success}15`,border:`1px solid ${C.success}30`,borderRadius:30,padding:"5px 14px",animation:"bounceIn 0.6s ease 0.2s both"}}>
            <span style={{fontSize:14}}>🎉</span>
            <span style={{fontSize:12,fontWeight:700,color:C.success}}>تم العثور على سائق قريب</span>
          </div>
          <div style={{fontWeight:900,fontSize:22,color:C.p,marginTop:14,animation:"fadeUp 0.5s ease 0.3s both"}}>سائقك جاهز للانطلاق</div>
          <div style={{fontSize:13,color:C.muted,marginTop:4,animation:"fadeUp 0.5s ease 0.4s both"}}>يبعد عنك <span style={{fontWeight:800,color:C.s}}>{distance} كم</span> فقط</div>
        </div>
        <div style={{padding:"20px 20px 0",animation:"fadeUp 0.5s ease 0.5s both"}}>
          <div style={{background:`linear-gradient(140deg,#FA097F 0%,#C20899 100%)`,borderRadius:24,padding:"22px 18px 18px",position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",top:-30,left:-30,width:100,height:100,borderRadius:"50%",background:`${C.s}30`,filter:"blur(30px)"}}/>
            <div style={{position:"absolute",bottom:-20,right:-20,width:80,height:80,borderRadius:"50%",background:`${C.a}30`,filter:"blur(25px)"}}/>
            <div style={{display:"flex",justifyContent:"center",marginBottom:14,position:"relative",zIndex:1}}>
              <div style={{position:"relative",width:96,height:96}}>
                <div style={{position:"absolute",inset:-3,borderRadius:"50%",background:`conic-gradient(${C.s},${C.a},${C.s})`,animation:"rotate 4s linear infinite"}}/>
                <div style={{position:"absolute",inset:0,borderRadius:"50%",background:C.p,padding:3}}>
                  {driver.avatar_url
                    ?<img src={driver.avatar_url} style={{width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover",display:"block"}} alt="driver"/>
                    :<div style={{width:"100%",height:"100%",borderRadius:"50%",background:`linear-gradient(135deg,${C.s},#C20899)`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:34,color:"white"}}>{(driver.profiles?.name||"س")[0]}</div>
                  }
                </div>
                <div style={{position:"absolute",bottom:-2,right:-2,width:28,height:28,borderRadius:"50%",background:C.success,border:`3px solid ${C.p}`,display:"flex",alignItems:"center",justifyContent:"center",zIndex:2}}>
                  <Ic n="check" size={12} color="white"/>
                </div>
              </div>
            </div>
            <div style={{textAlign:"center",position:"relative",zIndex:1}}>
              <div style={{color:"white",fontWeight:800,fontSize:20}}>{driver.profiles?.name||"السائق"}</div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,marginTop:6}}>
                <div style={{display:"flex",gap:2}}>
                  {[0,1,2,3,4].map(i=>(<span key={i} style={{color:C.a,fontSize:14,animation:`starPop 0.4s ease ${0.7+i*0.08}s both`,display:"inline-block"}}>★</span>))}
                </div>
                <span style={{color:"rgba(255,255,255,0.85)",fontSize:13,fontWeight:700}}>{driver.rating||"5.0"}</span>
                <span style={{color:"rgba(255,255,255,0.5)",fontSize:11}}>({driver.total_orders||0} طلب)</span>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:18,position:"relative",zIndex:1}}>
              {[
                {icon:"📍",label:"المسافة",value:`${distance} كم`},
                {icon:"🚗",label:"المركبة",value:driver.vehicle_model||driver.vehicle_type||"—"},
                {icon:"🔢",label:"اللوحة",value:driver.plate_number||"—",ltr:true},
                {icon:"⏱",label:"الوصول المتوقع",value:`${Math.max(5,Math.ceil(distance*3))} دقيقة`},
              ].map((stat,i)=>(
                <div key={i} style={{background:"rgba(255,255,255,0.1)",borderRadius:14,padding:"10px 12px",animation:`fadeUp 0.4s ease ${0.6+i*0.08}s both`,backdropFilter:"blur(10px)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
                    <span style={{fontSize:13}}>{stat.icon}</span>
                    <span style={{color:"rgba(255,255,255,0.55)",fontSize:10,fontWeight:600}}>{stat.label}</span>
                  </div>
                  <div style={{color:"white",fontWeight:700,fontSize:13,direction:stat.ltr?"ltr":"rtl",textAlign:stat.ltr?"left":"right"}}>{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{padding:"16px 20px 0",animation:"fadeUp 0.5s ease 0.7s both"}}>
          <div style={{background:C.bg,borderRadius:16,padding:"14px 16px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:11,color:C.muted,marginBottom:2}}>إجمالي الطلب</div>
                <div style={{fontSize:13,color:C.p}}><span style={{fontWeight:700}}>{itemsCount}</span> صنف</div>
              </div>
              <div style={{textAlign:"left"}}>
                <div style={{fontSize:11,color:C.muted,marginBottom:2}}>المبلغ المطلوب</div>
                <div style={{fontWeight:900,fontSize:20,color:C.s,letterSpacing:-0.5}}>{fp(total)}</div>
              </div>
            </div>
          </div>
        </div>
        <div style={{padding:"16px 20px 28px",display:"flex",flexDirection:"column",gap:10,animation:"fadeUp 0.5s ease 0.8s both"}}>
          <button onClick={onConfirm} disabled={confirming} style={{width:"100%",background:confirming?C.muted:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:18,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:confirming?"not-allowed":"pointer",boxShadow:confirming?"none":`0 8px 24px ${C.s}50`,transition:"all 0.2s",display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
            {confirming?(<><div style={{width:18,height:18,borderRadius:"50%",border:"2.5px solid rgba(255,255,255,0.3)",borderTopColor:"white",animation:"spin 0.7s linear infinite"}}/>جارٍ الإرسال...</>):(<>تأكيد وإرسال الطلب 🚀</>)}
          </button>
          <button onClick={onCancel} disabled={confirming} style={{width:"100%",background:"transparent",color:C.muted,borderRadius:14,padding:"10px",fontSize:13,fontWeight:600,border:"none",cursor:confirming?"not-allowed":"pointer",opacity:confirming?0.4:1}}>إلغاء والعودة</button>
        </div>
      </div>
    </div>
  );
}

function OrderSentOverlay({onDone}) {
  useEffect(()=>{const t=setTimeout(onDone,2400);return()=>clearTimeout(t);},[]);
  return (
    <div style={{position:"absolute",inset:0,zIndex:10001,background:`linear-gradient(160deg,${C.success} 0%,#16A34A 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,animation:"fadeIn 0.3s ease"}}>
      <div style={{width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:32,animation:"successScale 0.6s cubic-bezier(0.34,1.6,0.64,1)",position:"relative"}}>
        <div style={{position:"absolute",inset:-8,borderRadius:"50%",border:"3px solid rgba(255,255,255,0.3)",animation:"ringExpand 1.5s ease-out infinite"}}/>
        <svg width="68" height="68" viewBox="0 0 68 68" style={{display:"block"}}>
          <circle cx="34" cy="34" r="30" fill="white" />
          <path d="M20 34 L30 44 L48 26" stroke={C.success} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="50" strokeDashoffset="50" style={{animation:"checkDraw 0.5s ease-out 0.3s forwards"}}/>
        </svg>
      </div>
      <div style={{color:"white",fontSize:26,fontWeight:900,textAlign:"center",marginBottom:10,animation:"fadeUp 0.5s ease 0.4s both"}}>تم إرسال طلبك ✓</div>
      <div style={{color:"rgba(255,255,255,0.85)",fontSize:14,textAlign:"center",lineHeight:1.7,maxWidth:280,animation:"fadeUp 0.5s ease 0.6s both"}}>سنعلمك فور قبول السائق<br/>وسيظهر هنا تتبع لحظة بلحظة</div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// SCREENS
// ══════════════════════════════════════════════════════════════

function SplashScreen({go}) {
  const vidRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const videoUrl = getSplashVideoUrl();
  const goneDone = useRef(false);
  const done = () => { if(!goneDone.current){ goneDone.current=true; go(); } };

  const tryPlay = () => {
    const v = vidRef.current;
    if (!v) return;
    v.muted = true;
    v.volume = 0;
    v.play().catch(() => {});
  };

  useEffect(() => {
    const fallback = setTimeout(done, 12000);
    return () => clearTimeout(fallback);
  }, []);

  return (
    <div style={{position:"fixed",inset:0,zIndex:99999,background:"#000",overflow:"hidden"}}>
      <video
        ref={vidRef}
        src={videoUrl}
        playsInline
        autoPlay
        muted
        preload="auto"
        onCanPlay={tryPlay}
        onPlay={() => setVisible(true)}
        onEnded={done}
        onError={done}
        style={{
          width:"100%",height:"100%",objectFit:"cover",display:"block",
          opacity: visible ? 1 : 0,
          transition: "opacity 0.2s ease",
        }}
      />
    </div>
  );
}

function LoginScreen({go,onLogin,onGuest}) {
  const [phone,setPhone]=useState("");
  const [pass,setPass]=useState("");
  const [loading,setLoading]=useState(false);
  const [guestLoading,setGuestLoading]=useState(false);
  const [error,setError]=useState("");
  const [showPass,setShowPass]=useState(false);
  const [remember,setRemember]=useState(false);

  const loginPass=async()=>{
    if(!phone||!pass){setError("أدخل رقم الهاتف وكلمة المرور");return;}
    setLoading(true);setError("");
    try{const {user}=await signInCustomer({phone,password:pass});onLogin(user);go("home");}
    catch{setError("رقم الهاتف أو كلمة المرور غير صحيحة");}
    finally{setLoading(false);}
  };

  const loginAsGuest=async()=>{
    setGuestLoading(true);setError("");
    try{
      const {data,error:e}=await supabase.auth.signInAnonymously();
      if(e)throw e;
      await supabase.from("profiles").upsert({id:data.user.id,name:`زائر_${Math.floor(Math.random()*9000+1000)}`,role:"customer"});
      onLogin(data.user);go("home");
    }catch{onGuest();go("home");}
    finally{setGuestLoading(false);}
  };

  const fld={display:"flex",alignItems:"center",background:"#F8F8FB",border:"1.5px solid #EAEAF0",borderRadius:15,overflow:"hidden"};
  const inp={flex:1,background:"transparent",border:"none",padding:"15px 10px",fontSize:15,color:"#1a1a2e",outline:"none",direction:"rtl",textAlign:"right",fontFamily:"inherit"};
  const ico={padding:"0 13px",display:"flex",alignItems:"center"};

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",background:"white",fontFamily:"'Cairo',sans-serif"}}>

      {/* ═══ أعلى — خلفية داكنة + لوغو ═══ */}
      <div className="mzj-auth-top" style={{background:"linear-gradient(168deg,#1A0033 0%,#3E006A 42%,#9E0099 80%,#C20899 100%)",padding:"52px 24px 72px",display:"flex",flexDirection:"column",alignItems:"center",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",width:320,height:320,borderRadius:"50%",border:"1px solid rgba(255,140,230,0.11)",top:"50%",left:"50%",transform:"translate(-50%,-55%)"}}/>
        <div style={{position:"absolute",width:230,height:230,borderRadius:"50%",border:"1.5px solid rgba(255,140,230,0.18)",top:"50%",left:"50%",transform:"translate(-50%,-55%)"}}/>
        {/* أيقونة المتجر */}
        <div style={{position:"relative",marginBottom:20}}>
          <div style={{position:"absolute",top:-10,right:-8,width:13,height:13,borderRadius:"50%",background:"rgba(255,255,255,0.32)",animation:"fb1 3s ease-in-out infinite"}}/>
          <div style={{position:"absolute",bottom:4,left:-12,width:9,height:9,borderRadius:"50%",background:"rgba(255,200,240,0.38)",animation:"fb2 4s ease-in-out infinite"}}/>
          <div style={{position:"absolute",top:8,left:-16,width:6,height:6,borderRadius:"50%",background:"rgba(255,255,255,0.25)",animation:"fb1 3.5s 1s ease-in-out infinite"}}/>
          <div className="mzj-auth-logo" style={{width:114,height:114,borderRadius:34,background:"linear-gradient(145deg,rgba(255,255,255,0.22),rgba(255,255,255,0.06))",border:"2px solid rgba(255,255,255,0.28)",backdropFilter:"blur(12px)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 12px 40px rgba(0,0,0,0.28),inset 0 1px 0 rgba(255,255,255,0.22)"}}>
            <svg width={66} height={66} viewBox="0 0 64 64" fill="none">
              <rect x="10" y="10" width="44" height="9" rx="4.5" fill="white"/>
              <path d="M14 19 L18 53 L46 53 L50 19 Z" fill="rgba(255,255,255,0.93)"/>
              <rect x="36" y="2" width="5" height="22" rx="2.5" fill="#FF80CC"/>
              <line x1="15" y1="28" x2="49" y2="28" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <line x1="16" y1="36" x2="48" y2="36" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <line x1="17" y1="44" x2="47" y2="44" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <circle cx="24" cy="45" r="3.5" fill="rgba(255,120,210,0.55)"/>
              <circle cx="32" cy="41" r="4.5" fill="rgba(255,120,210,0.45)"/>
              <circle cx="41" cy="46" r="3" fill="rgba(255,120,210,0.55)"/>
              <path d="M18 21 L20 50" stroke="rgba(255,255,255,0.3)" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </div>
        </div>
        <div className="mzj-auth-title" style={{color:"white",fontSize:30,fontWeight:900,letterSpacing:-0.5}}>مرحباً بك في مزاجيك</div>
        <div className="mzj-auth-sub" style={{color:"rgba(255,255,255,0.52)",fontSize:14,marginTop:7}}>سجّل دخولك برقم الهاتف</div>
      </div>

      {/* ═══ انتقال منحنى ═══ */}
      <div style={{background:"linear-gradient(168deg,#1A0033,#C20899)",lineHeight:0,marginTop:-1}}>
        <svg viewBox="0 0 500 36" preserveAspectRatio="none" style={{display:"block",width:"100%",height:36}}>
          <path fill="white" d="M0,36 C125,0 375,0 500,36 Z"/>
        </svg>
      </div>

      {/* ═══ نموذج ═══ */}
      <div className="mzj-auth-form" style={{flex:1,padding:"6px 24px 36px",display:"flex",flexDirection:"column"}}>
        {error&&<ErrMsg msg={error}/>}

        <div style={{marginBottom:17}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:7,textAlign:"right"}}>رقم الهاتف</div>
          <div style={fld}>
            <div style={ico}><Ic n="phone" size={20} color="#C20899"/></div>
            <input value={phone} onChange={e=>setPhone(e.target.value)} type="text" placeholder="+963 9XX XXX XXX" style={inp} onKeyDown={e=>e.key==="Enter"&&loginPass()}/>
          </div>
        </div>

        <div style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:7,textAlign:"right"}}>كلمة المرور</div>
          <div style={fld}>
            <div style={{...ico,cursor:"pointer"}} onClick={()=>setShowPass(v=>!v)}>
              <Ic n="eye" size={20} color={showPass?"#C20899":"#BBBBCC"}/>
            </div>
            <input value={pass} onChange={e=>setPass(e.target.value)} type={showPass?"text":"password"} placeholder="••••••••" style={inp} onKeyDown={e=>e.key==="Enter"&&loginPass()}/>
            <div style={ico}><Ic n="lock" size={20} color="#C20899"/></div>
          </div>
        </div>

        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
          <span style={{fontSize:13,color:"#C20899",fontWeight:600,cursor:"pointer"}}>نسيت كلمة المرور؟</span>
          <div style={{display:"flex",alignItems:"center",gap:7,cursor:"pointer"}} onClick={()=>setRemember(v=>!v)}>
            <span style={{fontSize:13,color:"#555"}}>تذكرني</span>
            <div style={{width:20,height:20,borderRadius:"50%",border:`2px solid ${remember?"#C20899":"#CCC"}`,background:remember?"#C20899":"transparent",display:"flex",alignItems:"center",justifyContent:"center",transition:"all .2s"}}>
              {remember&&<div style={{width:7,height:7,borderRadius:"50%",background:"white"}}/>}
            </div>
          </div>
        </div>

        <button onClick={loginPass} disabled={loading}
          style={{width:"100%",background:loading?"#CCC":"linear-gradient(135deg,#C20899,#8A0088)",color:"white",borderRadius:18,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",boxShadow:loading?"none":"0 8px 28px rgba(194,8,153,0.35)",marginBottom:18,transition:"opacity .2s"}}>
          {loading?"جاري الدخول...":"دخول ←"}
        </button>

        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
          <div style={{flex:1,height:1,background:"#EBEBF0"}}/>
          <span style={{fontSize:13,color:"#BBBBBB"}}>أو</span>
          <div style={{flex:1,height:1,background:"#EBEBF0"}}/>
        </div>

        <button onClick={loginAsGuest} disabled={guestLoading||loading}
          style={{width:"100%",background:"white",border:"1.5px solid #EBEBF0",color:"#2a2a3a",borderRadius:18,padding:"14px",fontSize:15,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10,marginBottom:22,opacity:guestLoading?0.7:1}}>
          {guestLoading
            ?<><div style={{width:16,height:16,borderRadius:"50%",border:"2px solid #EEE",borderTop:"2px solid #C20899",animation:"spin .8s linear infinite"}}/>جاري الدخول...</>
            :<><Ic n="user" size={18} color="#C20899"/> تصفح كزائر</>}
        </button>

        <div style={{textAlign:"center",fontSize:13.5,color:"#888"}}>
          ليس لديك حساب؟{" "}<span onClick={()=>go("register")} style={{color:"#C20899",fontWeight:700,cursor:"pointer"}}>إنشاء حساب جديد</span>
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

function RegisterScreen({go,onLogin}) {
  const [phase,setPhase]=useState("form");
  const [form,setForm]=useState({name:"",phone:"",address:"",password:"",confirm:""});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [otp,setOtp]=useState(["","","",""]);
  const [resendLeft,setResendLeft]=useState(0);
  const otpRefs=[useRef(),useRef(),useRef(),useRef()];
  const set = k => e => setForm(prev=>({...prev,[k]:e.target.value}));

  useEffect(()=>{
    if(resendLeft<=0) return;
    const t=setTimeout(()=>setResendLeft(r=>r-1),1000);
    return ()=>clearTimeout(t);
  },[resendLeft]);

  const sendOtp=async()=>{
    if(!form.name||!form.phone||!form.password||!form.address){setError("يرجى ملء جميع الحقول المطلوبة");return;}
    if(form.password!==form.confirm){setError("كلمتا المرور غير متطابقتين");return;}
    if(form.password.length<6){setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");return;}
    setLoading(true);setError("");
    try{
      const {data,error:e}=await supabase.functions.invoke("send-otp",{body:{phone:form.phone,name:form.name}});
      if(e) throw new Error("فشل الاتصال بالسيرفر");
      if(data?.error) throw new Error(data.error);
      setPhase("otp");setResendLeft(60);setOtp(["","","",""]);
    }catch(e){setError(e.message||"فشل إرسال الرمز");}
    finally{setLoading(false);}
  };

  const handleOtpChange=(i,val)=>{
    const v=val.replace(/\D/g,"").slice(-1);
    const next=[...otp];next[i]=v;setOtp(next);
    if(v&&i<3) otpRefs[i+1].current?.focus();
  };

  const handleOtpKey=(i,e)=>{
    if(e.key==="Backspace"&&!otp[i]&&i>0){
      const next=[...otp];next[i-1]="";setOtp(next);
      otpRefs[i-1].current?.focus();
    }
  };

  const verifyAndCreate=async()=>{
    const code=otp.join("");
    if(code.length!==4){setError("أدخل الرمز المكوّن من 4 أرقام");return;}
    setLoading(true);setError("");
    try{
      const {data,error:e}=await supabase.functions.invoke("verify-otp",{body:{phone:form.phone,code}});
      if(e) throw new Error("فشل الاتصال بالسيرفر");
      if(data?.error) throw new Error(data.error);
      if(!data?.success) throw new Error("رمز غير صحيح");
      const {user}=await signUpCustomer({name:form.name,phone:form.phone,password:form.password,address:form.address});
      onLogin(user);go("home");
    }catch(e){setError(e.message.includes("already registered")?"هذا الرقم مسجّل مسبقاً":e.message||"رمز غير صحيح");}
    finally{setLoading(false);}
  };

  const resend=async()=>{
    if(resendLeft>0) return;
    setLoading(true);setError("");
    try{
      const {data,error:e}=await supabase.functions.invoke("send-otp",{body:{phone:form.phone,name:form.name}});
      if(e) throw new Error("فشل الاتصال بالسيرفر");
      if(data?.error) throw new Error(data.error);
      setResendLeft(60);setOtp(["","","",""]);
      otpRefs[0].current?.focus();
    }catch(e){setError(e.message||"فشل إرسال الرمز");}
    finally{setLoading(false);}
  };

  const GOVS=["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","دير الزور","الرقة","الحسكة","درعا","السويداء","القنيطرة"];
  const fields=[
    {k:"name",lbl:"الاسم الكامل",type:"text",ph:"محمد أحمد"},
    {k:"phone",lbl:"رقم الهاتف",type:"text",ph:"+963 9XX XXX XXX"},
    {k:"password",lbl:"كلمة المرور",type:"password",ph:"••••••••"},
    {k:"confirm",lbl:"تأكيد كلمة المرور",type:"password",ph:"••••••••"},
  ];

  const fld={display:"flex",alignItems:"center",background:"#F8F8FB",border:"1.5px solid #EAEAF0",borderRadius:15,overflow:"hidden"};
  const inp={flex:1,background:"transparent",border:"none",padding:"14px 10px",fontSize:14.5,color:"#1a1a2e",outline:"none",direction:"rtl",textAlign:"right",fontFamily:"inherit"};
  const ico={padding:"0 13px",display:"flex",alignItems:"center"};

  const FIELD_ICONS={name:"user",phone:"phone",password:"lock",confirm:"lock"};
  const [showPass2,setShowPass2]=useState(false);
  const [showConf,setShowConf]=useState(false);

  if(phase==="otp") return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",background:"white",fontFamily:"'Cairo',sans-serif"}}>
      <div style={{background:"linear-gradient(168deg,#1A0033 0%,#3E006A 42%,#9E0099 80%,#C20899 100%)",padding:"44px 24px 56px",display:"flex",flexDirection:"column",alignItems:"center",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",width:240,height:240,borderRadius:"50%",border:"1px solid rgba(255,140,230,0.15)",top:"50%",left:"50%",transform:"translate(-50%,-50%)"}}/>
        <div style={{fontSize:72,filter:"drop-shadow(0 6px 14px rgba(180,0,130,0.5))",marginBottom:10}}>📱</div>
        <div style={{color:"white",fontSize:26,fontWeight:900,letterSpacing:-0.4}}>أدخل رمز التحقق</div>
        <div style={{color:"rgba(255,255,255,0.55)",fontSize:13,marginTop:8,textAlign:"center",lineHeight:1.7}}>
          أرسلنا رمزاً من 4 أرقام إلى<br/>
          <span style={{fontWeight:700,color:"rgba(255,255,255,0.85)"}}>{form.phone}</span>
        </div>
      </div>
      <div style={{background:"linear-gradient(168deg,#1A0033,#C20899)",lineHeight:0,marginTop:-1}}>
        <svg viewBox="0 0 500 36" preserveAspectRatio="none" style={{display:"block",width:"100%",height:36}}>
          <path fill="white" d="M0,36 C125,0 375,0 500,36 Z"/>
        </svg>
      </div>
      <div style={{flex:1,padding:"14px 24px 36px",display:"flex",flexDirection:"column",alignItems:"center",gap:0}}>
        {error&&<ErrMsg msg={error}/>}
        <div className="mzj-otp-row" style={{display:"flex",gap:14,justifyContent:"center",direction:"ltr",width:"100%",marginBottom:28,marginTop:8}}>
          {[0,1,2,3].map(i=>(
            <input key={i} ref={otpRefs[i]} value={otp[i]}
              onChange={e=>handleOtpChange(i,e.target.value)}
              onKeyDown={e=>handleOtpKey(i,e)}
              type="tel" inputMode="numeric" maxLength={1}
              className="mzj-otp-box"
              style={{flex:1,maxWidth:72,height:72,textAlign:"center",fontSize:30,fontWeight:800,background:"#F8F8FB",border:`2px solid ${otp[i]?"#C20899":"#EAEAF0"}`,borderRadius:18,color:"#1a1a2e",outline:"none",transition:"border-color .2s"}}
            />
          ))}
        </div>
        <button onClick={verifyAndCreate} disabled={loading||otp.join("").length!==4}
          style={{width:"100%",background:otp.join("").length===4?"linear-gradient(135deg,#C20899,#8A0088)":"#DDD",color:"white",borderRadius:18,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",boxShadow:otp.join("").length===4?"0 8px 28px rgba(194,8,153,0.32)":"none",marginBottom:16,transition:"all .2s",opacity:loading?0.7:1}}>
          {loading?"جاري التحقق...":"✓ تحقق وأنشئ الحساب"}
        </button>
        <button onClick={resend} disabled={loading||resendLeft>0}
          style={{background:"none",border:"none",color:resendLeft>0?"#BBB":"#C20899",fontSize:14,cursor:resendLeft>0?"default":"pointer",fontWeight:600,padding:"10px 0"}}>
          {resendLeft>0?`إعادة الإرسال بعد ${resendLeft} ث`:"↩ إعادة إرسال الرمز"}
        </button>
        <button onClick={()=>{setPhase("form");setError("");}}
          style={{background:"none",border:"none",color:"#AAA",fontSize:13,cursor:"pointer",padding:"6px 0",marginTop:4}}>
          ← العودة لتعديل البيانات
        </button>
      </div>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",background:"white",fontFamily:"'Cairo',sans-serif"}}>

      {/* ═══ أعلى داكن ═══ */}
      <div className="mzj-auth-top" style={{background:"linear-gradient(168deg,#1A0033 0%,#3E006A 42%,#9E0099 80%,#C20899 100%)",padding:"40px 24px 64px",display:"flex",flexDirection:"column",alignItems:"center",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",width:280,height:280,borderRadius:"50%",border:"1px solid rgba(255,140,230,0.12)",top:"50%",left:"50%",transform:"translate(-50%,-55%)"}}/>
        <div style={{position:"absolute",width:200,height:200,borderRadius:"50%",border:"1.5px solid rgba(255,140,230,0.18)",top:"50%",left:"50%",transform:"translate(-50%,-55%)"}}/>
        <div style={{position:"relative",marginBottom:16}}>
          <div style={{position:"absolute",top:-8,right:-6,width:10,height:10,borderRadius:"50%",background:"rgba(255,255,255,0.3)",animation:"fb1 3s ease-in-out infinite"}}/>
          <div style={{position:"absolute",bottom:2,left:-10,width:7,height:7,borderRadius:"50%",background:"rgba(255,200,240,0.35)",animation:"fb2 3.8s ease-in-out infinite"}}/>
          <div className="mzj-auth-logo" style={{width:100,height:100,borderRadius:30,background:"linear-gradient(145deg,rgba(255,255,255,0.22),rgba(255,255,255,0.06))",border:"2px solid rgba(255,255,255,0.28)",backdropFilter:"blur(12px)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 10px 36px rgba(0,0,0,0.26),inset 0 1px 0 rgba(255,255,255,0.2)"}}>
            <svg width={58} height={58} viewBox="0 0 64 64" fill="none">
              <rect x="10" y="10" width="44" height="9" rx="4.5" fill="white"/>
              <path d="M14 19 L18 53 L46 53 L50 19 Z" fill="rgba(255,255,255,0.93)"/>
              <rect x="36" y="2" width="5" height="22" rx="2.5" fill="#FF80CC"/>
              <line x1="15" y1="28" x2="49" y2="28" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <line x1="16" y1="36" x2="48" y2="36" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <line x1="17" y1="44" x2="47" y2="44" stroke="rgba(194,8,153,0.18)" strokeWidth="1.5"/>
              <circle cx="24" cy="45" r="3.5" fill="rgba(255,120,210,0.55)"/>
              <circle cx="32" cy="41" r="4.5" fill="rgba(255,120,210,0.45)"/>
              <circle cx="41" cy="46" r="3" fill="rgba(255,120,210,0.55)"/>
              <path d="M18 21 L20 50" stroke="rgba(255,255,255,0.3)" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="52" cy="10" r="5" fill="#FF80CC"/>
              <path d="M52 7 L52 13 M49 10 L55 10" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </div>
        </div>
        <div className="mzj-auth-title" style={{color:"white",fontSize:26,fontWeight:900,letterSpacing:-0.4}}>إنشاء حساب في مزاجيك</div>
        <div className="mzj-auth-sub" style={{color:"rgba(255,255,255,0.52)",fontSize:13.5,marginTop:6}}>أنشئ حسابك لتبدأ طلبك</div>
      </div>

      {/* ═══ انتقال منحنى ═══ */}
      <div style={{background:"linear-gradient(168deg,#1A0033,#C20899)",lineHeight:0,marginTop:-1}}>
        <svg viewBox="0 0 500 36" preserveAspectRatio="none" style={{display:"block",width:"100%",height:36}}>
          <path fill="white" d="M0,36 C125,0 375,0 500,36 Z"/>
        </svg>
      </div>

      {/* ═══ نموذج ═══ */}
      <div className="mzj-auth-form" style={{flex:1,overflowY:"auto",padding:"6px 24px 36px",display:"flex",flexDirection:"column"}}>
        {error&&<ErrMsg msg={error}/>}

        {/* الاسم */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:6,textAlign:"right"}}>الاسم الكامل</div>
          <div style={fld}>
            <div style={ico}><Ic n="user" size={20} color="#C20899"/></div>
            <input value={form.name} onChange={set("name")} type="text" placeholder="محمد أحمد" style={inp}/>
          </div>
        </div>

        {/* الهاتف */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:6,textAlign:"right"}}>رقم الهاتف</div>
          <div style={fld}>
            <div style={ico}><Ic n="phone" size={20} color="#C20899"/></div>
            <input value={form.phone} onChange={set("phone")} type="text" placeholder="+963 9XX XXX XXX" style={inp}/>
          </div>
        </div>

        {/* كلمة المرور */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:6,textAlign:"right"}}>كلمة المرور</div>
          <div style={fld}>
            <div style={{...ico,cursor:"pointer"}} onClick={()=>setShowPass2(v=>!v)}>
              <Ic n="eye" size={20} color={showPass2?"#C20899":"#BBBBCC"}/>
            </div>
            <input value={form.password} onChange={set("password")} type={showPass2?"text":"password"} placeholder="••••••••" style={inp}/>
            <div style={ico}><Ic n="lock" size={20} color="#C20899"/></div>
          </div>
        </div>

        {/* تأكيد كلمة المرور */}
        <div style={{marginBottom:14}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:6,textAlign:"right"}}>تأكيد كلمة المرور</div>
          <div style={fld}>
            <div style={{...ico,cursor:"pointer"}} onClick={()=>setShowConf(v=>!v)}>
              <Ic n="eye" size={20} color={showConf?"#C20899":"#BBBBCC"}/>
            </div>
            <input value={form.confirm} onChange={set("confirm")} type={showConf?"text":"password"} placeholder="••••••••" style={inp}/>
            <div style={ico}><Ic n="lock" size={20} color="#C20899"/></div>
          </div>
        </div>

        {/* المحافظة */}
        <div style={{marginBottom:22}}>
          <div style={{fontSize:13,fontWeight:700,color:"#2a2a3a",marginBottom:6,textAlign:"right"}}>المحافظة</div>
          <div style={fld}>
            <div style={ico}><Ic n="location" size={20} color="#C20899"/></div>
            <select value={form.address} onChange={set("address")}
              style={{...inp,padding:"14px 10px",appearance:"none",WebkitAppearance:"none",cursor:"pointer",color:form.address?"#1a1a2e":"#AAAAAA"}}>
              <option value="" disabled>اختر محافظتك</option>
              {GOVS.map(g=><option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>

        <button onClick={sendOtp} disabled={loading}
          style={{width:"100%",background:loading?"#CCC":"linear-gradient(135deg,#C20899,#8A0088)",color:"white",borderRadius:18,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",boxShadow:loading?"none":"0 8px 28px rgba(194,8,153,0.35)",marginBottom:20,opacity:loading?0.7:1}}>
          {loading?"جاري الإرسال...":"إرسال رمز التحقق ←"}
        </button>

        <div style={{textAlign:"center",fontSize:13.5,color:"#888"}}>
          لديك حساب بالفعل؟{" "}<span onClick={()=>go("login")} style={{color:"#C20899",fontWeight:700,cursor:"pointer"}}>تسجيل الدخول</span>
        </div>
      </div>
    </div>
  );
}

function GuestLoginScreen({go}) {
  return (
    <div style={{background:C.bg,minHeight:844,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:28}}>
      <div style={{fontSize:64,marginBottom:16}}>🔐</div>
      <div style={{fontWeight:800,fontSize:22,color:C.p,marginBottom:8,textAlign:"center"}}>سجّل دخولك</div>
      <div style={{fontSize:14,color:C.muted,textAlign:"center",lineHeight:1.8,marginBottom:28}}>أنت الآن في وضع الزائر<br/>سجّل دخولك لإضافة منتجات وإتمام الطلبات</div>
      <div style={{width:"100%",display:"flex",flexDirection:"column",gap:12}}>
        <button onClick={()=>go("login")} style={{width:"100%",background:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:16,padding:"15px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer"}}>تسجيل الدخول ←</button>
        <button onClick={()=>go("register")} style={{width:"100%",background:C.card,border:`1.5px solid ${C.border}`,color:C.p,borderRadius:16,padding:"14px",fontSize:15,fontWeight:600,cursor:"pointer"}}>إنشاء حساب جديد</button>
        <button onClick={()=>go("home")} style={{width:"100%",background:"transparent",border:"none",color:C.muted,fontSize:13,cursor:"pointer",padding:"8px"}}>متابعة التصفح كزائر</button>
      </div>
    </div>
  );
}

// خريطة صور الأقسام — Unsplash CDN فقط (يعمل في WebView بدون قيود)
const U="https://images.unsplash.com/photo-";
const UQ="?w=600&h=600&fit=crop&q=80";
const CAT_PHOTO={
  // غازيات — كولا/بيبسي مع ثلج
  "🥤": U+"1629199689-ec787ffe23c9"+UQ,
  // عصائر طازجة مع ثلج
  "🍹": U+"1551024601-bec78ebe4453"+UQ,
  "🧃": U+"1551024601-bec78ebe4453"+UQ,
  // بابل تي
  "🧋": U+"1571091718033-6553ea5e6b75"+UQ,
  // مياه — قناني مياه مع ثلج
  "💧": U+"1548122597-9ac43aef88d9"+UQ,
  "🌊": U+"1548122597-9ac43aef88d9"+UQ,
  "🧊": U+"1548122597-9ac43aef88d9"+UQ,
  // طاقة — علب مشروبات الطاقة
  "⚡": U+"1622543925917-763c34d1a86e"+UQ,
  "🔋": U+"1622543925917-763c34d1a86e"+UQ,
  // ساخن — قهوة وكابتشينو
  "☕": U+"1495474472287-4d71bcdd2085"+UQ,
  "🍵": U+"1495474472287-4d71bcdd2085"+UQ,
  // سناكس — بوشار ورقائق
  "🍿": U+"1521478413868-1bbd982fa4a5"+UQ,
  "🥜": U+"1566478989037-eec170784d0b"+UQ,
  "🫘": U+"1566478989037-eec170784d0b"+UQ,
  // تبغ — دخان وسجاير
  "🚬": U+"1603398938979-36e13e8ba388"+UQ,
  "🪵": U+"1603398938979-36e13e8ba388"+UQ,
  // صحية
  "🌿": U+"1512621776951-a57141f2eefd"+UQ,
  "🌱": U+"1512621776951-a57141f2eefd"+UQ,
  "🥗": U+"1512621776951-a57141f2eefd"+UQ,
  // حلويات
  "🍦": U+"1488900099347-fe5166d5a85a"+UQ,
  "🍧": U+"1488900099347-fe5166d5a85a"+UQ,
  "🍨": U+"1488900099347-fe5166d5a85a"+UQ,
  "🍰": U+"1488900099347-fe5166d5a85a"+UQ,
  "🎂": U+"1488900099347-fe5166d5a85a"+UQ,
  "🍫": U+"1481391319906-198e6efb22b2"+UQ,
  // ألبان
  "🥛": U+"1563636619-e9143da7f0cf"+UQ,
  // بقالة
  "🛒": U+"1488459716781-0571ca6bfe22"+UQ,
  // وجبات
  "🍔": U+"1504674900247-0877df9cc836"+UQ,
  "🌮": U+"1504674900247-0877df9cc836"+UQ,
};
const CAT_PHOTO_BY_NAME=(name="")=>{
  const n=name;
  if(n.includes("ساخن")||n.includes("قهو")||n.includes("كابتش")||n.includes("coffee")) return CAT_PHOTO["☕"];
  if(n.includes("شاي")||n.includes("tea"))                                               return CAT_PHOTO["🍵"];
  if(n.includes("غازي")||n.includes("soda")||n.includes("كولا")||n.includes("بيبسي"))   return CAT_PHOTO["🥤"];
  if(n.includes("عصير")||n.includes("juice"))                                            return CAT_PHOTO["🍹"];
  if(n.includes("طاقة")||n.includes("energy")||n.includes("ريد بول")||n.includes("مونستر")) return CAT_PHOTO["⚡"];
  if(n.includes("مياه")||n.includes("ماء")||n.includes("water"))                         return CAT_PHOTO["💧"];
  if(n.includes("سناك")||n.includes("snack")||n.includes("رقائق")||n.includes("بطاطا")) return CAT_PHOTO["🥜"];
  if(n.includes("بوشار")||n.includes("popcorn"))                                         return CAT_PHOTO["🍿"];
  if(n.includes("مكسر")||n.includes("nut"))                                              return CAT_PHOTO["🥜"];
  if(n.includes("تبغ")||n.includes("دخان")||n.includes("سيجار")||n.includes("تبغ"))     return CAT_PHOTO["🚬"];
  if(n.includes("صحي")||n.includes("healthy"))                                           return CAT_PHOTO["🌿"];
  if(n.includes("مثلج")||n.includes("آيس")||n.includes("ice cream"))                    return CAT_PHOTO["🍦"];
  if(n.includes("حلو")||n.includes("sweet")||n.includes("dessert"))                      return CAT_PHOTO["🍰"];
  if(n.includes("شوكولا")||n.includes("choco"))                                          return CAT_PHOTO["🍫"];
  if(n.includes("بابل")||n.includes("bubble")||n.includes("بوبا"))                      return CAT_PHOTO["🧋"];
  if(n.includes("حليب")||n.includes("ألبان")||n.includes("milk"))                        return CAT_PHOTO["🥛"];
  if(n.includes("بقال")||n.includes("grocer"))                                           return CAT_PHOTO["🛒"];
  if(n.includes("وجبة")||n.includes("meal")||n.includes("مشروب")||n.includes("drink"))  return CAT_PHOTO["🥤"];
  return null;
};
function CatImage({cat,th}){
  const [err,setErr]=useState(false);
  const photo=!err&&(cat.image_url||CAT_PHOTO[cat.emoji]||CAT_PHOTO_BY_NAME(cat.name||""));
  return (
    <div style={{position:"relative",flex:1,background:`linear-gradient(150deg,${th.a},${th.b})`,overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{position:"absolute",top:-30,right:-30,width:110,height:110,borderRadius:"50%",background:"rgba(255,255,255,0.13)"}}/>
      <div style={{position:"absolute",bottom:-26,left:-22,width:84,height:84,borderRadius:"50%",background:"rgba(255,255,255,0.08)"}}/>
      <div style={{position:"absolute",inset:0,background:"linear-gradient(135deg,rgba(255,255,255,0.22) 0%,transparent 42%)"}}/>
      {photo
        ? <img src={photo} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}} alt={cat.name} onError={()=>setErr(true)}/>
        : <div style={{fontSize:78,filter:"drop-shadow(0 12px 22px rgba(0,0,0,0.32))",position:"relative",zIndex:1}}>{cat.emoji||"🛍️"}</div>}
      {photo&&<div style={{position:"absolute",inset:0,background:`linear-gradient(to top,${th.b}CC,transparent 50%)`}}/>}
    </div>
  );
}

function HomeScreen({go,addToCart,setSP,user,isGuest,onGuestAction,unreadCount,onBellClick,darkMode,onToggleDark}) {
  const [cats,setCats]=useState([]);
  const [featured,setFeatured]=useState([]);
  const [products,setProducts]=useState([]);
  const [activeCat,setActiveCat]=useState(null);
  const [activeCatName,setActiveCatName]=useState("");
  const [activeCatEmoji,setActiveCatEmoji]=useState("");
  const [loading,setLoading]=useState(true);
  const [loadingProds,setLoadingProds]=useState(false);
  const [bi,setBi]=useState(0);
  const [dbBanners,setDbBanners]=useState([]);
  const [viewedBanners,setViewedBanners]=useState(new Set());

  useEffect(()=>{
    (async()=>{
      try{
        const [c,f,b]=await Promise.all([getCategories(),getFeaturedProducts(),getActiveBanners()]);
        setCats(c);setFeatured(f);setDbBanners(b||[]);
      }catch(e){console.error(e);}
      finally{setLoading(false);}
    })();
  },[]);

  // 🎨 خرائط نمط الخلفية (من DB → ألوان CSS)
  const GRADIENT_MAP = {
    fuchsia: ["#FA097F","#C20899"],
    indigo:  ["#01A7F4","#0784C4"],
    blue:    ["#01A7F4","#0784C4"],
    gold:    ["#E0A82E","#B8870A"],
    success: ["#16A34A","#0F8A3E"],
    dark:    ["#16151A","#3A1145"],
  };

  // 📋 أولوية البانرات: DB → offers → hardcoded (fallback)
  const banners = dbBanners.map(b=>({
    id: b.id,
    t: b.title,
    s: b.subtitle || "",
    badge: b.badge || "عرض اليوم",
    e: b.emoji || "🎁",
    img: b.image_url || null,
    g: GRADIENT_MAP[b.bg_gradient] || GRADIENT_MAP.fuchsia,
    linkType: b.link_type || "none",
    linkValue: b.link_value || null,
  }));

  // 📊 تسجيل المشاهدات (مرة وحدة لكل بانر)
  useEffect(()=>{
    if(banners.length===0)return;
    const current=banners[bi];
    if(current?.id && !viewedBanners.has(current.id)){
      recordBannerView(current.id).catch(()=>{});
      setViewedBanners(prev=>new Set([...prev,current.id]));
    }
  },[bi,banners.length]);

  // 🔗 معالج النقر على البانر
  const handleBannerClick = (b)=>{
    if(b?.id) recordBannerClick(b.id).catch(()=>{});
    if(!b?.linkType || b.linkType==="none") return;
    if(b.linkType==="product" && b.linkValue){
      // فتح صفحة المنتج
      go("product");
    } else if(b.linkType==="store" && b.linkValue){
      go("search");
    } else if(b.linkType==="category" && b.linkValue){
      setActiveCat(b.linkValue);
    } else if(b.linkType==="offer"){
      go("offers");
    } else if(b.linkType==="external" && b.linkValue){
      window.open(b.linkValue,"_blank");
    }
  };

  useEffect(()=>{
    if(banners.length<2)return;
    const t=setInterval(()=>setBi(i=>(i+1)%banners.length),4200);
    return ()=>clearInterval(t);
  },[banners.length]);

  const openCat=useCallback(async(c)=>{
    setActiveCat(c.id);setActiveCatName(c.name);setActiveCatEmoji(c.emoji||"🛍️");
    setLoadingProds(true);
    try{setProducts(await getProducts({categoryId:c.id}));}catch(e){console.error(e);}
    finally{setLoadingProds(false);}
  },[]);

  const handleOpen=useCallback((prod)=>{setSP(prod);go("product");},[setSP,go]);

  const name=user?.user_metadata?.name||"بك";

  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:96,transform:"translateZ(0)",willChange:"transform",WebkitOverflowScrolling:"touch"}}>
      {/* ═══ هيدر زجاجي ═══ */}
      <div style={{background:"rgba(255,255,255,0.82)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",borderBottom:`1px solid ${C.border}`,padding:"16px 18px 14px",position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:11}}>
            {activeCat&&(<button onClick={()=>setActiveCat(null)} className="mzj-press" style={{width:36,height:36,borderRadius:12,background:C.surface,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer"}}><Ic n="back" size={18} color={C.ink}/></button>)}
            <div>
              {activeCat
                ?<><div style={{color:C.sub,fontSize:11,fontWeight:600,letterSpacing:0.3}}>القسم</div><div style={{color:C.ink,fontSize:18,fontWeight:800}}>{activeCatEmoji} {activeCatName}</div></>
                :<><div style={{color:C.sub,fontSize:12,fontWeight:500}}>أهلاً، مرحباً 👋</div><div style={{color:C.ink,fontSize:19,fontWeight:800,letterSpacing:-0.3}}>{name}</div></>}
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>go("cart")} className="mzj-press" style={{width:42,height:42,borderRadius:13,background:C.surface,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer"}}><Ic n="cart" size={19} color={C.ink}/></button>
            <button onClick={onBellClick} className="mzj-press" style={{position:"relative",width:42,height:42,borderRadius:13,background:C.surface,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer"}}>
              <Ic n="bell" size={19} color={C.ink}/>
              {unreadCount > 0 && (
                <span style={{position:"absolute",top:-3,right:-3,minWidth:18,height:18,padding:"0 5px",borderRadius:9,background:C.fuchsia,color:"white",fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 0 0 2px ${C.card}, 0 2px 6px ${C.fuchsia}60`,animation:"bellPulse 2s ease-in-out infinite"}}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <button onClick={onToggleDark} className="mzj-press" title={darkMode?"وضع نهاري":"وضع ليلي"} style={{width:42,height:42,borderRadius:13,background:darkMode?"#1C1A28":C.surface,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",transition:"background 0.2s"}}>
              <Ic n={darkMode?"sun":"moon"} size={19} color={darkMode?"#E0A82E":C.ink}/>
            </button>
          </div>
        </div>
        <div onClick={()=>go("search")} className="mzj-press" style={{background:C.surface,borderRadius:14,padding:"12px 15px",display:"flex",alignItems:"center",gap:10,cursor:"pointer",marginTop:14}}>
          <Ic n="search" size={18} color={C.muted}/>
          <span style={{color:C.muted,fontSize:13.5,fontWeight:500}}>ابحث عن مشروب، سناك، أو متجر...</span>
        </div>
      </div>

      {loading?<HomeSkeleton/>:(
        <div className="mzj-home-pad" style={{padding:"18px 18px",animation:"floatUp .5s ease"}}>
          {!activeCat&&(
            <>
              {/* ═══ بنر ديناميكي — يظهر فقط إذا أضاف المتجر عروضاً ═══ */}
              {banners.length>0&&<div className="mzj-banner" style={{position:"relative",borderRadius:24,overflow:"hidden",marginBottom:26,height:150,boxShadow:`0 14px 36px ${banners[bi].g[0]}33`,cursor:banners[bi]?.linkType && banners[bi].linkType!=="none"?"pointer":"default"}} onClick={()=>handleBannerClick(banners[bi])}>
                {banners.map((b,i)=>(
                  <div key={b.id||i} style={{position:"absolute",inset:0,opacity:i===bi?1:0,transform:i===bi?"scale(1)":"scale(1.06)",transition:"opacity .7s ease, transform .9s ease",background:b.img?"#111":`linear-gradient(130deg,${b.g[0]},${b.g[1]})`}}>
                    {/* صورة كاملة */}
                    {b.img && <img src={b.img} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>}
                    {/* ديكور — فقط بدون صورة */}
                    {!b.img&&<><div style={{position:"absolute",top:-50,right:-30,width:170,height:170,borderRadius:"50%",background:"rgba(255,255,255,0.09)"}}/>
                    <div style={{position:"absolute",bottom:-60,right:90,width:130,height:130,borderRadius:"50%",background:"rgba(255,255,255,0.06)"}}/></>}
                    {/* overlay للنص فوق الصورة */}
                    {b.img&&<div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,rgba(0,0,0,0.62) 45%,rgba(0,0,0,0.10) 100%)"}}/>}
                    <div style={{position:"absolute",inset:0,padding:"24px 22px",display:"flex",justifyContent:"space-between",alignItems:"center",zIndex:1}}>
                      <div style={{flex:1,minWidth:0,paddingLeft:b.img?0:12}}>
                        <div style={{display:"inline-block",background:"rgba(255,255,255,0.18)",backdropFilter:"blur(4px)",color:"white",fontSize:10,fontWeight:700,borderRadius:20,padding:"4px 11px",marginBottom:10,letterSpacing:0.4}}>{b.badge||"عرض اليوم"}</div>
                        <div className="mzj-banner-title" style={{color:"white",fontSize:21,fontWeight:900,lineHeight:1.35,marginBottom:7,letterSpacing:-0.4,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{b.t}</div>
                        {b.s && <div style={{color:"rgba(255,255,255,0.82)",fontSize:12.5,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.s}</div>}
                      </div>
                      {!b.img&&<div style={{flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                        <div style={{fontSize:62,filter:"drop-shadow(0 8px 16px rgba(0,0,0,0.25))"}}>{b.e}</div>
                      </div>}
                    </div>
                  </div>
                ))}
                {banners.length>1&&(
                  <div style={{position:"absolute",bottom:14,right:22,display:"flex",gap:6,zIndex:2}}>
                    {banners.map((b,i)=>(<div key={b.id||i} onClick={(e)=>{e.stopPropagation();setBi(i);}} style={{width:i===bi?22:7,height:7,borderRadius:4,background:i===bi?"white":"rgba(255,255,255,0.4)",transition:"all .45s cubic-bezier(.34,1.56,.64,1)",cursor:"pointer"}}/>))}
                  </div>
                )}
              </div>}

              {/* ═══ مميز اليوم ═══ */}
              {featured.length>0&&(
                <div style={{marginBottom:28}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:15}}>
                    <div style={{display:"flex",alignItems:"center",gap:9}}>
                      <span className="mzj-section-title" style={{fontWeight:800,fontSize:17,color:C.ink,letterSpacing:-0.3}}>مميز اليوم</span>
                      <span style={{fontSize:15}}>✨</span>
                    </div>
                    <span style={{fontSize:12,color:C.fuchsia,fontWeight:700}}>عروض حصرية</span>
                  </div>
                  <div style={{display:"flex",gap:12,overflowX:"auto",scrollbarWidth:"none",margin:"0 -18px",padding:"4px 18px 10px",scrollSnapType:"x mandatory",scrollPaddingRight:18}}>
                    {featured.map(p=>(
                      <div key={p.id} onClick={()=>{setSP(p);go("product");}} className="mzj-press" style={{background:C.card,borderRadius:20,padding:13,flex:"0 0 calc(50% - 6px)",minWidth:140,maxWidth:200,cursor:"pointer",boxShadow:"0 6px 20px rgba(20,18,30,0.06)",border:`1px solid ${C.border}`,position:"relative",scrollSnapAlign:"start"}}>
                        <div style={{position:"absolute",top:11,right:11,background:`linear-gradient(135deg,#FA097F,#C20899)`,color:"white",fontSize:9,fontWeight:800,borderRadius:7,padding:"3px 8px",zIndex:2,boxShadow:`0 3px 8px ${C.fuchsia}40`}}>★ مميز</div>
                        <div style={{background:C.surface,borderRadius:14,height:104,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:11,overflow:"hidden"}}>
                          {p.image_url?<img src={p.image_url} style={{width:"100%",height:"100%",objectFit:"cover"}} alt={p.name}/>:<div style={{fontSize:50}}>{p.emoji}</div>}
                        </div>
                        <div style={{color:C.ink,fontSize:13.5,fontWeight:700,marginBottom:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name}</div>
                        <div style={{color:C.muted,fontSize:11,marginBottom:10}}>{p.size||" "}</div>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <div style={{color:C.ink,fontSize:15,fontWeight:800}}>{fp(p.price)}</div>
                          <div className="mzj-press" style={{width:30,height:30,borderRadius:10,background:`linear-gradient(120deg,#FA097F 0%,#9715AB 50%,#01A7F4 100%)`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:17,fontWeight:700,boxShadow:`0 4px 12px ${C.fuchsia}40`}}>+</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ═══ الأقسام — كروت كبيرة بريميوم ═══ */}
              <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:16}}>
                <span className="mzj-section-title" style={{fontWeight:800,fontSize:17,color:C.ink,letterSpacing:-0.3}}>تصفّح الأقسام</span>
              </div>
              <div className="mzj-cat-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                {cats.map((cat,i)=>{
                  // ألوان مزاجيك الثابتة: فوشي / أزرق / بنفسجي بالتناوب
                  const themes=[
                    {a:"#FA097F",b:"#C20899",glow:"#FA097F"},
                    {a:"#01A7F4",b:"#0784C4",glow:"#01A7F4"},
                    {a:"#9715AB",b:"#6D0F7E",glow:"#9715AB"},
                  ];
                  const th=themes[i%themes.length];
                  return (
                    <button key={cat.id} onClick={()=>openCat(cat)} className="mzj-press" style={{
                      position:"relative",border:"none",cursor:"pointer",
                      borderRadius:24,overflow:"hidden",aspectRatio:"1/1.06",padding:0,
                      background:"#FFFFFF",
                      boxShadow:`0 14px 32px ${th.glow}26, 0 4px 10px ${th.glow}14`,
                      display:"flex",flexDirection:"column",
                      animation:`scaleIn .45s cubic-bezier(.34,1.4,.64,1) ${i*0.06}s both`,
                    }}>
                      {/* إطار متدرّج رفيع */}
                      <div style={{position:"absolute",inset:0,borderRadius:24,padding:1.5,background:`linear-gradient(145deg,${th.a},${th.b})`,WebkitMask:"linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)",WebkitMaskComposite:"xor",maskComposite:"exclude",pointerEvents:"none",zIndex:3}}/>

                      {/* منطقة الصورة */}
                      <CatImage cat={cat} th={th}/>

                      {/* شريط النص السفلي - أبيض نظيف احترافي */}
                      <div style={{position:"relative",background:"#FFFFFF",padding:"13px 15px 15px",textAlign:"right"}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <div style={{flex:1}}>
                            <div style={{color:C.ink,fontWeight:800,fontSize:15.5,letterSpacing:-0.3}}>{cat.name}</div>
                            <div style={{color:C.muted,fontSize:11,fontWeight:600,marginTop:3}}>تصفّح المنتجات</div>
                          </div>
                          <div style={{width:30,height:30,borderRadius:10,background:`linear-gradient(135deg,${th.a},${th.b})`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 4px 10px ${th.glow}40`,flexShrink:0}}>
                            <Ic n="back" size={15} color="white"/>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {cats.length===0&&(
                <div style={{textAlign:"center",padding:"60px 20px"}}>
                  <div style={{fontSize:56,marginBottom:12,opacity:0.5}}>🗂️</div>
                  <div style={{color:C.ink,fontWeight:700,fontSize:15,marginBottom:4}}>لا توجد أقسام بعد</div>
                  <div style={{color:C.muted,fontSize:13}}>سيتم إضافة الأقسام قريباً</div>
                </div>
              )}
            </>
          )}
          {activeCat&&(
            loadingProds
              ? <div className="mzj-product-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>{[1,2,3,4].map(i=><Skel key={i} h={210} r={18}/>)}</div>
              : (<>
                  <div className="mzj-product-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>{products.map(p=>(<ProductCard key={p.id} p={p} onAdd={addToCart} onOpen={handleOpen} isGuest={isGuest} onGuestAction={onGuestAction}/>))}</div>
                  {products.length===0&&(
                    <div style={{textAlign:"center",padding:"60px 20px"}}>
                      <div style={{fontSize:56,marginBottom:12}}>{activeCatEmoji}</div>
                      <div style={{color:C.ink,fontWeight:700,fontSize:15,marginBottom:4}}>لا توجد منتجات</div>
                      <div style={{color:C.muted,fontSize:13}}>قسم {activeCatName} فارغ حالياً</div>
                    </div>)}
                </>)
          )}
        </div>
      )}
    </div>
  );
}

function SearchScreen({go,addToCart,setSP,isGuest,onGuestAction}) {
  const [q,setQ]=useState("");
  const [results,setResults]=useState([]);
  const [loading,setLoading]=useState(false);
  const handleOpen=useCallback((prod)=>{setSP(prod);go("product");},[setSP,go]);
  useEffect(()=>{
    if(!q.trim()){setResults([]);return;}
    const timer=setTimeout(async()=>{setLoading(true);try{const d=await getProducts({search:q});setResults(d);}catch{}finally{setLoading(false);}},400);
    return()=>clearTimeout(timer);
  },[q]);
  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90}}>
      <div style={{background:C.card,padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",gap:12,alignItems:"center"}}>
        <button onClick={()=>go("home")} style={{padding:8,borderRadius:12,background:C.bg}}><Ic n="back" size={18} color={C.p}/></button>
        <input value={q} onChange={e=>setQ(e.target.value)} autoFocus placeholder="ابحث عن منتج..." style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"11px 14px",fontSize:14,color:C.p,outline:"none"}}/>
      </div>
      <div style={{padding:"16px 20px"}}>
        {loading&&<Spinner/>}
        {!loading&&q&&results.length===0&&<div style={{textAlign:"center",color:C.muted,padding:40}}>لا توجد نتائج لـ "{q}"</div>}
        {!loading&&results.length>0&&(<div className="mzj-product-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>{results.map(p=><ProductCard key={p.id} p={p} onAdd={addToCart} onOpen={handleOpen} isGuest={isGuest} onGuestAction={onGuestAction}/>)}</div>)}
        {!q&&<div style={{textAlign:"center",color:C.muted,padding:40}}>ابدأ بالكتابة للبحث...</div>}
      </div>
    </div>
  );
}

function ProductScreen({product,go,addToCart}) {
  const [full,setFull]=useState(null);
  const [qty,setQty]=useState(1);
  const [justAdded,setJustAdded]=useState(false);
  useEffect(()=>{if(!product)return;getProduct(product.id).then(setFull).catch(()=>setFull(product));},[product?.id]);
  const p=full||product;
  if(!p)return null;
  const stars=Math.round(p.rating||0);
  return (
    <div style={{background:C.bg,minHeight:"100vh",paddingBottom:110}}>

      {/* ══ منطقة الصورة ══ */}
      <div style={{position:"relative",height:300,overflow:"hidden",background:`linear-gradient(140deg,${C.fuchsia}22 0%,${C.indigo}18 100%)`}}>
        {/* دوائر ديكور */}
        <div style={{position:"absolute",top:-70,right:-50,width:240,height:240,borderRadius:"50%",background:`${C.fuchsia}14`}}/>
        <div style={{position:"absolute",bottom:-50,left:-40,width:190,height:190,borderRadius:"50%",background:`${C.indigo}12`}}/>

        {p.image_url
          ? <img src={p.image_url} alt={p.name} style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>
          : <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
              <div style={{width:160,height:160,borderRadius:44,background:"white",boxShadow:`0 24px 60px ${C.fuchsia}28`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:88,border:`4px solid ${C.fuchsia}18`}}>
                {p.emoji}
              </div>
            </div>
        }

        {/* زر رجوع */}
        <button onClick={()=>go("home")} style={{position:"absolute",top:18,right:18,width:42,height:42,borderRadius:13,background:"rgba(255,255,255,0.92)",backdropFilter:"blur(10px)",display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",boxShadow:"0 4px 14px rgba(0,0,0,0.12)"}}>
          <Ic n="back" size={18} color={C.p}/>
        </button>
        {p.badge&&<div style={{position:"absolute",top:18,left:18,background:p.badge_color||C.s,color:"white",fontSize:12,fontWeight:700,borderRadius:12,padding:"5px 13px",boxShadow:`0 4px 12px ${C.s}40`}}>{p.badge}</div>}

        {/* موجة فاصلة */}
        <div style={{position:"absolute",bottom:-1,left:0,right:0}}>
          <svg viewBox="0 0 390 28" preserveAspectRatio="none" style={{width:"100%",height:28,display:"block"}}>
            <path d="M0,18 Q98,0 195,18 Q292,36 390,18 L390,28 L0,28 Z" fill={C.bg}/>
          </svg>
        </div>
      </div>

      <div style={{padding:"8px 20px 0"}}>

        {/* ══ اسم + حجم ══ */}
        <div style={{marginBottom:14}}>
          <div style={{fontWeight:900,fontSize:24,color:C.p,letterSpacing:-0.5,lineHeight:1.3}}>{p.name}</div>
          {p.size&&<span style={{display:"inline-block",marginTop:7,background:`${C.fuchsia}13`,color:C.fuchsia,fontSize:12,fontWeight:700,borderRadius:20,padding:"4px 13px"}}>📦 {p.size}</span>}
        </div>

        {/* ══ التقييم ══ */}
        <div style={{display:"flex",alignItems:"center",gap:10,background:C.card,borderRadius:16,padding:"13px 16px",marginBottom:14,boxShadow:"0 2px 10px rgba(26,15,60,0.06)"}}>
          <div style={{display:"flex",gap:2}}>
            {[1,2,3,4,5].map(i=><span key={i} style={{fontSize:17,color:i<=stars?"#F59E0B":"#E5E7EB"}}>★</span>)}
          </div>
          <span style={{fontWeight:800,fontSize:15,color:C.p}}>{p.rating||0}</span>
          <span style={{fontSize:12,color:C.muted}}>({p.review_count||0} تقييم)</span>
        </div>

        {/* ══ الوصف ══ */}
        {p.description
          ? <div style={{background:C.card,borderRadius:18,padding:"16px 18px",marginBottom:14,borderRight:`4px solid ${C.fuchsia}`,boxShadow:"0 2px 10px rgba(26,15,60,0.06)"}}>
              <div style={{fontSize:12,fontWeight:700,color:C.fuchsia,marginBottom:7,letterSpacing:0.3}}>📝 تفاصيل المنتج</div>
              <div style={{fontSize:14,color:C.p,lineHeight:1.85}}>{p.description}</div>
            </div>
          : <div style={{background:`linear-gradient(135deg,${C.fuchsia}0a,${C.indigo}08)`,borderRadius:18,padding:"20px 18px",marginBottom:14,border:`1px dashed ${C.fuchsia}28`,textAlign:"center"}}>
              <div style={{fontSize:32,marginBottom:6}}>✨</div>
              <div style={{fontSize:14,fontWeight:700,color:C.p,marginBottom:3}}>منتج مميز من مزاجيك</div>
              <div style={{fontSize:12,color:C.muted}}>جودة عالية — توصيل سريع</div>
            </div>
        }

        {/* ══ بطاقة السعر ══ */}
        <div style={{background:`linear-gradient(135deg,${C.fuchsia}12,${C.indigo}09)`,borderRadius:20,padding:"16px 20px",border:`1.5px solid ${C.fuchsia}20`,marginBottom:14,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{fontSize:11,color:C.muted,marginBottom:3}}>سعر الوحدة</div>
            <div style={{fontSize:26,fontWeight:900,color:C.s,letterSpacing:-0.5}}>{fp(p.price)}</div>
          </div>
          <div style={{width:50,height:50,borderRadius:16,background:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24}}>💰</div>
        </div>

        {/* ══ آراء العملاء ══ */}
        {full?.reviews?.length>0&&(
          <div style={{marginTop:4}}>
            <div style={{fontWeight:800,fontSize:15,color:C.p,marginBottom:12}}>💬 آراء العملاء</div>
            {full.reviews.slice(0,3).map((r,i)=>(
              <div key={i} style={{background:C.card,borderRadius:16,padding:"13px 16px",marginBottom:9,boxShadow:"0 2px 8px rgba(26,15,60,0.05)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                  <span style={{fontWeight:700,fontSize:13,color:C.p}}>{r.profiles?.name||"مستخدم"}</span>
                  <span style={{color:"#F59E0B",fontSize:13}}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span>
                </div>
                {r.comment&&<div style={{fontSize:13,color:C.muted,lineHeight:1.7}}>{r.comment}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ══ شريط الإضافة ══ */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"rgba(255,255,255,0.97)",backdropFilter:"blur(14px)",borderTop:`1px solid ${C.border}`,padding:"13px 20px 30px",display:"flex",gap:12,alignItems:"center"}}>
        <div style={{display:"flex",alignItems:"center",gap:4,background:C.bg,borderRadius:14,padding:"5px"}}>
          <button onClick={()=>setQty(q=>Math.max(1,q-1))} style={{width:36,height:36,borderRadius:11,background:C.card,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",boxShadow:"0 1px 4px rgba(0,0,0,0.07)"}}>
            <Ic n="minus" size={14} color={C.p}/>
          </button>
          <span style={{fontWeight:800,fontSize:17,color:C.p,minWidth:26,textAlign:"center"}}>{qty}</span>
          <button onClick={()=>setQty(q=>q+1)} style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`,display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",boxShadow:`0 4px 12px ${C.fuchsia}40`}}>
            <Ic n="plus" size={14} color="white"/>
          </button>
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:11,color:C.muted}}>الإجمالي</div>
          <div style={{fontWeight:900,fontSize:18,color:C.s}}>{fp(p.price*qty)}</div>
        </div>
        <button onClick={()=>{for(let i=0;i<qty;i++)addToCart(p);setJustAdded(true);setTimeout(()=>setJustAdded(false),1600);}} style={{background:justAdded?`linear-gradient(135deg,${C.success},#059669)`:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`,color:"white",borderRadius:16,padding:"14px 22px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:7,boxShadow:`0 6px 18px ${justAdded?C.success:C.fuchsia}45`,transition:"all .3s"}}>
          {justAdded?<><Ic n="check" size={16} color="white"/> تمت الإضافة</>:<>أضف للسلة ←</>}
        </button>
      </div>
    </div>
  );
}

function CartScreen({cart,go,removeFromCart,cartTotal,setCart}) {
  const DEL_FEE = 2000;
  const adjust = (id,d) => setCart(prev=>prev.map(p=>p.id===id?{...p,qty:Math.max(1,p.qty+d)}:p));
  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title={`سلة التسوق (${cart.length})`} back="home" go={go}/>
      {cart.length===0?(
        <div style={{textAlign:"center",padding:60}}>
          <div style={{fontSize:60}}>🛒</div>
          <div style={{color:C.muted,fontSize:16,marginTop:12}}>سلتك فارغة</div>
          <button onClick={()=>go("home")} style={{background:C.s,color:"white",borderRadius:14,padding:"12px 24px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",marginTop:16}}>تصفح المنتجات</button>
        </div>
      ):(
        <div style={{padding:"16px 20px"}}>
          {cart.map(p=>(
            <div key={p.id} style={{background:C.card,borderRadius:18,padding:"14px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:12,boxShadow:"0 2px 8px rgba(26,15,60,0.05)"}}>
              <div style={{fontSize:36}}>{p.emoji}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14,color:C.p}}>{p.name}</div>
                <div style={{fontSize:12,color:C.muted}}>{p.size}</div>
                <div style={{fontWeight:800,fontSize:14,color:C.s,marginTop:4}}>{fp(p.price)}</div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <button onClick={()=>adjust(p.id,-1)} style={{width:28,height:28,borderRadius:8,background:C.bg,display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="minus" size={12} color={C.p}/></button>
                <span style={{fontWeight:700,fontSize:14,color:C.p,minWidth:16,textAlign:"center"}}>{p.qty}</span>
                <button onClick={()=>adjust(p.id,1)} style={{width:28,height:28,borderRadius:8,background:C.s,display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="plus" size={12} color="white"/></button>
                <button onClick={()=>removeFromCart(p.id)} style={{width:28,height:28,borderRadius:8,background:"#FEE2E2",display:"flex",alignItems:"center",justifyContent:"center",marginRight:4}}><Ic n="x" size={12} color="#EF4444"/></button>
              </div>
            </div>
          ))}
          <div style={{background:C.card,borderRadius:18,padding:16,marginTop:8}}>
            {[["المجموع الفرعي",fp(cartTotal)],["رسوم التوصيل",fp(DEL_FEE)]].map(([k,v])=>(
              <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:8,fontSize:14,color:C.muted}}><span>{k}</span><span style={{fontWeight:600,color:C.p}}>{v}</span></div>
            ))}
            <div style={{display:"flex",justifyContent:"space-between",paddingTop:10,borderTop:`1px solid ${C.border}`,fontWeight:800,fontSize:16,color:C.p}}><span>الإجمالي</span><span style={{color:C.s}}>{fp(cartTotal+DEL_FEE)}</span></div>
          </div>
          <button onClick={()=>go("checkout")} style={{width:"100%",background:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:16,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",marginTop:14}}>إتمام الطلب ←</button>
        </div>
      )}
    </div>
  );
}

// ── CHECKOUT — ⚡️ معدّلة لدعم flow السائق المشغول ─────────────
function CheckoutScreen({go,cart,cartTotal,user,setLastOrderId,onOrderPlaced,onBusyOrderCreated,onQueueOrderCreated,clearCart}) {
  const DEL_FEE = 2000;
  const [address,setAddress]=useState(user?.user_metadata?.address||"");
  const [coords,setCoords]=useState({lat:null,lng:null});

  const [savedAddr, setSavedAddr] = useState(null);
  const [locating,setLocating]=useState(false);
  const [locDisabled,setLocDisabled]=useState(false);
  const [showMapPicker,setShowMapPicker]=useState(false);
  const [method,setMethod]=useState("cash");
  const [promo,setPromo]=useState("");
  const [promoData,setPromoData]=useState(null);
  const [promoErr,setPromoErr]=useState("");
  const [error,setError]=useState("");
  const [unavailableItems,setUnavailableItems]=useState([]);
  const [altProducts,setAltProducts]=useState({});

  const [searching,setSearching]=useState(false);
  const [nearestDriver,setNearestDriver]=useState(null);
  const [confirmingOrder,setConfirmingOrder]=useState(false);
  const [orderSent,setOrderSent]=useState(false);

  const discount = promoData ? calcDiscount(promoData,cartTotal,DEL_FEE) : 0;
  const total = cartTotal+DEL_FEE-discount;

  useEffect(() => {
    try {
      const s = localStorage.getItem("mzj_saved_address");
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed?.address && parsed?.lat && parsed?.lng) setSavedAddr(parsed);
      }
    } catch {}
  }, []);

  const saveAddress = () => {
    if (!address || !coords.lat || !coords.lng) return;
    const data = { address, lat: coords.lat, lng: coords.lng };
    localStorage.setItem("mzj_saved_address", JSON.stringify(data));
    setSavedAddr(data);
  };

  const openLocationSettings = () => {
    try {
      window.open('intent:#Intent;action=android.settings.LOCATION_SOURCE_SETTINGS;end', '_blank');
    } catch {}
  };

  const detectLocation = async () => {
    setLocating(true);
    setError("");
    setLocDisabled(false);

    // الخطوة 1: طلب الإذن
    try {
      let perm = await Geolocation.checkPermissions();
      if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
        perm = await Geolocation.requestPermissions({ permissions: ["location", "coarseLocation"] });
      }
      if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
        setError("يرجى السماح بالوصول للموقع من إعدادات التطبيق");
        setLocating(false);
        return;
      }
    } catch { /* نكمل ونحاول */ }

    // الخطوة 2: الحصول على الموقع — نجرب الشبكة أولاً ثم GPS
    try {
      let pos;
      try {
        pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 });
      } catch {
        pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 25000 });
      }
      const { latitude: lat, longitude: lng } = pos.coords;
      setCoords({ lat, lng });
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=ar`);
        const data = await res.json();
        setAddress(data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      } catch {
        setAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    } catch (e) {
      const code = e?.code;
      const msg = String(e?.message || "").toLowerCase();
      if (code === 2 || msg.includes("disab") || msg.includes("unavail") || msg.includes("not available")) {
        setLocDisabled(true);
        setError("خدمة الموقع مغلقة في جهازك");
      } else {
        setError("تعذّر تحديد موقعك — أدخله يدوياً");
      }
    } finally {
      setLocating(false);
    }
  };

  const applyPromo = async () => {
    setPromoErr("");
    const result = await validatePromo(promo,cartTotal);
    if(!result){setPromoErr("الكود غير صالح أو منتهي");return;}
    setPromoData(result);
  };

  const checkAvailability = async () => {
    const {data:openStores} = await supabase.from("stores").select("id,name,location,lat,lng").eq("is_open",true).eq("is_active",true);
    if(!openStores?.length) return null;
    const unavailable = []; const alternatives = {};
    for(const item of cart){
      const {data:available} = await supabase.from("products").select("id,name,store_id,stock,stores(id,name,location,is_open,is_active)").eq("id",item.id).gt("stock",item.qty).eq("stores.is_open",true);
      if(!available?.length){
        const {data:alts} = await supabase.from("products").select("id,name,emoji,price,size,store_id,stores(name,location,is_open)").eq("category_id",item.category_id||1).eq("is_active",true).gt("stock",0).neq("id",item.id).limit(3);
        unavailable.push(item);
        if(alts?.length) alternatives[item.id] = alts.filter(a=>a.stores?.is_open);
      }
    }
    return {unavailable, alternatives, store: openStores[0]};
  };

  // ⚡️ معدّل: يستلم السائق الفاضي والمشغول و queue
  const placeOrder = async () => {
    if(!address.trim()){setError("يرجى إدخال عنوان التوصيل");return;}
    if(!user){setError("يرجى تسجيل الدخول أولاً");return;}
    if(!cart.length){setError("السلة فارغة");return;}
    if(!coords.lat||!coords.lng){setError("يرجى تحديد موقعك أولاً 📍");return;}

    setError("");
    setSearching(true);

    const minWait = new Promise(r=>setTimeout(r,1800));

    try {
      const [check, best] = await Promise.all([
        checkAvailability(),
        findBestDriverForOrder(coords.lat, coords.lng),
      ]);
      await minWait;

      if(!check){ setSearching(false); setError("لا توجد متاجر مفتوحة حالياً"); return; }
      if(check.unavailable.length > 0){ setSearching(false); setUnavailableItems(check.unavailable); setAltProducts(check.alternatives); return; }

      // 🆕 الحالة 1: ما في أي سائق → رفض فوري (لا طلب معلّق)
      if(!best?.id){
        setSearching(false);
        setError("🚫 لا يوجد سائقون متاحون حالياً. الرجاء المحاولة بعد قليل.");
        return;
      }

      // 🆕 الحالة 2: سائق مشغول → ننشئ الطلب مباشرة + ندخل وضع "ننتظر السائق"
      if(best.is_busy){
        setSearching(false);
        try {
          const order = await createOrder({
            userId: user.id, storeId: check.store.id,
            items: cart.map(p=>({id:p.id,name:p.name,price:p.price,emoji:p.emoji,quantity:p.qty})),
            deliveryAddress: address, deliveryLat: coords.lat, deliveryLng: coords.lng,
            paymentMethod: method, promoCode: promoData?.code, discount,
          });
          setLastOrderId(order.id);
          clearCart();
          onBusyOrderCreated(order.id);
        } catch(e) { setError(e.message); }
        return;
      }

      // الحالة 3: سائق فاضي → نعرض DriverFoundModal (الـ flow الأصلي)
      const {data:driverData}=await supabase.from("drivers").select("*,profiles(name,phone)").eq("id",best.id).maybeSingle();
      setSearching(false);
      setNearestDriver({...driverData,distance_km:best.distance_km,storeId:check.store.id});
    } catch(e){
      setSearching(false);
      setError(e.message);
    }
  };

  const confirmOrder = async () => {
    if(!nearestDriver) return;
    setConfirmingOrder(true);
    try{
      const order = await createOrder({
        userId: user.id, storeId: nearestDriver.storeId,
        items: cart.map(p=>({id:p.id,name:p.name,price:p.price,emoji:p.emoji,quantity:p.qty})),
        deliveryAddress: address, deliveryLat: coords.lat, deliveryLng: coords.lng,
        paymentMethod: method, promoCode: promoData?.code, discount,
      });
      setLastOrderId(order.id);
      clearCart();
      setNearestDriver(null);
      setConfirmingOrder(false);
      setOrderSent(true);
      setTimeout(()=>{ setOrderSent(false); onOrderPlaced(order.id); },2400);
    }catch(e){
      setError(e.message);
      setConfirmingOrder(false);
    }
  };

  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90,position:"relative"}}>
      <TopBar title="إتمام الطلب" back="cart" go={go}/>

      {searching && <SearchingDriverOverlay/>}
      {nearestDriver && (<DriverFoundModal driver={nearestDriver} distance={nearestDriver.distance_km} total={total} itemsCount={cart.length} onConfirm={confirmOrder} onCancel={()=>setNearestDriver(null)} confirming={confirmingOrder}/>)}
      {orderSent && <OrderSentOverlay onDone={()=>{}}/>}

      {unavailableItems.length>0&&(
        <div style={{position:"absolute",inset:0,background:"rgba(26,15,60,0.7)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:999,padding:"0 0 20px"}}>
          <div style={{background:C.card,borderRadius:"28px 28px 20px 20px",padding:24,width:"100%",maxWidth:400,maxHeight:"80%",overflowY:"auto",boxShadow:"0 -20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{textAlign:"center",marginBottom:16}}>
              <div style={{fontSize:40,marginBottom:8}}>😔</div>
              <div style={{fontWeight:800,fontSize:17,color:C.p}}>بعض المنتجات غير متوفرة</div>
              <div style={{fontSize:12,color:C.muted,marginTop:4}}>المتاجر مغلقة حالياً أو نفد المخزون</div>
            </div>
            {unavailableItems.map((item,i)=>(
              <div key={i} style={{marginBottom:14}}>
                <div style={{background:"#FEF2F2",borderRadius:14,padding:"12px 14px",border:`1px solid #FCA5A5`}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                    <span style={{fontSize:24}}>{item.emoji||"🥤"}</span>
                    <div>
                      <div style={{fontWeight:700,fontSize:14,color:C.p}}>{item.name}</div>
                      <div style={{fontSize:11,color:"#EF4444",fontWeight:600}}>⚠️ غير متوفر في الوقت الحالي</div>
                    </div>
                  </div>
                  {altProducts[item.id]?.length>0?(
                    <div>
                      <div style={{fontSize:12,fontWeight:700,color:C.p,marginBottom:8}}>💡 بدائل متاحة:</div>
                      {altProducts[item.id].map((alt,j)=>(
                        <div key={j} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:j<altProducts[item.id].length-1?`1px solid ${C.border}`:"none"}}>
                          <div>
                            <div style={{fontSize:13,fontWeight:600,color:C.p}}>{alt.emoji} {alt.name} {alt.size&&`(${alt.size})`}</div>
                            <div style={{fontSize:11,color:C.muted}}>🏪 {alt.stores?.name}</div>
                          </div>
                          <div style={{textAlign:"left"}}>
                            <div style={{fontSize:13,fontWeight:700,color:C.s}}>{fp(alt.price)}</div>
                            <button onClick={()=>{go("home");}} style={{background:`${C.s}15`,border:`1px solid ${C.s}`,color:C.s,borderRadius:8,padding:"4px 8px",fontSize:10,fontWeight:700,cursor:"pointer",marginTop:2}}>اختيار</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ):(
                    <div style={{fontSize:12,color:C.muted,fontStyle:"italic"}}>لا توجد بدائل متاحة حالياً</div>
                  )}
                </div>
              </div>
            ))}
            <div style={{display:"flex",gap:10,marginTop:8}}>
              <button onClick={()=>setUnavailableItems([])} style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,color:C.p,borderRadius:14,padding:"12px",fontSize:14,fontWeight:600,cursor:"pointer"}}>تعديل الطلب</button>
              <button onClick={()=>{go("home");}} style={{flex:1,background:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>تصفح البدائل 🔍</button>
            </div>
          </div>
        </div>
      )}

      <div style={{padding:"16px 20px",display:"flex",flexDirection:"column",gap:14}}>
        {error&&<ErrMsg msg={error}/>}
        {locDisabled&&(
          <button onClick={openLocationSettings} style={{width:"100%",background:"#FF6B0015",border:"1.5px solid #FF6B00",borderRadius:14,padding:"11px 16px",fontSize:13,fontWeight:800,color:"#FF6B00",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            ⚙️ فتح إعدادات الموقع في الهاتف
          </button>
        )}
        <div style={{background:C.card,borderRadius:18,padding:16}}>
          <div style={{fontWeight:700,fontSize:14,color:C.p,marginBottom:10}}>📍 عنوان التوصيل</div>
          {savedAddr && (address !== savedAddr.address || !coords.lat) && (
            <button onClick={()=>{setAddress(savedAddr.address);setCoords({lat:savedAddr.lat,lng:savedAddr.lng});}} className="mzj-press" style={{width:"100%",marginBottom:10,background:`${C.success}10`,border:`1.5px solid ${C.success}40`,borderRadius:14,padding:"11px 14px",fontSize:13,fontWeight:700,color:C.success,cursor:"pointer",textAlign:"right",display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:16}}>🏠</span>
              <div style={{flex:1}}>
                <div style={{fontSize:11,opacity:0.8}}>استخدم العنوان المحفوظ</div>
                <div style={{fontSize:12,marginTop:1,direction:"rtl",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{savedAddr.address.length>45?savedAddr.address.substring(0,45)+"...":savedAddr.address}</div>
              </div>
            </button>
          )}
          <div style={{marginBottom:12}}><AddressAutocomplete
            value={address}
            onChange={(v) => setAddress(v)}
            onSelect={({address: addr, lat, lng}) => {
              setAddress(addr);
              setCoords({lat, lng});
            }}
            placeholder="🔍 ابحث عن منطقتك (مزة، مهاجرين...)"
          /></div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={detectLocation} disabled={locating} className="mzj-press" style={{flex:1,background:locating?C.surface:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`,border:"none",borderRadius:14,padding:"13px 10px",fontSize:12.5,fontWeight:800,color:locating?C.muted:"white",cursor:locating?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:7,boxShadow:locating?"none":`0 5px 14px ${C.fuchsia}3A`}}>
              {locating?<><div style={{width:14,height:14,borderRadius:"50%",border:`2px solid ${C.muted}`,borderTop:"2px solid transparent",animation:"spin 0.8s linear infinite"}}/> جارٍ التحديد</>:<>📍 موقعي تلقائياً</>}
            </button>
            <button onClick={()=>setShowMapPicker(true)} className="mzj-press" style={{flex:1,background:C.card,border:`1.5px solid ${C.indigo}`,borderRadius:14,padding:"13px 10px",fontSize:12.5,fontWeight:800,color:C.indigo,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
              🗺️ تحديد على الخريطة
            </button>
          </div>
          {coords.lat&&(
            <div style={{marginTop:10,display:"flex",alignItems:"center",gap:8}}>
              <div style={{fontSize:12,color:C.success,fontWeight:700,display:"flex",alignItems:"center",gap:5,flex:1}}>
                <Ic n="check" size={13} color={C.success}/> تم تحديد الموقع
                {savedAddr&&address===savedAddr.address&&<span style={{fontSize:11,opacity:0.8}}>• محفوظ ✓</span>}
              </div>
              {address&&(!savedAddr||address!==savedAddr.address)&&(
                <button onClick={saveAddress} className="mzj-press" style={{background:`linear-gradient(135deg,${C.s},#C20899)`,border:"none",borderRadius:11,padding:"8px 14px",fontSize:12,fontWeight:800,color:"white",cursor:"pointer",whiteSpace:"nowrap",boxShadow:`0 4px 12px ${C.s}30`}}>
                  💾 حفظ الموقع
                </button>
              )}
            </div>
          )}
        </div>

        <div style={{background:C.card,borderRadius:18,padding:16}}>
          <div style={{fontWeight:700,fontSize:14,color:C.p,marginBottom:10}}>💳 طريقة الدفع</div>
          <div style={{display:"flex",gap:10}}>
            {[{v:"cash",l:"💵 نقداً"},{v:"card",l:"💳 بطاقة"},{v:"wallet",l:"👛 محفظة"}].map(m=>(
              <button key={m.v} onClick={()=>setMethod(m.v)} style={{flex:1,padding:"10px 8px",borderRadius:12,border:`2px solid ${method===m.v?C.s:C.border}`,background:method===m.v?`${C.s}10`:C.bg,color:method===m.v?C.s:C.muted,fontWeight:method===m.v?700:400,fontSize:12,cursor:"pointer"}}>{m.l}</button>
            ))}
          </div>
        </div>
        <div style={{background:C.card,borderRadius:18,padding:16}}>
          <div style={{fontWeight:700,fontSize:14,color:C.p,marginBottom:10}}>🎁 كود خصم</div>
          {promoData?(
            <div style={{background:`${C.success}10`,border:`1px solid ${C.success}30`,borderRadius:12,padding:"10px 14px",display:"flex",justifyContent:"space-between"}}>
              <span style={{color:C.success,fontWeight:700}}>{promoData.code} — خصم {fp(discount)}</span>
              <button onClick={()=>{setPromoData(null);setPromo("");}} style={{color:"#EF4444",fontSize:12,cursor:"pointer"}}>إزالة</button>
            </div>
          ):(
            <div style={{display:"flex",gap:8}}>
              <input value={promo} onChange={e=>setPromo(e.target.value)} placeholder="أدخل الكود" style={{flex:1,background:C.bg,border:`1.5px solid ${promoErr?'#EF4444':C.border}`,borderRadius:12,padding:"10px 12px",fontSize:13,color:C.p,outline:"none"}}/>
              <button onClick={applyPromo} style={{background:C.p,color:"white",borderRadius:12,padding:"10px 16px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>تطبيق</button>
            </div>
          )}
          {promoErr&&<div style={{fontSize:12,color:"#EF4444",marginTop:6}}>{promoErr}</div>}
        </div>
        <div style={{background:C.card,borderRadius:18,padding:16}}>
          {[["المجموع الفرعي",fp(cartTotal)],["رسوم التوصيل",fp(DEL_FEE)],["الخصم",discount?`- ${fp(discount)}`:"-"]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:8,fontSize:13,color:C.muted}}><span>{k}</span><span style={{color:k==="الخصم"&&discount?C.success:C.p,fontWeight:600}}>{v}</span></div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",paddingTop:10,borderTop:`1px solid ${C.border}`,fontWeight:800,fontSize:16,color:C.p}}><span>الإجمالي</span><span style={{color:C.s}}>{fp(total)}</span></div>
        </div>
        <button onClick={placeOrder} disabled={searching||locating} style={{background:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:16,padding:"16px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",opacity:(searching||locating)?0.7:1,boxShadow:`0 8px 24px ${C.s}40`}}>تأكيد الطلب ✓</button>
      </div>

      {showMapPicker && (
        <MapPickerModal
          initial={coords.lat?coords:null}
          onClose={()=>setShowMapPicker(false)}
          onConfirm={async(lat,lng)=>{
            setCoords({lat,lng});
            try{
              const r=await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=ar`);
              const d=await r.json();
              setAddress(d.display_name||`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
            }catch{setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);}
            setShowMapPicker(false);
          }}
        />
      )}
    </div>
  );
}

function MapPickerModal({initial,onClose,onConfirm}) {
  const mapBox=useRef(null);
  const mapRef=useRef(null);
  const markerRef=useRef(null);
  const [pos,setPos]=useState(initial||{lat:36.2021,lng:37.1343}); // حلب افتراضي
  const [ready,setReady]=useState(false);
  const [isSatellite,setIsSatellite]=useState(false);
  const [is3D,setIs3D]=useState(false);

  // 🗺️ تحميل Mapbox GL JS + RTL plugin
  useEffect(()=>{
    if (window.mapboxgl) return;
    if (!document.getElementById('mapbox-css')) {
      const link = document.createElement('link');
      link.id = 'mapbox-css';
      link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('mapbox-js')) {
      const script = document.createElement('script');
      script.id = 'mapbox-js';
      script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js';
      document.body.appendChild(script);
    }
  },[]);

  // إنشاء الخريطة
  useEffect(()=>{
    let tries=0;
    const init=()=>{
      if(!window.mapboxgl){ if(tries++<100){setTimeout(init,200);} return; }
      if(mapRef.current||!mapBox.current) return;
      window.mapboxgl.accessToken=MAPBOX_TOKEN;
      
      // 🌐 تفعيل RTL Text للعربية - يجب قبل إنشاء الخريطة
      if (window.mapboxgl.getRTLTextPluginStatus() === "unavailable") {
        window.mapboxgl.setRTLTextPlugin(
          'https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js',
          null,
          true
        );
      }
      
      const map=new window.mapboxgl.Map({
        container:mapBox.current,
        style:"mapbox://styles/mapbox/streets-v12",
        center:[pos.lng,pos.lat],
        zoom:14,
        language: "ar",
      });
      mapRef.current=map;

      // إضافة controls
      map.addControl(new window.mapboxgl.NavigationControl({showCompass:false}), "top-left");

      const el=document.createElement("div");
      el.style.cssText="width:30px;height:30px;border-radius:50% 50% 50% 0;background:linear-gradient(135deg,#FA097F,#01A7F4);transform:rotate(-45deg);box-shadow:0 3px 10px rgba(0,0,0,0.35);border:3px solid white;";
      const marker=new window.mapboxgl.Marker({element:el,anchor:"bottom"}).setLngLat([pos.lng,pos.lat]).addTo(map);
      markerRef.current=marker;
      map.on("click",(e)=>{
        const {lng,lat}=e.lngLat;
        marker.setLngLat([lng,lat]);
        setPos({lat,lng});
      });
      map.on("load",()=>{
        setReady(true);
        // 🌐 اضبط اللغة العربية لكل الـ symbol layers
        try {
          const layers = map.getStyle().layers;
          layers.forEach(layer => {
            if (layer.type === "symbol" && layer.layout && layer.layout["text-field"]) {
              map.setLayoutProperty(layer.id, "text-field", ["coalesce", ["get", "name_ar"], ["get", "name"]]);
            }
          });
        } catch (e) { console.log("[MAP] لغة:", e); }
      });
    };
    init();
    return ()=>{ if(mapRef.current){mapRef.current.remove();mapRef.current=null;} };
  },[]);

  // 🛰️ تبديل القمر الصناعي
  const toggleSatellite = () => {
    if (!mapRef.current || !ready) return;
    const next = !isSatellite;
    setIsSatellite(next);
    mapRef.current.setStyle(
      next ? "mapbox://styles/mapbox/satellite-streets-v12" : "mapbox://styles/mapbox/streets-v12"
    );
    // أعد تطبيق اللغة العربية بعد تغيير الـ style
    mapRef.current.once("style.load", () => {
      try {
        const layers = mapRef.current.getStyle().layers;
        layers.forEach(layer => {
          if (layer.type === "symbol" && layer.layout && layer.layout["text-field"]) {
            mapRef.current.setLayoutProperty(layer.id, "text-field", ["coalesce", ["get", "name_ar"], ["get", "name"]]);
          }
        });
        // 3D buildings لو مفعّل
        if (is3D) apply3D();
      } catch (e) {}
    });
  };

  // 🧊 3D buildings + terrain
  const apply3D = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: 60, bearing: -20, duration: 1000 });
    // 3D buildings
    if (!map.getLayer("3d-buildings") && map.getSource("composite")) {
      try {
        map.addLayer({
          id: "3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 14,
          paint: {
            "fill-extrusion-color": "#aaa",
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-base": ["get", "min_height"],
            "fill-extrusion-opacity": 0.8,
          },
        });
      } catch (e) {}
    }
  };

  const toggle3D = () => {
    if (!mapRef.current || !ready) return;
    const next = !is3D;
    setIs3D(next);
    if (next) {
      apply3D();
    } else {
      mapRef.current.easeTo({ pitch: 0, bearing: 0, duration: 1000 });
      if (mapRef.current.getLayer("3d-buildings")) {
        mapRef.current.removeLayer("3d-buildings");
      }
    }
  };

  // 📍 موقعي الحالي
  const goToMyLocation = async () => {
    if (!mapRef.current) return;
    try {
      let perm = await Geolocation.checkPermissions();
      if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
        perm = await Geolocation.requestPermissions({ permissions: ["location", "coarseLocation"] });
      }
      if (perm.location !== "granted" && perm.coarseLocation !== "granted") return;
    } catch { /* نكمل ونحاول */ }
    try {
      let p;
      try { p = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 8000 }); }
      catch { p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000 }); }
      const { latitude: lat, longitude: lng } = p.coords;
      mapRef.current.flyTo({ center: [lng, lat], zoom: 16, duration: 1500 });
      markerRef.current.setLngLat([lng, lat]);
      setPos({ lat, lng });
    } catch (e) { console.error(e); }
  };

  return (
    <div style={{position:"fixed",inset:0,zIndex:99999,background:"rgba(10,8,18,0.6)",display:"flex",flexDirection:"column",animation:"fadeIn .25s ease"}}>
      <div style={{background:C.card,padding:"16px 18px",display:"flex",alignItems:"center",justifyContent:"space-between",boxShadow:"0 2px 12px rgba(0,0,0,0.1)"}}>
        <div>
          <div style={{fontWeight:800,fontSize:16,color:C.ink}}>🗺️ حدّد موقعك</div>
          <div style={{fontSize:12,color:C.muted,marginTop:2}}>اضغط على الخريطة لتحريك الدبوس</div>
        </div>
        <button onClick={onClose} className="mzj-press" style={{width:36,height:36,borderRadius:11,background:C.surface,border:"none",cursor:"pointer",fontSize:18,color:C.ink}}>✕</button>
      </div>
      <div style={{flex:1,position:"relative"}}>
        <div ref={mapBox} style={{position:"absolute",inset:0}}/>
        
        {/* أزرار التحكّم */}
        {ready && (
          <div style={{position:"absolute",top:14,right:14,display:"flex",flexDirection:"column",gap:8,zIndex:5}}>
            <button onClick={toggleSatellite} title={isSatellite?"خريطة عادية":"قمر صناعي"} style={{width:44,height:44,borderRadius:12,background:isSatellite?C.fuchsia:"white",color:isSatellite?"white":C.ink,border:"none",cursor:"pointer",fontSize:20,boxShadow:"0 4px 12px rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center"}}>🛰️</button>
            <button onClick={toggle3D} title={is3D?"عرض 2D":"عرض 3D"} style={{width:44,height:44,borderRadius:12,background:is3D?C.indigo:"white",color:is3D?"white":C.ink,border:"none",cursor:"pointer",fontSize:18,fontWeight:900,boxShadow:"0 4px 12px rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center"}}>{is3D?"2D":"3D"}</button>
            <button onClick={goToMyLocation} title="موقعي الحالي" style={{width:44,height:44,borderRadius:12,background:"white",color:C.ink,border:"none",cursor:"pointer",fontSize:20,boxShadow:"0 4px 12px rgba(0,0,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center"}}>📍</button>
          </div>
        )}
        
        {!ready&&(<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:C.bg,zIndex:2}}><div style={{textAlign:"center"}}><div style={{width:32,height:32,border:`3px solid ${C.border}`,borderTop:`3px solid ${C.fuchsia}`,borderRadius:"50%",animation:"spin 0.8s linear infinite",margin:"0 auto 12px"}}/><div style={{color:C.muted,fontSize:13}}>جارٍ تحميل الخريطة...</div></div></div>)}
      </div>
      <div style={{background:C.card,padding:"16px 18px 24px",boxShadow:"0 -2px 12px rgba(0,0,0,0.08)"}}>
        <div style={{fontSize:12,color:C.muted,textAlign:"center",marginBottom:12}}>📍 {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)}</div>
        <button onClick={()=>onConfirm(pos.lat,pos.lng)} className="mzj-press" style={{width:"100%",background:`linear-gradient(135deg,${C.fuchsia},${C.indigo})`,color:"white",border:"none",borderRadius:15,padding:"15px",fontSize:15,fontWeight:800,cursor:"pointer",boxShadow:`0 6px 18px ${C.fuchsia}40`}}>تأكيد هذا الموقع ✓</button>
      </div>
    </div>
  );
}

function OrdersScreen({go,user,setLastOrderId}) {
  const [orders,setOrders]=useState([]);
  const [loading,setLoading]=useState(true);
  const [orderDriverMap,setOrderDriverMap]=useState({});
  useEffect(()=>{
    if(!user)return;
    (async()=>{
      try{
        const os=await getMyOrders(user.id);
        setOrders(os||[]);
        const ids=(os||[]).map(o=>o.id);
        if(ids.length){
          const r=await supabase.rpc('get_my_order_drivers',{p_order_ids:ids});
          if(r.error) throw r.error;
          const m={}; (r.data||[]).forEach(row=>{m[row.order_id]={name:row.driver_name,phone:row.driver_phone};});
          setOrderDriverMap(m);
        }
      }catch(e){console.error("[ORDERS] load:",e);}
      finally{setLoading(false);}
    })();
  },[user]);
  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="طلباتي 📋" go={go}/>
      {loading?<Spinner/>:orders.length===0?(<div style={{textAlign:"center",padding:60}}><div style={{fontSize:60}}>📋</div><div style={{color:C.muted,marginTop:12}}>لا توجد طلبات بعد</div></div>):(
        <div style={{padding:"16px 20px"}}>
          {orders.map(o=>{
            const si=STATUS_MAP[o.status]||STATUS_MAP.pending;
            return (
              <div key={o.id} onClick={()=>{setLastOrderId(o.id);go("tracking");}} style={{background:C.card,borderRadius:18,padding:16,marginBottom:12,cursor:"pointer",boxShadow:"0 2px 8px rgba(26,15,60,0.05)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <span style={{fontWeight:700,fontSize:14,color:C.p}}>{o.order_number}</span>
                  <span style={{background:`${si.color}20`,color:si.color,fontSize:11,fontWeight:700,borderRadius:20,padding:"3px 10px"}}>{si.emoji} {si.label}</span>
                </div>
                <div style={{fontSize:12,color:C.muted,marginBottom:6}}>{o.stores?.name}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
                  {o.order_items?.slice(0,3).map((item,i)=>(<span key={i} style={{fontSize:11,color:C.muted}}>{item.product_emoji} {item.product_name} ×{item.quantity}</span>))}
                </div>
                <div style={{display:"flex",justifyContent:"space-between",paddingTop:8,borderTop:`1px solid ${C.border}`}}>
                  <span style={{fontSize:11,color:C.muted}}>{new Date(o.created_at).toLocaleDateString("ar-SY")}</span>
                  <span style={{fontWeight:800,fontSize:14,color:C.s}}>{fp(o.total)}</span>
                </div>
                {(()=>{ const drv=orderDriverMap[o.id]; const ph=drv?.phone; if(!ph) return null; const wa=String(ph).replace(/\D/g,""); return (
                  <div onClick={e=>e.stopPropagation()} style={{marginTop:10,paddingTop:10,borderTop:`1px dashed ${C.border}`}}>
                    <div style={{fontSize:11,color:C.muted,marginBottom:7}}>السائق: <span style={{color:C.p,fontWeight:700}}>{drv?.name||"—"}</span> <span style={{color:C.s,fontWeight:700,direction:"ltr"}}>📱 {ph}</span></div>
                    <div style={{display:"flex",gap:8}}>
                      <a href={`tel:${ph}`} onClick={e=>e.stopPropagation()} style={{flex:1,height:40,borderRadius:12,background:"linear-gradient(135deg,#10B981,#059669)",display:"flex",alignItems:"center",justifyContent:"center",gap:6,textDecoration:"none",boxShadow:"0 3px 10px rgba(16,185,129,0.25)"}}><span style={{fontSize:15}}>📞</span><span style={{color:"#fff",fontSize:13,fontWeight:700}}>اتصال</span></a>
                      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{flex:1,height:40,borderRadius:12,background:"linear-gradient(135deg,#25D366,#128C7E)",display:"flex",alignItems:"center",justifyContent:"center",gap:6,textDecoration:"none",boxShadow:"0 3px 10px rgba(37,211,102,0.25)"}}><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.738-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/></svg><span style={{color:"#fff",fontSize:13,fontWeight:700}}>واتساب</span></a>
                      <button onClick={e=>{e.stopPropagation();setLastOrderId(o.id);go("tracking");}} style={{flex:1,height:40,borderRadius:12,background:`linear-gradient(135deg,${C.p},${C.s})`,display:"flex",alignItems:"center",justifyContent:"center",gap:6,border:"none",cursor:"pointer",boxShadow:`0 3px 10px ${C.s}25`}}><span style={{fontSize:15}}>💬</span><span style={{color:"#fff",fontSize:13,fontWeight:700}}>شات</span></button>
                    </div>
                  </div>
                );})()}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SettingsScreen({go,darkMode,onToggleDark,notifEnabled,onToggleNotif}) {
  const [newPass,setNewPass]=useState("");
  const [confPass,setConfPass]=useState("");
  const [saving,setSaving]=useState(false);
  const [msg,setMsg]=useState(null);

  const bg=darkMode?"#111018":C.bg, card=darkMode?"#1C1A28":C.card;
  const border=darkMode?"#302D42":C.border, ink=darkMode?"#F0EFF5":C.ink;
  const sub=darkMode?"#8E8CA4":C.sub, surface=darkMode?"#252336":C.surface;

  const handleChangePass=async()=>{
    if(newPass.length<6){setMsg({t:"err",m:"كلمة المرور 6 أحرف على الأقل"});return;}
    if(newPass!==confPass){setMsg({t:"err",m:"كلمتا المرور غير متطابقتين"});return;}
    setSaving(true);setMsg(null);
    try{
      const{error}=await supabase.auth.updateUser({password:newPass});
      if(error)throw error;
      setMsg({t:"ok",m:"✅ تم تغيير كلمة المرور"});
      setNewPass("");setConfPass("");
    }catch(e){setMsg({t:"err",m:e.message||"حدث خطأ"});}
    finally{setSaving(false);}
  };

  const Toggle=({on,onPress})=>(
    <div onClick={onPress} style={{width:50,height:28,borderRadius:14,background:on?C.s:"#DEDDE6",display:"flex",alignItems:"center",padding:3,cursor:"pointer",transition:"background 0.2s",flexShrink:0}}>
      <div style={{width:22,height:22,borderRadius:11,background:"white",transition:"transform 0.2s",transform:on?"translateX(22px)":"translateX(0)",boxShadow:"0 2px 6px rgba(0,0,0,0.22)"}}/>
    </div>
  );

  const Row=({icon,title,sub:s,right})=>(
    <div style={{display:"flex",alignItems:"center",gap:14}}>
      <div style={{width:40,height:40,borderRadius:12,background:surface,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
        <Ic n={icon} size={18} color={C.s}/>
      </div>
      <div style={{flex:1}}>
        <div style={{color:ink,fontWeight:700,fontSize:14}}>{title}</div>
        {s&&<div style={{color:sub,fontSize:12,marginTop:1}}>{s}</div>}
      </div>
      {right}
    </div>
  );

  return(
    <div style={{background:bg,minHeight:844,paddingBottom:90}}>
      <div style={{background:"linear-gradient(140deg,#1B1A2E 0%,#2A1730 100%)",padding:"20px 20px 24px",display:"flex",alignItems:"center",gap:12}}>
        <button onClick={()=>go("profile")} style={{width:36,height:36,borderRadius:12,background:"rgba(255,255,255,0.12)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <Ic n="back" size={18} color="white"/>
        </button>
        <div style={{color:"white",fontSize:18,fontWeight:800}}>الإعدادات</div>
      </div>

      <div style={{padding:"20px 18px",display:"flex",flexDirection:"column",gap:14}}>

        {/* المظهر */}
        <div style={{background:card,borderRadius:18,border:`1px solid ${border}`,overflow:"hidden"}}>
          <div style={{padding:"12px 16px 6px",color:sub,fontSize:11,fontWeight:700,letterSpacing:0.5}}>المظهر</div>
          <div style={{padding:"10px 16px 16px"}}>
            <Row icon={darkMode?"moon":"sun"} title="الوضع الليلي" sub={darkMode?"مفعّل — المظهر الداكن":"معطّل — المظهر الفاتح"} right={<Toggle on={darkMode} onPress={onToggleDark}/>}/>
          </div>
        </div>

        {/* الإشعارات */}
        <div style={{background:card,borderRadius:18,border:`1px solid ${border}`,overflow:"hidden"}}>
          <div style={{padding:"12px 16px 6px",color:sub,fontSize:11,fontWeight:700,letterSpacing:0.5}}>الإشعارات</div>
          <div style={{padding:"10px 16px 16px"}}>
            <Row icon="bell" title="إشعارات التطبيق" sub={notifEnabled?"ستصلك تنبيهات الطلبات والعروض":"الإشعارات مكتومة"} right={<Toggle on={notifEnabled} onPress={onToggleNotif}/>}/>
          </div>
        </div>

        {/* كلمة المرور */}
        <div style={{background:card,borderRadius:18,border:`1px solid ${border}`,overflow:"hidden"}}>
          <div style={{padding:"12px 16px 6px",color:sub,fontSize:11,fontWeight:700,letterSpacing:0.5}}>الأمان</div>
          <div style={{padding:"10px 16px 16px",display:"flex",flexDirection:"column",gap:12}}>
            <Row icon="key" title="تغيير كلمة المرور" sub="اضبط كلمة مرور جديدة لحسابك"/>
            {msg&&<div style={{background:msg.t==="ok"?"#DCFCE7":"#FEE2E2",color:msg.t==="ok"?"#16A34A":"#EF4444",borderRadius:10,padding:"9px 13px",fontSize:13,fontWeight:600}}>{msg.m}</div>}
            {[{ph:"كلمة المرور الجديدة",val:newPass,set:setNewPass},{ph:"تأكيد كلمة المرور",val:confPass,set:setConfPass}].map((f,i)=>(
              <input key={i} type="password" value={f.val} onChange={e=>f.set(e.target.value)} placeholder={f.ph}
                style={{width:"100%",background:surface,border:`1.5px solid ${border}`,borderRadius:12,padding:"11px 14px",fontSize:14,color:ink,outline:"none",fontFamily:"Cairo,sans-serif"}}/>
            ))}
            <button onClick={handleChangePass} disabled={saving}
              style={{background:`linear-gradient(135deg,#C20899,${C.s})`,color:"white",borderRadius:12,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>
              {saving?"جارٍ الحفظ...":"حفظ كلمة المرور الجديدة"}
            </button>
          </div>
        </div>

        <div style={{textAlign:"center",color:sub,fontSize:12,marginTop:2}}>مزاجيك · الإصدار 1.0.0</div>
      </div>
    </div>
  );
}

function ProfileScreen({go,user,onLogout,darkMode}) {
  const [profile,setProfile]=useState(null);
  const [orderCount,setOrderCount]=useState(null);

  useEffect(()=>{
    if(!user)return;
    getProfile(user.id).then(setProfile).catch(()=>{});
    supabase.from("orders").select("id",{count:"exact",head:true}).eq("customer_id",user.id)
      .then(({count})=>setOrderCount(count||0)).catch(()=>{});
  },[user]);

  const bg=darkMode?"#111018":C.bg, card=darkMode?"#1C1A28":C.card;
  const border=darkMode?"#302D42":C.border, ink=darkMode?"#F0EFF5":C.ink;
  const sub=darkMode?"#8E8CA4":C.sub, surface=darkMode?"#252336":C.surface;

  const logout=async()=>{await signOut();onLogout();};
  const p=profile||{};

  const SECTIONS=[
    {label:"نشاطي",items:[
      {l:"طلباتي",i:"orders",badge:orderCount,action:()=>go("orders")},
      {l:"العروض والكوبونات",i:"gift",action:()=>go("offers")},
    ]},
    {label:"التواصل",items:[
      {l:"الإشعارات",i:"bell",action:()=>go("notifications")},
      {l:"الدعم الفني",i:"chat",action:()=>go("support")},
    ]},
    {label:"الحساب",items:[
      {l:"الإعدادات",i:"settings",action:()=>go("settings")},
    ]},
  ];

  return(
    <div style={{background:bg,minHeight:844,paddingBottom:90}}>
      {/* هيدر */}
      <div style={{background:"linear-gradient(160deg,#1B1A2E 0%,#3E006A 55%,#C20899 100%)",padding:"36px 20px 28px",display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
        <div style={{width:84,height:84,borderRadius:28,background:`linear-gradient(135deg,${C.s}99,#C20899)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,fontWeight:900,color:"white",border:"3px solid rgba(255,255,255,0.22)",boxShadow:"0 8px 28px rgba(0,0,0,0.32)"}}>
          {(p.name||"م")[0]}
        </div>
        <div style={{color:"white",fontSize:20,fontWeight:800,marginTop:4}}>{p.name||"مستخدم"}</div>
        <div style={{color:"rgba(255,255,255,0.5)",fontSize:13}}>{p.phone||user?.phone||""}</div>
      </div>

      <div style={{padding:"18px 18px"}}>
        {SECTIONS.map((sec,si)=>(
          <div key={si} style={{marginBottom:16}}>
            <div style={{color:sub,fontSize:11,fontWeight:700,letterSpacing:0.5,marginBottom:8,paddingRight:4}}>{sec.label}</div>
            <div style={{background:card,borderRadius:18,border:`1px solid ${border}`,overflow:"hidden"}}>
              {sec.items.map((item,i)=>(
                <div key={i} onClick={item.action} style={{display:"flex",alignItems:"center",gap:14,padding:"15px 16px",cursor:"pointer",borderBottom:i<sec.items.length-1?`1px solid ${border}`:"none"}}>
                  <div style={{width:38,height:38,borderRadius:12,background:surface,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <Ic n={item.i} size={18} color={C.s}/>
                  </div>
                  <span style={{flex:1,fontWeight:600,fontSize:14,color:ink}}>{item.l}</span>
                  {item.badge!=null&&item.badge>0&&<span style={{background:`${C.s}20`,color:C.s,fontSize:12,fontWeight:700,borderRadius:10,padding:"2px 9px"}}>{item.badge}</span>}
                  <Ic n="back" size={14} color={sub}/>
                </div>
              ))}
            </div>
          </div>
        ))}
        <button onClick={logout} style={{width:"100%",background:"#FEE2E2",color:"#EF4444",borderRadius:16,padding:14,fontSize:15,fontWeight:700,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <Ic n="logout" size={18} color="#EF4444"/> تسجيل الخروج
        </button>
      </div>
    </div>
  );
}

// 🗺️ شاشة تتبع السائق — Mapbox احترافي + realtime محكم
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "";

function TrackingScreen({orderId, go}) {
  const [order, setOrder] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [delivery, setDelivery] = useState(null);
  const [driver, setDriver] = useState(null);
  const [driverPos, setDriverPos] = useState(null); // {lat,lng} مباشر من realtime
  const [mapReady, setMapReady] = useState(false);
  const [distance, setDistance] = useState(null);
  const [eta, setEta] = useState(null);
  const mapRef = useRef(null);
  const driverMarkerRef = useRef(null);
  const destMarkerRef = useRef(null);
  const mapContainerRef = useRef(null);
  const routeFetchedRef = useRef(false);
  const animRef = useRef(null);
  const { user } = useAuth();
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [newMsgAlert, setNewMsgAlert] = useState(false);
  const msgEndRef = useRef(null);

  // إشعار برسالة جديدة من السائق عندما الشات مغلق
  useEffect(() => {
    if (!orderId || chatOpen) return;
    const unsub = subscribeToMessages(orderId, (payload) => {
      if (payload.new?.sender_role === 'driver') setNewMsgAlert(true);
    });
    return unsub;
  }, [orderId, chatOpen]);

  // ── تحميل Mapbox GL JS عبر CDN ──
  useEffect(() => {
    if (window.mapboxgl) { setMapReady(true); return; }
    if (!document.getElementById('mapbox-css')) {
      const link = document.createElement('link');
      link.id = 'mapbox-css';
      link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('mapbox-js')) {
      const script = document.createElement('script');
      script.id = 'mapbox-js';
      script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js';
      script.onload = () => setMapReady(true);
      document.body.appendChild(script);
    } else {
      const t = setInterval(() => {
        if (window.mapboxgl) { setMapReady(true); clearInterval(t); }
      }, 300);
      return () => clearInterval(t);
    }
  }, []);

  // ── جلب بيانات الطلب + السائق ──
  useEffect(() => {
    if (!orderId) return;
    let alive = true;
    const load = async () => {
      try {
        const o = await getOrderById(orderId);
        if (!alive) return;
        setLoadError(false);
        setOrder(o);
        const dlv = o?.deliveries?.[0];
        if (dlv) {
          setDelivery(dlv);
          if (dlv.driver_id) {
            const { data: d } = await supabase.from('drivers')
              .select('current_lat, current_lng, avatar_url, vehicle_model, plate_number, rating, profiles(name, phone)')
              .eq('id', dlv.driver_id).maybeSingle();
            if (alive && d) {
              setDriver(d);
              if (d.current_lat && d.current_lng) {
                setDriverPos({ lat: Number(d.current_lat), lng: Number(d.current_lng) });
              }
            }
          }
        }
      } catch (e) { console.error('[TRACK] load error:', e); if (alive) setLoadError(true); }
    };
    load();
    return () => { alive = false; };
  }, [orderId]);

  // 📡 اشتراك realtime لموقع السائق — محكم ومعزول لكل طلب
  useEffect(() => {
    if (!delivery?.driver_id) return;
    const driverId = delivery.driver_id;
    console.log('[TRACK] 📡 subscribing to driver:', driverId);
    const channel = supabase.channel(`track-${orderId}-${driverId}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'drivers',
        filter: `id=eq.${driverId}`,
      }, (payload) => {
        const nlat = payload.new?.current_lat;
        const nlng = payload.new?.current_lng;
        if (nlat != null && nlng != null) {
          console.log('[TRACK] 📍 driver moved:', nlat, nlng);
          setDriverPos({ lat: Number(nlat), lng: Number(nlng) });
          setDriver(prev => prev ? { ...prev, current_lat: nlat, current_lng: nlng } : prev);
        }
      })
      .subscribe((status) => {
        console.log('[TRACK] channel status:', status);
      });
    return () => {
      console.log('[TRACK] 🔌 unsubscribing driver:', driverId);
      supabase.removeChannel(channel);
    };
  }, [delivery?.driver_id, orderId]);

  // 📡 اشتراك حالة الـ delivery (معزول لكل طلب)
  useEffect(() => {
    if (!orderId) return;
    const unsub = subscribeToDelivery(orderId, (payload) => {
      if (payload.new) setDelivery(prev => ({ ...prev, ...payload.new }));
    });
    return () => { try { unsub && unsub(); } catch(e){} };
  }, [orderId]);

  // ── المسافة + الوقت المتوقع (Haversine سريع) ──
  useEffect(() => {
    if (!driverPos || !order?.delivery_lat) return;
    const R = 6371;
    const dLat = (Number(order.delivery_lat) - driverPos.lat) * Math.PI / 180;
    const dLng = (Number(order.delivery_lng) - driverPos.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 +
      Math.cos(driverPos.lat * Math.PI/180) *
      Math.cos(Number(order.delivery_lat) * Math.PI/180) *
      Math.sin(dLng/2)**2;
    const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    setDistance(km.toFixed(2));
    // تقدير الوقت: متوسط سرعة دراجة ~25 كم/س داخل المدينة
    const mins = Math.max(1, Math.round((km / 25) * 60));
    setEta(mins);
  }, [driverPos, order?.delivery_lat, order?.delivery_lng]);

  // ── إنشاء خريطة Mapbox ──
  useEffect(() => {
    if (!mapReady || !window.mapboxgl || !mapContainerRef.current) return;
    if (!driverPos || !order?.delivery_lat) return;
    if (mapRef.current) return;

    window.mapboxgl.accessToken = MAPBOX_TOKEN;
    const dLat = Number(order.delivery_lat);
    const dLng = Number(order.delivery_lng);

    const map = new window.mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [driverPos.lng, driverPos.lat],
      zoom: 13,
      attributionControl: false,
    });
    map.addControl(new window.mapboxgl.NavigationControl({ showCompass: false }), 'top-left');

    // 🛵 marker السائق (عنصر HTML مخصّص متحرّك)
    const dEl = document.createElement('div');
    dEl.style.cssText = 'font-size:34px;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.45));transition:transform .3s;cursor:pointer';
    dEl.textContent = '🛵';
    driverMarkerRef.current = new window.mapboxgl.Marker({ element: dEl, anchor: 'center' })
      .setLngLat([driverPos.lng, driverPos.lat])
      .addTo(map);

    // 🏠 marker الوجهة
    const hEl = document.createElement('div');
    hEl.style.cssText = 'background:#FA097F;color:white;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:36px;height:36px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(255,102,53,0.5);border:3px solid white';
    hEl.innerHTML = '<span style="transform:rotate(45deg);font-size:17px">🏠</span>';
    destMarkerRef.current = new window.mapboxgl.Marker({ element: hEl, anchor: 'bottom' })
      .setLngLat([dLng, dLat])
      .addTo(map);

    // ضبط الإطار ليظهر الاثنين
    const b = new window.mapboxgl.LngLatBounds();
    b.extend([driverPos.lng, driverPos.lat]);
    b.extend([dLng, dLat]);
    map.fitBounds(b, { padding: 70, maxZoom: 15, duration: 0 });

    // طبقة المسار (تُملأ من Directions API)
    map.on('load', () => {
      map.addSource('route', {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } },
      });
      map.addLayer({
        id: 'route-line', type: 'line', source: 'route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#FA097F', 'line-width': 5, 'line-opacity': 0.85 },
      });
      fetchRoute(map, driverPos.lng, driverPos.lat, dLng, dLat);
    });

    mapRef.current = map;
  }, [mapReady, driverPos, order]);

  // ── جلب المسار الفعلي على الشوارع (Mapbox Directions) ──
  const fetchRoute = async (map, sLng, sLat, eLng, eLat) => {
    try {
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${sLng},${sLat};${eLng},${eLat}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`;
      const res = await fetch(url);
      const data = await res.json();
      const route = data.routes?.[0];
      if (route?.geometry && map.getSource('route')) {
        map.getSource('route').setData({
          type: 'Feature', geometry: route.geometry,
        });
        // الوقت الحقيقي من Mapbox (أدق من التقدير)
        if (route.duration) setEta(Math.max(1, Math.round(route.duration / 60)));
        if (route.distance) setDistance((route.distance / 1000).toFixed(2));
      }
    } catch (e) { console.warn('[TRACK] route fetch failed:', e); }
  };

  // ── تحريك السائق بسلاسة عند تغيّر موقعه ──
  useEffect(() => {
    if (!driverMarkerRef.current || !driverPos || !mapRef.current) return;
    driverMarkerRef.current.setLngLat([driverPos.lng, driverPos.lat]);
    // تحديث المسار كل تحريك (مع حد بسيط لتفادي الإفراط)
    const map = mapRef.current;
    if (map.getSource && map.getSource('route') && order?.delivery_lat) {
      if (!routeFetchedRef.current) {
        routeFetchedRef.current = true;
        fetchRoute(map, driverPos.lng, driverPos.lat,
          Number(order.delivery_lng), Number(order.delivery_lat));
        setTimeout(() => { routeFetchedRef.current = false; }, 8000);
      }
    }
  }, [driverPos]);

  // ── تنظيف الخريطة ──
  useEffect(() => () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (mapRef.current) { try { mapRef.current.remove(); } catch(e){} mapRef.current = null; }
  }, []);

  // ── دردشة مع السائق ──
  useEffect(() => {
    if (!chatOpen || !orderId) return;
    getMessages(orderId).then(setMessages).catch(console.error);
    const userId = user?.id;
    const unsub = subscribeToMessages(orderId, (payload) => {
      if (payload.new && payload.new.sender_id !== userId) setMessages(prev => [...prev, payload.new]);
    });
    return unsub;
  }, [chatOpen, orderId]);

  useEffect(() => {
    if (chatOpen) msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatOpen]);

  const sendMsg = async () => {
    if (!msgText.trim() || !user?.id || sendingMsg) return;
    setSendingMsg(true);
    const text = msgText.trim();
    const tempId = `t-${Date.now()}`;
    const tempMsg = { id: tempId, order_id: orderId, sender_id: user.id, sender_role: 'customer', text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempMsg]);
    setMsgText("");
    try {
      const msg = await sendMessage({ orderId, senderId: user.id, senderRole: 'customer', text });
      setMessages(prev => prev.map(m => m.id === tempId ? msg : m));
      notifyMessageRecipient({ orderId, senderRole: 'customer', text });
    } catch(e) {
      console.error(e);
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setMsgText(text);
    }
    finally { setSendingMsg(false); }
  };

  if (!order) {
    return (
      <div style={{background:C.bg,minHeight:844,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:16,padding:32}}>
        {loadError ? (
          <>
            <div style={{fontSize:52}}>⚠️</div>
            <div style={{fontWeight:800,fontSize:16,color:C.p,textAlign:"center"}}>تعذّر تحميل الطلب</div>
            <div style={{fontSize:13,color:C.muted,textAlign:"center"}}>تحقق من اتصالك بالإنترنت وأعد المحاولة</div>
            <button onClick={()=>go("orders")} style={{marginTop:8,background:`linear-gradient(135deg,${C.s},#C20899)`,color:"white",borderRadius:14,padding:"12px 28px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>العودة للطلبات</button>
          </>
        ) : (
          <>
            <div style={{width:48,height:48,borderRadius:"50%",border:`4px solid ${C.s}30`,borderTop:`4px solid ${C.s}`,animation:"spin 0.8s linear infinite"}}/>
            <div style={{fontWeight:700,fontSize:15,color:C.p}}>جارٍ تحميل الطلب...</div>
          </>
        )}
      </div>
    );
  }

  const statusInfo = {
    pending: { label: "في انتظار قبول السائق", color: C.muted, emoji: "⏳" },
    awaiting_driver_estimate: { label: "بانتظار رد السائق", color: C.s, emoji: "📞" },
    awaiting_customer_approval: { label: "ضمن قائمة الانتظار", color: C.s, emoji: "⏰" },
    confirmed: { label: "السائق قبل الطلب", color: "#3B82F6", emoji: "✅" },
    preparing: { label: "السائق متجه للمتجر", color: "#8B5CF6", emoji: "🏪" },
    on_the_way: { label: "السائق في الطريق إليك!", color: "#10B981", emoji: "🛵" },
    delivered: { label: "تم التوصيل", color: "#10B981", emoji: "🎉" },
  }[order.status] || { label: order.status, color: C.muted, emoji: "📦" };

  // 🗺️ الخريطة تظهر فقط أثناء التوصيل النشط (السائق استلم/في الطريق)
  // وتختفي قبل القبول أو بعد التسليم
  const activeTrackingStatuses = ['confirmed','preparing','heading_to_store','picked_up','on_the_way'];
  const dlvStatus = delivery?.status;
  const isActiveDelivery =
    activeTrackingStatuses.includes(order?.status) ||
    ['assigned','heading_to_store','picked_up','on_the_way'].includes(dlvStatus);
  const isFinished = ['delivered','cancelled','completed'].includes(order?.status) || dlvStatus === 'delivered';
  const hasMap = isActiveDelivery && !isFinished && driverPos && order?.delivery_lat;
  const canChat = !isFinished && (delivery?.driver_id || isActiveDelivery);

  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:20}}>
      {/* Header */}
      <div style={{background:`linear-gradient(140deg,#1B1A2E 0%,#2A1730 100%)`,padding:"20px 18px",display:"flex",alignItems:"center",gap:12}}>
        <button onClick={()=>go("orders")} style={{width:38,height:38,borderRadius:12,background:"rgba(255,255,255,0.12)",display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer"}}>
          <Ic n="back" size={18} color="white"/>
        </button>
        <div style={{flex:1}}>
          <div style={{color:"white",fontSize:16,fontWeight:800}}>تتبع الطلب</div>
          <div style={{color:"rgba(255,255,255,0.55)",fontSize:12,marginTop:2}}>{order.order_number}</div>
        </div>
        <div style={{background:`${statusInfo.color}20`,border:`1.5px solid ${statusInfo.color}`,color:statusInfo.color,fontSize:11,fontWeight:700,borderRadius:14,padding:"6px 12px",whiteSpace:"nowrap"}}>
          {statusInfo.emoji} {statusInfo.label}
        </div>
      </div>

      {/* الخريطة */}
      {hasMap ? (
        <div style={{position:"relative"}}>
          <div ref={mapContainerRef} style={{width:"100%",height:360,background:"#e5e7eb"}}/>
          {/* بطاقة المسافة + الوقت */}
          {(distance || eta) && (
            <div style={{position:"absolute",top:14,right:14,background:"white",borderRadius:16,padding:"10px 14px",boxShadow:"0 6px 20px rgba(0,0,0,0.18)",zIndex:5,display:"flex",alignItems:"center",gap:14}}>
              {distance && (
                <div style={{display:"flex",alignItems:"center",gap:7}}>
                  <div style={{width:30,height:30,borderRadius:9,background:`${C.s}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>📏</div>
                  <div>
                    <div style={{fontSize:9,color:C.muted}}>المسافة</div>
                    <div style={{fontSize:13,fontWeight:800,color:C.s}}>{distance} كم</div>
                  </div>
                </div>
              )}
              {eta && (
                <div style={{display:"flex",alignItems:"center",gap:7,borderRight:`1px solid ${C.border}`,paddingRight:14}}>
                  <div style={{width:30,height:30,borderRadius:9,background:"#10B98115",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>⏱️</div>
                  <div>
                    <div style={{fontSize:9,color:C.muted}}>الوصول خلال</div>
                    <div style={{fontSize:13,fontWeight:800,color:"#10B981"}}>{eta} دقيقة</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={{height:280,background:`linear-gradient(135deg,${C.p}10,${C.s}10)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,padding:"24px"}}>
          {isFinished ? (
            <>
              <div style={{fontSize:64}}>🎉</div>
              <div style={{fontWeight:800,color:C.success,fontSize:17}}>تم توصيل طلبك بنجاح</div>
              <div style={{fontSize:13,color:C.muted,textAlign:"center"}}>شكراً لاستخدامك مزاجيك — بالهنا والشفا</div>
            </>
          ) : !isActiveDelivery ? (
            <>
              <div style={{fontSize:60}}>{statusInfo.emoji}</div>
              <div style={{fontWeight:800,color:C.p,fontSize:16}}>{statusInfo.label}</div>
              <div style={{fontSize:13,color:C.muted,textAlign:"center",maxWidth:260,lineHeight:1.7}}>
                ستظهر الخريطة وتتبع السائق فور أن يبدأ السائق التوصيل
              </div>
              <div style={{width:36,height:36,borderRadius:"50%",border:`3px solid ${C.s}25`,borderTop:`3px solid ${C.s}`,animation:"spin 0.9s linear infinite",marginTop:6}}/>
            </>
          ) : !order?.delivery_lat ? (
            <>
              <div style={{fontSize:60}}>📍</div>
              <div style={{fontWeight:700,color:C.p,fontSize:15}}>هذا الطلب بدون إحداثيات موقع</div>
              <div style={{fontSize:12,color:C.muted,textAlign:"center",maxWidth:260}}>لا يمكن عرض الخريطة — تابع الحالة من شريط الطلب أعلاه</div>
            </>
          ) : (
            <>
              <div style={{fontSize:60}}>🛰️</div>
              <div style={{fontWeight:700,color:C.p,fontSize:15}}>بانتظار إشارة موقع السائق</div>
              <div style={{fontSize:12,color:C.muted,textAlign:"center",maxWidth:260}}>السائق بدأ التوصيل — سيظهر على الخريطة خلال لحظات</div>
              <div style={{width:36,height:36,borderRadius:"50%",border:`3px solid ${C.s}25`,borderTop:`3px solid ${C.s}`,animation:"spin 0.9s linear infinite",marginTop:6}}/>
            </>
          )}
        </div>
      )}

      {/* معلومات السائق */}
      {driver && (
        <div style={{padding:"14px 16px"}}>
          <div style={{background:C.card,borderRadius:18,padding:14,boxShadow:"0 2px 8px rgba(26,15,60,0.06)",display:"flex",alignItems:"center",gap:12}}>
            {driver.avatar_url
              ? <img src={driver.avatar_url} style={{width:54,height:54,borderRadius:"50%",objectFit:"cover",border:`2.5px solid ${C.s}`}} alt="driver"/>
              : <div style={{width:54,height:54,borderRadius:"50%",background:`${C.s}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,color:C.s,fontWeight:800}}>{(driver.profiles?.name||"س")[0]}</div>
            }
            <div style={{flex:1}}>
              <div style={{fontWeight:700,fontSize:14,color:C.p}}>{driver.profiles?.name||"السائق"}</div>
              <div style={{fontSize:11,color:C.muted,marginTop:2}}>🚗 {driver.vehicle_model||"—"}{driver.plate_number?` • ${driver.plate_number}`:""}</div>
              {driver.profiles?.phone && <div style={{fontSize:12,color:C.s,marginTop:3,fontWeight:700,direction:"ltr",textAlign:"right"}}>📱 {driver.profiles.phone}</div>}
              <div style={{fontSize:11,color:C.muted,marginTop:2}}>⭐ {driver.rating||"—"}</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              <div style={{display:"flex",gap:6}}>
                {driver.profiles?.phone && (()=>{ const wa=String(driver.profiles.phone).replace(/\D/g,""); return (<>
                  <a href={`tel:${driver.profiles.phone}`}
                    style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,#10B981,#059669)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,textDecoration:"none",boxShadow:"0 4px 12px rgba(16,185,129,0.3)"}}>
                    📞
                  </a>
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"
                    style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,#25D366,#128C7E)`,display:"flex",alignItems:"center",justifyContent:"center",textDecoration:"none",boxShadow:"0 4px 12px rgba(37,211,102,0.3)"}}>
                    <svg width="21" height="21" viewBox="0 0 24 24" fill="#fff"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.738-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/></svg>
                  </a>
                </>); })()}
                {canChat && (
                  <button onClick={()=>{setChatOpen(true);setNewMsgAlert(false);}} style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,${C.p},${C.s})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,border:"none",cursor:"pointer",boxShadow:`0 4px 12px ${C.s}30`,position:"relative"}}>💬{newMsgAlert&&<span style={{position:"absolute",top:-4,right:-4,width:12,height:12,borderRadius:"50%",background:"#EF4444",border:`2px solid ${C.bg}`}}/>}</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* زر المحادثة مع السائق — يظهر دائماً إذا يوجد سائق */}
      {canChat && !driver && (
        <div style={{padding:"0 16px 12px"}}>
          <button onClick={()=>{setChatOpen(true);setNewMsgAlert(false);}}
            style={{width:"100%",background:`linear-gradient(135deg,${C.p},${C.s})`,color:"white",borderRadius:16,padding:"14px",fontSize:15,fontWeight:700,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:`0 6px 18px ${C.s}40`,position:"relative"}}>
            <span style={{fontSize:20}}>💬</span> محادثة مع السائق
            {newMsgAlert&&<span style={{position:"absolute",top:8,right:16,width:10,height:10,borderRadius:"50%",background:"#EF4444",border:`2px solid white`}}/>}
          </button>
        </div>
      )}

      {/* تفاصيل الطلب */}
      <div style={{padding:"0 16px"}}>
        <div style={{background:C.card,borderRadius:18,padding:16,boxShadow:"0 2px 8px rgba(26,15,60,0.06)",marginBottom:12}}>
          <div style={{fontWeight:700,fontSize:13,color:C.p,marginBottom:10}}>📍 عنوان التوصيل</div>
          <div style={{fontSize:13,color:C.p,lineHeight:1.7}}>{order.delivery_address||"—"}</div>
        </div>

        <div style={{background:C.card,borderRadius:18,padding:16,boxShadow:"0 2px 8px rgba(26,15,60,0.06)"}}>
          <div style={{fontWeight:700,fontSize:13,color:C.p,marginBottom:10}}>📦 المنتجات</div>
          {order.order_items?.map((it,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",fontSize:13,borderBottom:i<order.order_items.length-1?`1px solid ${C.border}`:"none"}}>
              <span>{it.product_emoji||"🥤"} {it.product_name} × {it.quantity}</span>
              <span style={{fontWeight:700,color:C.s}}>{it.subtotal?.toLocaleString("ar-SY")} ل.س</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",paddingTop:10,marginTop:6,borderTop:`2px solid ${C.border}`,fontWeight:800,fontSize:14,color:C.p}}>
            <span>الإجمالي</span>
            <span style={{color:"#10B981"}}>{order.total?.toLocaleString("ar-SY")} ل.س</span>
          </div>
        </div>
      </div>

      {/* دردشة مع السائق */}
      {newMsgAlert && !chatOpen && (
        <div onClick={()=>{setChatOpen(true);setNewMsgAlert(false);}}
          style={{position:"fixed",bottom:90,left:16,right:16,zIndex:200,background:`linear-gradient(135deg,${C.p},${C.s})`,borderRadius:18,padding:"14px 18px",display:"flex",alignItems:"center",gap:12,cursor:"pointer",boxShadow:`0 6px 24px ${C.s}50`}}>
          <div style={{width:42,height:42,borderRadius:"50%",background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>💬</div>
          <div style={{flex:1}}>
            <div style={{color:"white",fontWeight:800,fontSize:14}}>رسالة جديدة من السائق</div>
            <div style={{color:"rgba(255,255,255,0.7)",fontSize:12,marginTop:2}}>اضغط للرد</div>
          </div>
          <div style={{color:"white",fontSize:20}}>←</div>
        </div>
      )}
      {chatOpen && (
        <div style={{position:"fixed",inset:0,background:C.bg,zIndex:999,display:"flex",flexDirection:"column"}}>
          <div style={{background:`linear-gradient(140deg,#1B1A2E,#2A1730)`,padding:"20px 18px",display:"flex",alignItems:"center",gap:12,flexShrink:0}}>
            <button onClick={()=>setChatOpen(false)} style={{width:38,height:38,borderRadius:12,background:"rgba(255,255,255,0.12)",display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer"}}>
              <Ic n="back" size={18} color="white"/>
            </button>
            <div style={{flex:1,color:"white",fontWeight:800,fontSize:16}}>💬 دردشة مع السائق</div>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.55)"}}>{driver?.profiles?.name||"السائق"}</div>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"16px",display:"flex",flexDirection:"column",gap:10}}>
            {messages.length===0&&<div style={{textAlign:"center",color:C.muted,padding:40,fontSize:14}}>لا رسائل بعد — ابدأ المحادثة</div>}
            {messages.map((m,i)=>{
              const mine=m.sender_role==="customer";
              return (
                <div key={m.id||i} style={{display:"flex",justifyContent:mine?"flex-end":"flex-start"}}>
                  <div style={{maxWidth:"75%",background:mine?`linear-gradient(135deg,${C.s},${C.p})`:"white",color:mine?"white":C.p,borderRadius:mine?"18px 18px 4px 18px":"18px 18px 18px 4px",padding:"10px 14px",fontSize:14,boxShadow:"0 2px 8px rgba(0,0,0,0.08)"}}>
                    {m.text}
                    <div style={{fontSize:10,opacity:0.65,marginTop:4,textAlign:mine?"left":"right"}}>{new Date(m.created_at).toLocaleTimeString("ar-SY",{hour:"2-digit",minute:"2-digit"})}</div>
                  </div>
                </div>
              );
            })}
            <div ref={msgEndRef}/>
          </div>
          <div style={{padding:"12px 16px",background:"white",borderTop:`1px solid ${C.border}`,display:"flex",gap:10,alignItems:"center",flexShrink:0}}>
            <input value={msgText} onChange={e=>setMsgText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendMsg()} placeholder="اكتب رسالة..." style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:22,padding:"10px 16px",fontSize:14,color:C.p,outline:"none",direction:"rtl"}}/>
            <button onClick={sendMsg} disabled={!msgText.trim()||sendingMsg} style={{width:44,height:44,borderRadius:"50%",background:msgText.trim()?`linear-gradient(135deg,${C.s},${C.p})`:`${C.border}`,color:"white",border:"none",cursor:msgText.trim()?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>
              {sendingMsg?"⏳":"📤"}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

function OffersScreen({go}) {
  const [offers,setOffers]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{getActiveOffers().then(setOffers).catch(console.error).finally(()=>setLoading(false));},[]);
  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="العروض والخصومات 🎁" back="profile" go={go}/>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 20px"}}>
          {offers.map(o=>(
            <div key={o.id} style={{background:C.card,borderRadius:18,padding:18,marginBottom:12,border:`2px dashed ${C.s}`,position:"relative",overflow:"hidden"}}>
              <div style={{position:"absolute",top:-20,left:-20,width:80,height:80,borderRadius:"50%",background:`${C.s}10`}}/>
              <div style={{fontWeight:800,fontSize:18,color:C.p,letterSpacing:2,marginBottom:4}}>{o.code}</div>
              <div style={{fontSize:14,color:C.muted,marginBottom:8}}>{o.title}</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{background:`${C.s}15`,color:C.s,fontSize:12,fontWeight:700,borderRadius:10,padding:"4px 12px"}}>{o.discount_type==="percent"?`خصم ${o.discount_value}%`:o.discount_type==="fixed"?`خصم ${fp(o.discount_value)}`:"توصيل مجاني"}</span>
                <span style={{fontSize:11,color:C.muted}}>{o.max_uses-o.used_count} استخدام متبقي</span>
              </div>
            </div>
          ))}
          {offers.length===0&&<div style={{textAlign:"center",color:C.muted,padding:40}}>لا توجد عروض متاحة حالياً</div>}
        </div>
      )}
    </div>
  );
}

function SupportScreen({go,user}) {
  const [chat,setChat]=useState(null);
  const [msgs,setMsgs]=useState([]);
  const [msg,setMsg]=useState("");
  const [sending,setSending]=useState(false);
  const [loading,setLoading]=useState(true);
  const endRef=useRef(null);

  useEffect(()=>{
    if(!user?.id) return;
    (async()=>{
      try{
        const c=await getOrCreateSupportChat(user.id);
        setChat(c);
        const m=await getSupportMessages(c.id);
        setMsgs(m);
      }catch(e){console.error(e);}
      finally{setLoading(false);}
    })();
  },[user?.id]);

  useEffect(()=>{
    if(!chat?.id) return;
    const unsub=subscribeToSupportMessages(chat.id,(newMsg)=>{
      setMsgs(p=>{
        if(p.find(m=>m.id===newMsg.id)) return p;
        return [...p,newMsg];
      });
    });
    return ()=>unsub();
  },[chat?.id]);

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[msgs]);

  const send=async()=>{
    if(!msg.trim()||sending) return;
    const text=msg.trim();
    setMsg("");
    setSending(true);
    try{
      let c=chat;
      if(!c?.id){
        c=await getOrCreateSupportChat(user.id);
        setChat(c);
      }
      await sendSupportMessage({chatId:c.id,senderId:user.id,senderRole:"customer",text});
    }catch(e){console.error(e); setMsg(text);}
    finally{setSending(false);}
  };

  const fmt=d=>new Date(d).toLocaleTimeString("ar-SY",{hour:"2-digit",minute:"2-digit"});

  return (
    <div style={{background:C.bg,minHeight:844,display:"flex",flexDirection:"column"}}>
      <TopBar title="الدعم الفني 💬" back="profile" go={go}/>
      {/* header */}
      <div style={{background:`linear-gradient(135deg,#1B1A2E,#3E006A)`,padding:"14px 20px",display:"flex",alignItems:"center",gap:12}}>
        <div style={{width:42,height:42,borderRadius:14,background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>🎧</div>
        <div>
          <div style={{fontWeight:800,fontSize:14,color:"white"}}>فريق دعم مزاجيك</div>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.6)",marginTop:2}}>
            {chat?.status==="open" ? "🟢 متاح الآن" : "🔴 المحادثة مغلقة"}
          </div>
        </div>
      </div>

      {/* رسائل */}
      <div style={{flex:1,overflowY:"auto",padding:"16px 16px 8px"}}>
        {loading && <div style={{textAlign:"center",padding:40,color:C.muted}}>جارٍ التحميل...</div>}
        {!loading && msgs.length===0 && (
          <div style={{textAlign:"center",padding:40,color:C.muted}}>
            <div style={{fontSize:48,marginBottom:12}}>👋</div>
            <div style={{fontWeight:700,fontSize:15,color:C.p,marginBottom:8}}>أهلاً! كيف نقدر نساعدك؟</div>
            <div style={{fontSize:13}}>اكتب رسالتك وسيرد عليك فريقنا في أقرب وقت</div>
          </div>
        )}
        {msgs.map((m,i)=>{
          const isMe=m.sender_role==="customer";
          return (
            <div key={m.id||i} style={{display:"flex",justifyContent:isMe?"flex-end":"flex-start",marginBottom:10}}>
              {!isMe&&<div style={{width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,#3E006A,#C20899)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,marginLeft:8,flexShrink:0,alignSelf:"flex-end"}}>🎧</div>}
              <div style={{maxWidth:"75%"}}>
                <div style={{background:isMe?`linear-gradient(135deg,${C.s},#C20899)`:`${C.card}`,color:isMe?"white":C.p,
                  borderRadius:isMe?"18px 18px 4px 18px":"18px 18px 18px 4px",
                  padding:"10px 14px",fontSize:13,lineHeight:1.65,
                  boxShadow:"0 2px 8px rgba(0,0,0,0.08)"}}>
                  {m.text}
                </div>
                <div style={{fontSize:10,color:C.muted,marginTop:4,textAlign:isMe?"right":"left"}}>
                  {m.created_at?fmt(m.created_at):""}
                  {isMe&&" ✓✓"}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef}/>
      </div>

      {/* إدخال */}
      {chat?.status==="closed" ? (
        <div style={{padding:"14px 20px 28px",background:C.card,borderTop:`1px solid ${C.border}`,textAlign:"center",color:C.muted,fontSize:13}}>
          تم إغلاق هذه المحادثة من قِبَل الدعم الفني
        </div>
      ) : (
        <div style={{padding:"10px 16px 28px",background:C.card,borderTop:`1px solid ${C.border}`,display:"flex",gap:10,alignItems:"center"}}>
          <input value={msg} onChange={e=>setMsg(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()}
            placeholder="اكتب رسالتك..."
            style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:22,padding:"11px 16px",fontSize:13,color:C.p,outline:"none",direction:"rtl"}}/>
          <button onClick={send} disabled={!msg.trim()||sending}
            style={{width:46,height:46,borderRadius:"50%",background:msg.trim()?`linear-gradient(135deg,${C.s},#C20899)`:C.border,border:"none",cursor:msg.trim()?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"background 0.2s"}}>
            <Ic n="send" size={18} color="white"/>
          </button>
        </div>
      )}
    </div>
  );
}

function NotificationsScreen({go}) {
  return (
    <div style={{background:C.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="الإشعارات 🔔" back="home" go={go}/>
      <div style={{padding:20,textAlign:"center",color:C.muted,marginTop:40}}>
        <div style={{fontSize:48,marginBottom:12}}>🔔</div>
        <div>لا توجد إشعارات جديدة</div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// MAIN APP — مع منطق السائق المشغول الكامل
// ══════════════════════════════════════════════════════════════
function SplashAdOverlay({ad, onDone}) {
  const dur = ad?.duration_seconds || 4;
  const [remaining, setRemaining] = useState(dur);
  useEffect(() => {
    const t = setTimeout(onDone, dur * 1000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (remaining <= 0) return;
    const iv = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(iv);
  }, []);
  return (
    <div style={{position:"fixed",inset:0,zIndex:99999,background:"#000",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <img
        src={ad.image_url}
        alt="إعلان"
        style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}
        onError={e=>{e.target.style.display="none";}}
      />
      <button
        onClick={onDone}
        style={{
          position:"absolute",top:44,left:16,
          background:"rgba(0,0,0,0.55)",
          color:"#fff",border:"1.5px solid rgba(255,255,255,0.35)",
          borderRadius:22,padding:"7px 18px",
          fontSize:13,fontWeight:700,cursor:"pointer",
          backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",
          fontFamily:"'Cairo',sans-serif",letterSpacing:"0.3px",
          display:"flex",alignItems:"center",gap:6,
        }}
      >
        تخطي {remaining > 0 ? `(${remaining})` : ""}
      </button>
    </div>
  );
}

export default function MazajikApp() {
  const { user: authUser, loading: authLoading } = useAuth();
  const [screen,setScreen]=useState("splash");
  const screenRef = useRef("splash");
  const [cart,setCart]=useState(()=>{try{const s=localStorage.getItem("mzj_cart");return s?JSON.parse(s):[]}catch{return []}});
  const [sp,setSP]=useState(null);
  const [user,setUser]=useState(null);
  const [lastOrderId,setLastOrderId]=useState(()=>localStorage.getItem("mzj_last_order")||null);
  const [isGuest,setIsGuest]=useState(false);
  const [cartToast,setCartToast]=useState("");
  const [driverAcceptedToast,setDriverAcceptedToast]=useState(null);
  const [darkMode,setDarkMode]=useState(()=>localStorage.getItem("mzj_dark")==="1");
  const [notifEnabled,setNotifEnabled]=useState(()=>localStorage.getItem("mzj_notif")!=="0");
  const toggleDark=()=>setDarkMode(d=>{const n=!d;localStorage.setItem("mzj_dark",n?"1":"0");Object.assign(C,n?DC:LC);return n;});
  const toggleNotif=()=>setNotifEnabled(n=>{const v=!n;localStorage.setItem("mzj_notif",v?"1":"0");return v;});

  // 🔔 نظام الإشعارات
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [notifToast, setNotifToast] = useState(null);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  // ⭐ تقييم السائق — global
  const [ratingDeliveryId, setRatingDeliveryId] = useState(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStars, setRatingStars] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingDriverName, setRatingDriverName] = useState("");
  const notifToastTimerRef = useRef(null);
  // زر تتبع السائق العائم
  const [showTrackBtn, setShowTrackBtn] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // 🆕 منطق السائق المشغول
  const [busyWaiting, setBusyWaiting] = useState(false);
  const [queueMode, setQueueMode] = useState(false);
  const [approvalRequest, setApprovalRequest] = useState(null);
  const [approvalTimer, setApprovalTimer] = useState(60);
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const approvalTimerRef = useRef(null);
  const watchingOrderIdRef = useRef(null);

  // 📢 إعلان الترحيب
  const [splashAd, setSplashAd] = useState(null);
  const [showSplashAd, setShowSplashAd] = useState(false);
  const splashAdShown = useRef(false);

  useEffect(() => {
    getSplashAd().then(ad => { if (ad) setSplashAd(ad); }).catch(() => {});
  }, []);

  useEffect(()=>{
    try { localStorage.setItem("mzj_cart", JSON.stringify(cart)); } catch {}
  }, [cart]);

  // حفظ lastOrderId في localStorage
  useEffect(()=>{
    if(lastOrderId) localStorage.setItem("mzj_last_order",lastOrderId);
  },[lastOrderId]);

  // مراقبة حالة التوصيل → إظهار/إخفاء زر تتبع السائق
  useEffect(()=>{
    if(!lastOrderId||!user?.id||isGuest){setShowTrackBtn(false);return;}
    const activeStatuses=['assigned','heading_to_store','picked_up','on_the_way'];
    supabase.from('deliveries').select('status').eq('order_id',lastOrderId).maybeSingle()
      .then(({data})=>{ setShowTrackBtn(activeStatuses.includes(data?.status)); })
      .catch(()=>{});
    const ch=supabase.channel(`track-btn-${lastOrderId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'deliveries',filter:`order_id=eq.${lastOrderId}`},(payload)=>{
        const st=payload.new?.status;
        if(st==='delivered'||st==='cancelled'){
          setShowTrackBtn(false);
          localStorage.removeItem("mzj_last_order");
        } else if(activeStatuses.includes(st)){
          setShowTrackBtn(true);
        }
      }).subscribe();
    return()=>supabase.removeChannel(ch);
  },[lastOrderId,user?.id,isGuest]);

  useEffect(() => {
    if (screen !== "splash" && splashAd && !splashAdShown.current) {
      splashAdShown.current = true;
      setShowSplashAd(true);
    }
  }, [screen, splashAd]);

  const onGuestAction = () => go("guestlogin");

  useEffect(()=>{
    if(authLoading) return;
    if(authUser){
      // إنشاء profile تلقائي لمستخدمي Google الجدد
      if(authUser.app_metadata?.provider==="google"){
        supabase.from("profiles").select("id").eq("id",authUser.id).maybeSingle().then(({data:p})=>{
          if(!p){
            const meta=authUser.user_metadata||{};
            supabase.from("profiles").upsert({
              id:authUser.id,
              name:meta.full_name||meta.name||"مستخدم",
              role:"customer"
            }).catch(console.error);
          }
        }).catch(console.error);
      }
      setUser(authUser);
      // لا ننقل من splash — نتركها تنتهي وحدها وتقرر الوجهة
      if(screen === "login" || screen === "register") {
        setScreen("home");
      }
    } else {
      // لا توجد جلسة: مسح حالة المستخدم والتوجيه لتسجيل الدخول
      setUser(null);
      setIsGuest(false);
      const authScreens = ["splash","login","register","guestlogin"];
      if(!authScreens.includes(screen)){
        setScreen("login");
      }
    }
  },[authUser, authLoading]);

  // 🔔 تسجيل Push Notifications (FCM) - فقط على Android Native
  useEffect(() => {
    if (!authUser?.id) return;
    if (typeof window === "undefined") return;
    const Capacitor = window.Capacitor;
    if (!Capacitor?.isNativePlatform?.()) return; // فقط على الجوال

    const setupPush = async () => {
      try {
        const PushModule = PushNotifications || Capacitor.Plugins?.PushNotifications;
        if (!PushModule) {
          console.log("[PUSH] Plugin غير متاح");
          return;
        }

        // 1. طلب permission
        let perm = await PushModule.checkPermissions();
        if (perm.receive !== "granted") {
          perm = await PushModule.requestPermissions();
        }
        if (perm.receive !== "granted") {
          console.log("[PUSH] permission مرفوض");
          return;
        }

        // 2. أضف المستمعين قبل register() لضمان التقاط التوكن وحفظه
        PushModule.addListener("registration", async (info) => {
          const token = info.value;
          try {
            await supabase.from("profiles").update({
              fcm_token: token,
              fcm_updated_at: new Date().toISOString(),
            }).eq("id", authUser.id);
            console.log("[PUSH] ✅ Token محفوظ في DB");
          } catch (e) {
            console.error("[PUSH] فشل حفظ token:", e);
          }
        });

        // 4. الاستماع لأخطاء التسجيل
        PushModule.addListener("registrationError", (err) => {
          console.error("[PUSH] خطأ التسجيل:", err);
        });

        // 5. الاستماع لإشعار جاي (التطبيق مفتوح)
        PushModule.addListener("pushNotificationReceived", (notification) => {
          console.log("[PUSH] 📬 جاء إشعار:", notification.title);
          // الإشعار موجود في النظام أصلاً عبر Realtime - ما نعمل شي إضافي
        });

        // 6. الاستماع للضغط على إشعار
        PushModule.addListener("pushNotificationActionPerformed", (action) => {
          console.log("[PUSH] 👆 ضُغط:", action.notification);
          const data = action.notification?.data || {};
          if (data.link_type === "tracking" && data.link_value) {
            setLastOrderId(data.link_value);
            go("tracking");
          } else if (data.link_type === "order" && data.link_value) {
            setLastOrderId(data.link_value);
            go("orders");
          } else if (data.link_type === "offer") {
            go("offers");
          }
        });

        // 7. تسجيل بعد إضافة كل المستمعين → يضمن وصول التوكن وحفظه في كل تشغيل (يحل مشكلة التوكن القديم بعد التثبيت)
        await PushModule.register();
        console.log("[PUSH] register() نُفّذت");
      } catch (e) {
        console.error("[PUSH] setup failed:", e);
      }
    };

    setupPush();
  }, [authUser?.id]);

  // 🆕 الاستماع لتحديثات السائق المشغول (pending_approval)
  useEffect(() => {
    if (!user || isGuest || !lastOrderId) return;
    if (watchingOrderIdRef.current === lastOrderId) return;
    watchingOrderIdRef.current = lastOrderId;

    console.log('[CUSTOMER] 👀 Watching order:', lastOrderId);

    // افحص لو في approval pending أصلاً (في حال refresh)
    const checkExisting = async () => {
      try {
        const existing = await getPendingApprovalForOrder(lastOrderId);
        if (existing) {
          console.log('[CUSTOMER] ✅ Found pending approval:', existing);
          setApprovalRequest(existing);
          setApprovalTimer(60);
          setBusyWaiting(false);
        }
      } catch (e) { console.error(e); }
    };
    checkExisting();

    // اشترك للتحديثات
    const unsub = subscribeToCustomerApprovalRequest(lastOrderId, async (payload) => {
      console.log('[CUSTOMER] 📨 Approval request received:', payload.new);
      try {
        const approval = await getPendingApprovalForOrder(lastOrderId);
        if (approval) {
          setApprovalRequest(approval);
          setApprovalTimer(60);
          setBusyWaiting(false);
        }
      } catch (e) { console.error(e); }
    });

    // راقب حالة الطلب — سكّر النوافذ عند تغيير الحالة + أشعر العميل عند استلام السائق للطلب
    const unsubOrder = subscribeToOrder(lastOrderId, (payload) => {
      const st = payload.new?.status;
      if (st && st !== 'awaiting_driver_estimate') {
        setBusyWaiting(false);
        setApprovalRequest(null);
      }
      // إشعار محلي عندما يستلم السائق الطلب أو يكون في الطريق
      if (st === 'picked_up' || st === 'on_the_way') {
        const msg = st === 'picked_up' ? "السائق استلم طلبك وفي طريقه إليك 🛵" : "السائق اقترب منك! 🏁";
        const pickupNotif = {
          id:`pickup-${Date.now()}`, title: msg,
          body:"اضغط لتتبع السائق على الخريطة",
          link_type:"tracking", link_value: lastOrderId,
          is_read:false, created_at: new Date().toISOString(),
        };
        if (notifToastTimerRef.current) clearTimeout(notifToastTimerRef.current);
        setNotifToast(pickupNotif);
        notifToastTimerRef.current = setTimeout(()=>setNotifToast(null), 10000);
      }
    });

    return () => {
      unsub();
      unsubOrder();
      watchingOrderIdRef.current = null;
    };
  }, [user, isGuest, lastOrderId]);

  // ⏱ Timer للموافقة — تلقائياً يرفض بعد 60 ثانية
  useEffect(() => {
    if (!approvalRequest) return;
    approvalTimerRef.current = setInterval(() => {
      setApprovalTimer(t => {
        if (t <= 1) {
          clearInterval(approvalTimerRef.current);
          // ⏰ انتهى الوقت — رفض تلقائي
          if (lastOrderId) {
            customerRejectBusyDriver(lastOrderId).then(result => {
              setApprovalRequest(null);
              if (result?.queued) setQueueMode(true);
              else if (result?.is_busy) setBusyWaiting(true);
              else setApprovalRequest(null);
            }).catch(console.error);
          }
          return 60;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(approvalTimerRef.current);
  }, [approvalRequest, lastOrderId]);

  // 🆕 فحص دوري: طول ما في نافذة انتظار/موافقة مفتوحة، راقب حالة الطلب — لو تغيّرت (رفض السائق/إلغاء) سكّر النافذة
  useEffect(() => {
    if ((!busyWaiting && !approvalRequest) || !lastOrderId) return;
    const iv = setInterval(async () => {
      try {
        const { data } = await supabase.from('orders').select('status').eq('id', lastOrderId).maybeSingle();
        const st = data?.status;
        if (st && st !== 'awaiting_driver_estimate') {
          setBusyWaiting(false);
          setApprovalRequest(null);
        }
      } catch (e) { /* تجاهل */ }
    }, 3000);
    return () => clearInterval(iv);
  }, [busyWaiting, approvalRequest, lastOrderId]);

  // 🔕 تم توحيد التنبيهات: نظام الإشعارات (subscribeToMyNotifications) هو المصدر الوحيد
  //    لتفادي تكرار/تكرار البانر عند كل تحديث للتوصيل.

  // سجل التنقل — لزر الرجوع خطوة خطوة
  const screenHistoryRef = useRef([]);

  const go = (s) => {
    const current = screenRef.current;
    const authScreens = ["splash","login","register","guestlogin"];
    if (authScreens.includes(s)) {
      // الذهاب لشاشة تسجيل → نمسح السجل
      screenHistoryRef.current = [];
    } else if (current && !authScreens.includes(current) && current !== s) {
      // نضيف الشاشة الحالية للسجل (حد أقصى 20 خطوة)
      screenHistoryRef.current = [...screenHistoryRef.current, current].slice(-20);
    }
    setScreen(s);
  };

  // مزامنة screenRef مع screen الحالية
  useEffect(() => { screenRef.current = screen; }, [screen]);

  // معالج زر الرجوع في Android — خطوة خطوة عبر السجل
  useEffect(() => {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    let handle = null;
    let mounted = true;
    CapApp.addListener('backButton', () => {
      const history = screenHistoryRef.current;
      if (history.length > 0) {
        const prev = history[history.length - 1];
        screenHistoryRef.current = history.slice(0, -1);
        setScreen(prev);
      } else {
        // آخر صفحة في السجل — اسأل المستخدم قبل الخروج
        setShowExitConfirm(true);
      }
    }).then(h => { if (mounted) handle = h; else h.remove(); }).catch(() => {});
    return () => { mounted = false; handle?.remove?.(); };
  }, []);

  const addToCart = prod => {
    setCart(prev=>{
      const ex=prev.find(p=>p.id===prod.id);
      return ex?prev.map(p=>p.id===prod.id?{...p,qty:p.qty+1}:p):[...prev,{...prod,qty:1}];
    });
    setCartToast(`✓ تمت إضافة ${prod.name} للسلة`);
    setTimeout(()=>setCartToast(""),2000);
  };
  const removeFromCart = id => setCart(prev=>prev.filter(p=>p.id!==id));
  const clearCart = () => setCart([]);
  const cartTotal = cart.reduce((s,p)=>s+p.price*p.qty,0);
  const cartCount = cart.reduce((s,p)=>s+p.qty,0);

  const showNav = ["home","search","cart","orders","profile","offers"].includes(screen);

  // 🆕 معالجات الموافقة/الرفض
  const handleApproveBusy = async () => {
    if (!lastOrderId) return;
    setSubmittingApproval(true);
    try {
      await customerApproveBusyDriver(lastOrderId);
      clearInterval(approvalTimerRef.current);
      setApprovalRequest(null);
      setBusyWaiting(false);
      setDriverAcceptedToast("✅ تمت الموافقة — السائق سيصل قريباً");
      setTimeout(()=>setDriverAcceptedToast(null), 5000);
      go("home");
    } catch (e) {
      console.error(e);
      alert("⚠️ " + e.message);
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleRejectBusy = async () => {
    if (!lastOrderId) return;
    setSubmittingApproval(true);
    try {
      const result = await customerRejectBusyDriver(lastOrderId);
      clearInterval(approvalTimerRef.current);
      setApprovalRequest(null);

      if (result?.queued) {
        setQueueMode(true);
      } else if (result?.is_busy) {
        // سائق ثاني مشغول — انتظر تقديره
        setBusyWaiting(true);
      } else {
        // سائق فاضي — العملية ستكمل تلقائياً
        setBusyWaiting(false);
        setDriverAcceptedToast("🔍 وجدنا سائقاً متاحاً — في الطريق إليك");
        setTimeout(()=>setDriverAcceptedToast(null), 5000);
        go("home");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingApproval(false);
    }
  };

  // 🆕 callbacks من CheckoutScreen
  const handleBusyOrderCreated = (orderId) => {
    setLastOrderId(orderId);
    setBusyWaiting(true);
    // ما ننتقل — نخلي شاشة الانتظار تطلع فوق checkout
  };

  const handleQueueOrderCreated = (orderId) => {
    setLastOrderId(orderId);
    setQueueMode(true);
  };

  const handleCloseQueue = () => {
    setQueueMode(false);
    go("orders"); // ينتقل لطلباته
  };


  // 🔔 تحميل الإشعارات + Realtime
  useEffect(() => {
    if (!user?.id || isGuest) return;
    const loadNotifs = async () => {
      setLoadingNotifs(true);
      try {
        const [list, count] = await Promise.all([getMyNotifications(50), getUnreadNotificationCount()]);
        setNotifications(list || []);
        setUnreadCount(count || 0);
      } catch (e) { console.error("[NOTIF] load:", e); }
      finally { setLoadingNotifs(false); }
    };
    loadNotifs();
    const unsub = subscribeToMyNotifications(user.id, (newNotif) => {
      console.log("[NOTIF-RT] new:", newNotif?.title);
      setNotifications(prev => [newNotif, ...prev].slice(0, 100));
      setUnreadCount(prev => prev + 1);
      if (notifToastTimerRef.current) clearTimeout(notifToastTimerRef.current);
      setNotifToast(newNotif);
      notifToastTimerRef.current = setTimeout(() => setNotifToast(null), 6000);
    });
    return () => { unsub(); if (notifToastTimerRef.current) clearTimeout(notifToastTimerRef.current); };
  }, [user?.id, isGuest]);

  // ⭐ مراقبة تسليم الطلب — channel باسم منفصل لتجنب تعارض TrackingScreen
  useEffect(() => {
    if (!lastOrderId || !user?.id || isGuest) return;
    const channel = supabase.channel(`rating-watch-${lastOrderId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${lastOrderId}` }, (payload) => {
        const deliv = payload.new;
        if (!deliv || deliv.status !== 'delivered') return;
        if (localStorage.getItem(`mzj_rated_${deliv.id}`)) return;
        setRatingDeliveryId(deliv.id);
        setRatingStars(0); setRatingHover(0); setRatingComment(""); setRatingDriverName("");
        if (deliv.driver_id) {
          supabase.from('profiles').select('name').eq('id', deliv.driver_id).maybeSingle()
            .then(({ data: p }) => { if (p?.name) setRatingDriverName(p.name); })
            .catch(() => {});
        }
        setShowRatingModal(true);
      }).subscribe();
    return () => supabase.removeChannel(channel);
  }, [lastOrderId, user?.id, isGuest]);

  const handleNotifClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await markNotificationAsRead(notif.id);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (e) { console.error(e); }
    }
    setShowNotifDrawer(false);
    setNotifToast(null);
    if (notif.link_type === "order" || notif.link_type === "tracking") {
      if (notif.link_value) setLastOrderId(notif.link_value);
      go(notif.link_type === "tracking" ? "tracking" : "orders");
    } else if (notif.link_type === "offer") {
      go("offers");
    } else if (notif.link_type === "external" && notif.link_value) {
      window.open(notif.link_value, "_blank");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) { console.error(e); alert("فشل التعليم: " + e.message); }
  };

  const handleCleanupNotifs = async () => {
    try {
      await deleteReadNotifications();
      setNotifications(prev => prev.filter(n => !n.is_read));
    } catch (e) { console.error(e); }
  };


  if(authLoading && screen !== "splash") {
    return <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"100vh",background:C.bg}}><Spinner/></div>;
  }

  const SCREENS = {
    splash:        <SplashScreen go={()=>setScreen(authUser?"home":"login")}/>,
    login:         <LoginScreen go={go} onLogin={u=>{clearCart();setUser(u);setIsGuest(false);go("home");}} onGuest={()=>{setIsGuest(true);go("home");}}/>,
    register:      <RegisterScreen go={go} onLogin={u=>{clearCart();setUser(u);setIsGuest(false);go("home");}}/>,
    guestlogin:    <GuestLoginScreen go={go}/>,
    home:          <HomeScreen go={go} addToCart={addToCart} cartCount={cartCount} setSP={setSP} user={user} isGuest={isGuest} onGuestAction={onGuestAction} unreadCount={unreadCount} onBellClick={()=>isGuest?onGuestAction():setShowNotifDrawer(true)} darkMode={darkMode} onToggleDark={toggleDark}/>,
    search:        <SearchScreen go={go} addToCart={addToCart} setSP={setSP} isGuest={isGuest} onGuestAction={onGuestAction}/>,
    product:       <ProductScreen product={sp} go={go} addToCart={isGuest?()=>onGuestAction():addToCart}/>,
    cart:          isGuest?<GuestLoginScreen go={go}/>:<CartScreen cart={cart} go={go} removeFromCart={removeFromCart} cartTotal={cartTotal} setCart={setCart}/>,
    checkout:      isGuest?<GuestLoginScreen go={go}/>:<CheckoutScreen go={go} cart={cart} cartTotal={cartTotal} user={user} setLastOrderId={setLastOrderId} clearCart={clearCart} onOrderPlaced={(id)=>{setLastOrderId(id);go("home");}} onBusyOrderCreated={handleBusyOrderCreated} onQueueOrderCreated={handleQueueOrderCreated}/>,
    orders:        isGuest?<GuestLoginScreen go={go}/>:<OrdersScreen go={go} user={user} setLastOrderId={setLastOrderId}/>,
    tracking:      isGuest?<GuestLoginScreen go={go}/>:<TrackingScreen orderId={lastOrderId} go={go}/>,
    settings:      isGuest?<GuestLoginScreen go={go}/>:<SettingsScreen go={go} darkMode={darkMode} onToggleDark={toggleDark} notifEnabled={notifEnabled} onToggleNotif={toggleNotif}/>,
    profile:       isGuest?<GuestLoginScreen go={go}/>:<ProfileScreen go={go} user={user} darkMode={darkMode} onLogout={()=>{setUser(null);setIsGuest(false);go("login");}}/>,
    offers:        <OffersScreen go={go}/>,
    notifications: isGuest?<GuestLoginScreen go={go}/>:<NotificationsScreen go={go}/>,
    support:       isGuest?<GuestLoginScreen go={go}/>:<SupportScreen go={go} user={user}/>,
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes floatUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scaleIn { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }
        @keyframes bellPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
        button:active { transform: scale(0.97); }
        .mzj-press { transition: transform .12s ease; }
        .mzj-press:active { transform: scale(0.96); }
        html, body, #root { height: 100%; background: #C8BDE8; }
        .mzj-outer { background: #C8BDE8; }
        .mzj-shell { max-width: 100%; min-height: 100vh; }
        /* شاشة واسعة (متصفح ديسكتوب) فقط: إطار جميل */
        @media (min-width: 520px) {
          .mzj-outer { align-items: flex-start; padding: 20px 0; }
          .mzj-shell {
            max-width: 430px; min-width: 340px;
            height: 96vh; min-height: auto;
            border-radius: 46px; margin: 0 16px;
            box-shadow: 0 40px 100px rgba(26,15,60,0.4), 0 0 0 8px rgba(255,255,255,0.4);
          }
        }
        /* موبايل (APK): ملء الشاشة بالكامل، صفر إطار */
        @media (max-width: 519px) {
          .mzj-outer { background: #FAFAFB; padding: 0; }
          .mzj-shell { border-radius: 0; box-shadow: none; height: 100vh; }
        }
        /* ── Product card base (overridden per breakpoint) ── */
        .mzj-product-img { position: relative; overflow: hidden; }
        .mzj-product-content { display: flex; flex-direction: column; flex: 1; }
        .mzj-product-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .mzj-product-price { display: inline-block; }
        .mzj-product-grid { display: grid; grid-template-columns: 1fr 1fr; }
        .mzj-cat-grid { display: grid; grid-template-columns: 1fr 1fr; }
        /* ── شاشة كبيرة (400-430px) ── */
        @media (min-width: 400px) and (max-width: 519px) {
          .mzj-banner { height: 165px !important; }
          .mzj-product-img { height: 144px !important; }
          .mzj-product-name { font-size: 14.5px !important; }
          .mzj-product-price { font-size: 16px !important; }
          .mzj-product-grid { gap: 14px !important; }
          .mzj-cat-grid { gap: 16px !important; }
          .mzj-home-pad { padding: 18px 22px !important; }
          .mzj-topbar { padding: 17px 22px !important; }
          .mzj-section-title { font-size: 18px !important; }
          .mzj-banner-title { font-size: 22px !important; }
        }
        /* ── شاشات صغيرة (≤360px) ── */
        @media (max-width: 360px) {
          .mzj-otp-box { max-width: 58px !important; height: 58px !important; font-size: 24px !important; border-radius: 14px !important; }
          .mzj-otp-row { gap: 8px !important; }
          .mzj-auth-top { padding: 28px 18px 50px !important; }
          .mzj-auth-title { font-size: 20px !important; }
          .mzj-auth-sub { font-size: 12px !important; }
          .mzj-auth-logo { width: 82px !important; height: 82px !important; border-radius: 24px !important; }
          .mzj-auth-form { padding: 4px 16px 28px !important; }
          .mzj-home-pad { padding: 14px 14px !important; }
          .mzj-banner { height: 130px !important; }
          .mzj-banner-title { font-size: 16px !important; }
          .mzj-cat-title { font-size: 15px !important; }
          .mzj-section-title { font-size: 15px !important; }
          .mzj-topbar { padding: 13px 14px !important; }
          .mzj-topbar-title { font-size: 15px !important; }
          .mzj-nav-label { font-size: 9px !important; }
          .mzj-nav-icon { width: 38px !important; height: 38px !important; }
          .mzj-product-img { height: 108px !important; }
          .mzj-product-content { padding: 9px 10px 10px !important; }
          .mzj-product-name { font-size: 12px !important; }
          .mzj-product-desc { font-size: 10px !important; margin-bottom: 8px !important; }
          .mzj-product-price { font-size: 13px !important; }
          .mzj-product-grid { gap: 8px !important; }
          .mzj-cat-grid { gap: 10px !important; }
          .mzj-btn-main { padding: 13px !important; font-size: 14px !important; }
          .mzj-input { padding: 11px 13px !important; font-size: 13px !important; }
        }
        /* ── هواتف قديمة صغيرة جداً (≤320px) — تصغير كامل ── */
        @media (max-width: 320px) {
          .mzj-outer { overflow: hidden; }
          .mzj-shell {
            zoom: 0.87;
            width: calc(100% / 0.87) !important;
            min-height: calc(100vh / 0.87) !important;
          }
        }
        button { cursor: pointer; border: none; background: none; font-family: 'Cairo', sans-serif; }
        input, textarea { font-family: 'Cairo', sans-serif; }
        ::-webkit-scrollbar { display: none; }

        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fb1 { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-9px) scale(1.1)} }
        @keyframes fb2 { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes rotate { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideDown { from { opacity:0; transform:translateX(-50%) translateY(-20px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes bounceIn { 0% { opacity: 0; transform: scale(0.6); } 60% { opacity: 1; transform: scale(1.08); } 100% { transform: scale(1); } }
        @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes pulseUrgent { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes radarPulse { 0% { transform: scale(0.5); opacity: 0.6; } 100% { transform: scale(2); opacity: 0; } }
        @keyframes dotPulse { 0%, 80%, 100% { transform: scale(0.6); opacity: 0.3; } 40% { transform: scale(1.2); opacity: 1; } }
        @keyframes starPop { 0% { opacity: 0; transform: scale(0.3) rotate(-30deg); } 60% { opacity: 1; transform: scale(1.2) rotate(0deg); } 100% { transform: scale(1) rotate(0deg); } }
        @keyframes successScale { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes ringExpand { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }
        @keyframes checkDraw { to { stroke-dashoffset: 0; } }
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
      `}</style>
      <div className="mzj-outer" style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",minHeight:"100vh",display:"flex",justifyContent:"center",alignItems:"stretch",background:C.bg}}>
        <div className="mzj-shell" style={{width:"100%",background:C.bg,overflow:"hidden",display:"flex",flexDirection:"column",position:"relative"}}>

          {/* 📢 إعلان الترحيب */}
          {showSplashAd && splashAd && (
            <SplashAdOverlay ad={splashAd} onDone={() => setShowSplashAd(false)}/>
          )}

          {/* 🆕 Overlays — تطلع فوق كل شي */}
          {busyWaiting && <ContactingBusyDriverOverlay onCancel={async()=>{ try{ if(lastOrderId) await supabase.rpc('cancel_my_order',{p_order_id:lastOrderId}); }catch(e){console.error("[CANCEL]",e);} setBusyWaiting(false); go("home"); }}/>}
          {queueMode && <QueueModeOverlay onClose={handleCloseQueue}/>}
          {approvalRequest && (
            <BusyDriverApprovalModal
              approval={approvalRequest}
              timer={approvalTimer}
              onApprove={handleApproveBusy}
              onReject={handleRejectBusy}
              submitting={submittingApproval}
            />
          )}

          {/* نافذة تأكيد الخروج من التطبيق */}
          {showExitConfirm&&(
            <div style={{position:"absolute",inset:0,zIndex:99999,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,animation:"fadeIn 0.2s ease"}} onClick={()=>setShowExitConfirm(false)}>
              <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:24,padding:"28px 24px",width:"100%",maxWidth:320,boxShadow:"0 24px 60px rgba(0,0,0,0.4)",border:`1px solid ${C.border}`,animation:"scaleIn 0.2s ease"}}>
                <div style={{textAlign:"center",fontSize:44,marginBottom:12}}>👋</div>
                <div style={{textAlign:"center",fontWeight:900,fontSize:18,color:C.ink,marginBottom:8}}>هل تريد الخروج؟</div>
                <div style={{textAlign:"center",fontSize:13,color:C.muted,marginBottom:24,lineHeight:1.6}}>سيتم إغلاق تطبيق مزاجيك</div>
                <div style={{display:"flex",gap:10}}>
                  <button onClick={()=>setShowExitConfirm(false)} style={{flex:1,background:C.surface,color:C.ink,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                    لا، ابقَ
                  </button>
                  <button onClick={()=>{setShowExitConfirm(false);CapApp.minimizeApp();}} style={{flex:1,background:"linear-gradient(135deg,#EF4444,#DC2626)",color:"white",border:"none",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",boxShadow:"0 4px 14px rgba(239,68,68,0.4)"}}>
                    نعم، اخرج
                  </button>
                </div>
              </div>
            </div>
          )}

          {cartToast&&(<div style={{position:"absolute",top:60,left:"50%",transform:"translateX(-50%)",background:C.card,border:`2px solid ${C.success}`,borderRadius:14,padding:"10px 20px",fontSize:13,fontWeight:700,color:C.success,zIndex:9998,boxShadow:"0 8px 30px rgba(0,0,0,0.15)",whiteSpace:"nowrap",animation:"slideDown 0.3s ease"}}>{cartToast}</div>)}
          {driverAcceptedToast&&(<div style={{position:"absolute",top:16,left:"50%",transform:"translateX(-50%)",background:`linear-gradient(135deg,${C.success},#16A34A)`,borderRadius:16,padding:"12px 18px",fontSize:13,fontWeight:700,color:"white",zIndex:9998,boxShadow:"0 12px 40px rgba(34,197,94,0.4)",maxWidth:340,textAlign:"center",lineHeight:1.6,animation:"slideDown 0.4s ease",cursor:"pointer"}} onClick={()=>{setDriverAcceptedToast(null);go("orders");}}>{driverAcceptedToast}<div style={{fontSize:11,fontWeight:600,opacity:0.9,marginTop:4}}>اضغط للطلبات ←</div></div>)}

          <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>{SCREENS[screen]||SCREENS.home}</div>
          {showNav&&<BottomNav screen={screen} go={go} cartCount={cartCount}/>}
      <FloatingCart
        count={cartCount}
        total={cartTotal}
        onClick={() => isGuest ? onGuestAction() : go("cart")}
        visible={["home","search","product","category","offers"].includes(screen)}
      />
      {/* 🛵 زر تتبع السائق — يظهر فوق زر السلة عند وجود طلب نشط */}
      {showTrackBtn && screen!=="tracking" && !["splash","login","register","guestlogin"].includes(screen) && (
        <button onClick={()=>go("tracking")} className="mzj-press" style={{
          position:"absolute",
          bottom: (cartCount>0&&["home","search","product","category","offers"].includes(screen)) ? 156 : 98,
          left:16,
          zIndex:948,
          background:`linear-gradient(135deg,${C.a},${C.indigoDeep})`,
          color:"white",
          border:"none",
          borderRadius:22,
          padding:"10px 18px",
          fontSize:13,
          fontWeight:800,
          display:"flex",
          alignItems:"center",
          gap:8,
          boxShadow:`0 6px 20px ${C.a}50`,
          fontFamily:"inherit",
          animation:"slideUpFloat 0.4s cubic-bezier(0.34,1.4,0.64,1)",
          whiteSpace:"nowrap",
        }}>
          <span style={{fontSize:17}}>🛵</span> تتبع السائق
        </button>
      )}

      <NotificationDrawer
        open={showNotifDrawer}
        onClose={() => setShowNotifDrawer(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        onCleanup={handleCleanupNotifs}
        onNotifClick={handleNotifClick}
        loading={loadingNotifs}
      />

      <NotificationToast
        notification={notifToast}
        onClick={() => { if (notifToast) handleNotifClick(notifToast); }}
        onClose={() => setNotifToast(null)}
      />

      {/* ⭐ Modal تقييم السائق — يظهر من أي شاشة لما السائق يكتب تم التسليم */}
      {showRatingModal && (
        <div style={{position:"fixed",inset:0,zIndex:99995,display:"flex",flexDirection:"column",justifyContent:"flex-end"}}>
          <div onClick={()=>{localStorage.setItem(`mzj_rated_${ratingDeliveryId}`,"skip");setShowRatingModal(false);}} style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.6)",backdropFilter:"blur(5px)"}}/>
          <div style={{position:"relative",background:C.card,borderRadius:"28px 28px 0 0",padding:"28px 24px 44px",animation:"slideUp 0.35s ease"}}>
            <div style={{width:40,height:4,borderRadius:2,background:C.border,margin:"0 auto 24px"}}/>
            <div style={{textAlign:"center",marginBottom:22}}>
              <div style={{fontSize:56,marginBottom:10}}>⭐</div>
              <div style={{fontWeight:900,fontSize:20,color:C.p}}>كيف كانت تجربة التوصيل؟</div>
              {ratingDriverName&&<div style={{fontSize:14,color:C.muted,marginTop:6}}>السائق: <b style={{color:C.s}}>{ratingDriverName}</b></div>}
            </div>
            <div style={{display:"flex",justifyContent:"center",gap:8,marginBottom:16}}>
              {[1,2,3,4,5].map(s=>(
                <span key={s}
                  onClick={()=>setRatingStars(s)}
                  onMouseEnter={()=>setRatingHover(s)}
                  onMouseLeave={()=>setRatingHover(0)}
                  style={{fontSize:44,cursor:"pointer",transition:"transform 0.15s",
                    transform:(ratingHover||ratingStars)>=s?"scale(1.22)":"scale(1)",
                    filter:(ratingHover||ratingStars)>=s?"none":"grayscale(1) opacity(0.35)"}}>★</span>
              ))}
            </div>
            <div style={{textAlign:"center",fontSize:14,color:C.s,marginBottom:16,minHeight:20,fontWeight:700}}>
              {ratingStars===1?"تجربة سيئة جداً 😞":ratingStars===2?"دون المتوسط 😕":ratingStars===3?"مقبول 🙂":ratingStars===4?"جيد جداً 😊":ratingStars===5?"ممتاز! شكراً 🎉":"اضغط على نجمة"}
            </div>
            <textarea value={ratingComment} onChange={e=>setRatingComment(e.target.value)}
              placeholder="أضف تعليقاً (اختياري)..." rows={2}
              style={{width:"100%",background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"12px 14px",fontSize:13,color:C.p,outline:"none",resize:"none",fontFamily:"Cairo,sans-serif",marginBottom:14,direction:"rtl",boxSizing:"border-box"}}/>
            <button
              onClick={async()=>{
                if(!ratingStars||ratingSubmitting) return;
                setRatingSubmitting(true);
                try {
                  const {data:dv}=await supabase.from('deliveries').select('order_id,driver_id').eq('id',ratingDeliveryId).maybeSingle();
                  const {data:ord}=dv?.order_id?await supabase.from('orders').select('customer_id').eq('id',dv.order_id).maybeSingle():{data:null};
                  await submitDriverRating({
                    deliveryId:ratingDeliveryId,
                    orderId:dv?.order_id||null,
                    customerId:ord?.customer_id||user?.id,
                    driverId:dv?.driver_id||null,
                    rating:ratingStars,
                    comment:ratingComment.trim()||null,
                  });
                  localStorage.setItem(`mzj_rated_${ratingDeliveryId}`,"1");
                  setShowRatingModal(false);
                } catch(e){
                  if(e.message?.includes('unique')||e.code==='23505'){
                    localStorage.setItem(`mzj_rated_${ratingDeliveryId}`,"1");
                  }
                  setShowRatingModal(false);
                } finally { setRatingSubmitting(false); }
              }}
              disabled={!ratingStars||ratingSubmitting}
              style={{width:"100%",background:ratingStars?`linear-gradient(135deg,#C20899,${C.s})`:`${C.border}`,color:"white",borderRadius:16,padding:"14px",fontSize:15,fontWeight:800,border:"none",cursor:ratingStars?"pointer":"not-allowed",marginBottom:10,transition:"all 0.2s"}}>
              {ratingSubmitting?"جارٍ الإرسال...":"إرسال التقييم"}
            </button>
            <button onClick={()=>{localStorage.setItem(`mzj_rated_${ratingDeliveryId}`,"skip");setShowRatingModal(false);}}
              style={{width:"100%",background:"none",color:C.muted,fontSize:13,fontWeight:600,border:"none",cursor:"pointer",padding:"8px"}}>
              تخطي
            </button>
          </div>
        </div>
      )}
        </div>
      </div>
    </>
  );
}
