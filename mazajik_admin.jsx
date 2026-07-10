import { useState, useEffect, useRef, createContext, useContext } from "react";
import {
  supabase, signOut,
  getAdminStats, adminGetOrders, adminGetUsers, adminGetStores, adminGetDrivers,
  updateOrderStatus, adminToggleStore, acceptDelivery,
  getActiveOffers, createOffer,
  subscribeToAllOrders,
  useAuth,
  adminGetAllComplaints, adminRespondComplaint,
  adminGetScheduledOrders, adminUpdateScheduledOrder,
  adminUpdateStorePermissions, adminUpdateStoreRank,
  adminGetAllVipRewards, checkVipRewards,
  adminGetDriverWallets, adminAdjustDriverWallet,
  adminGetWalletHistory, adminUpdateDriverRate,
  adminGetAllBanners, adminCreateBanner, adminUpdateBanner,
  adminToggleBanner, adminDeleteBanner, adminUploadBannerImage,
  adminUploadCategoryImage,
  getCategories,
  adminGetSplashAds, adminCreateSplashAd, adminUpdateSplashAd,
  adminDeleteSplashAd, adminToggleSplashAd, adminUploadSplashImage, adminUploadSplashVideo,
  // 🔔 إشعارات Broadcast
  adminBroadcastNotification, adminGetBroadcastHistory,
} from "./mazajik_supabase";

const A = {
  p:"#1B1A2E", s:"#FA097F", a:"#C20899",
  bg:"#F4F3F7", card:"#FFFFFF", muted:"#9A98A6",
  border:"#EFEEF2", success:"#10B981", red:"#EF4444", blue:"#01A7F4",
  dark:"#0F0E18",
};
const fp = p => p?.toLocaleString("ar-SY") + " ل.س";
const fDate = d => d ? <span dir="ltr" style={{display:"inline-block",unicodeBidi:"isolate"}}>{new Date(d).toLocaleDateString("en-GB")}</span> : <span>—</span>;
const fDT   = d => d ? <span dir="ltr" style={{display:"inline-block",unicodeBidi:"isolate"}}>{new Date(d).toLocaleString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false})}</span> : <span>—</span>;
const STATUS_AR = {
  pending:"جديد", confirmed:"مؤكد", preparing:"تجهيز",
  picked_up:"مع السائق", on_the_way:"في الطريق",
  delivered:"مكتمل", cancelled:"ملغي",
};
const STATUS_COLOR = {
  pending:A.blue, confirmed:A.a, preparing:"#8B5CF6",
  picked_up:A.success, on_the_way:A.success,
  delivered:A.success, cancelled:A.red,
};
const ICONS = {
  home:"M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75",
  orders:"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  users:"M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  store:"M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z",
  chart:"M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  settings:"M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z",
  back:"M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18",
  x:"M6 18L18 6M6 6l12 12",
  check:"M4.5 12.75l6 6 9-13.5",
  bell:"M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
  logout:"M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9",
  car:"M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
  gift:"M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  plus:"M12 4.5v15m7.5-7.5h-15",
  star:"M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  wallet:"M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18-3a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3m18-3v3M3 9v3",
  photo:"M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z",
  crown:"M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  percent:"M9 14.25l6-6m4.5-.75a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 6a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z",
  alert:"M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z",
  tag:"M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z",
};


const Ic = ({n,size=20,color="currentColor"}) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n]}/></svg>);

const AdminSessionContext = createContext(null);
const useAdminSession = () => useContext(AdminSessionContext);

async function hashPassword(password) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,"0")).join("");
}

// Hook: detect mobile vs desktop screen
function useIsMobile(bp = 768) {
  const [m, setM] = useState(typeof window !== "undefined" ? window.innerWidth < bp : false);
  useEffect(() => {
    const r = () => setM(window.innerWidth < bp);
    window.addEventListener("resize", r);
    r();
    return () => window.removeEventListener("resize", r);
  }, [bp]);
  return m;
}

const ConfirmModal = ({msg,onConfirm,onCancel,confirmLabel="حذف",confirmColor="#EF4444"}) => (
  <div style={{position:"fixed",inset:0,background:"rgba(15,11,40,0.55)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:20}}>
    <div className="mz-modal-pop" style={{background:A.card,borderRadius:22,width:"min(400px,94vw)",boxShadow:"0 24px 80px rgba(0,0,0,0.22)",overflow:"hidden"}}>
      <div style={{background:`linear-gradient(135deg,${confirmColor}dd,${confirmColor})`,padding:"22px 24px",textAlign:"center"}}>
        <div style={{width:52,height:52,borderRadius:"50%",background:"rgba(255,255,255,0.18)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 10px",fontSize:26}}>⚠️</div>
        <div style={{color:"white",fontWeight:800,fontSize:17}}>تأكيد العملية</div>
      </div>
      <div style={{padding:"20px 24px"}}>
        <div style={{fontSize:13,color:A.muted,lineHeight:1.8,marginBottom:20,textAlign:"center"}}>{msg}</div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onCancel} className="mz-btn-ghost" style={{flex:1}}>إلغاء</button>
          <button onClick={onConfirm} style={{flex:1,background:`linear-gradient(135deg,${confirmColor},${confirmColor}cc)`,color:"white",borderRadius:12,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",fontFamily:"inherit",boxShadow:`0 4px 14px ${confirmColor}40`}}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  </div>
);
const Spinner = ({size=32}) => (
  <div style={{display:"flex",justifyContent:"center",alignItems:"center",padding:size>20?40:0}}>
    <div style={{width:size,height:size,borderRadius:"50%",border:`${size>20?3:2}px solid ${A.border}`,borderTop:`${size>20?3:2}px solid ${A.s}`,animation:"mzSpin 0.75s linear infinite"}}/>
  </div>
);
const Badge = ({label,color}) => (
  <span style={{background:`${color}18`,color,fontSize:11,fontWeight:700,borderRadius:8,padding:"3px 9px",whiteSpace:"nowrap",letterSpacing:"0.2px",display:"inline-flex",alignItems:"center"}}>{label}</span>
);
const Toggle = ({on,onChange}) => (
  <button onClick={()=>onChange(!on)} style={{width:46,height:26,borderRadius:13,background:on?A.success:"#D1D5DB",border:"none",cursor:"pointer",position:"relative",transition:"background 0.25s",padding:0,flexShrink:0,boxShadow:on?`0 2px 8px ${A.success}50`:"none"}}>
    <div style={{position:"absolute",top:3,right:on?3:undefined,left:on?undefined:3,width:20,height:20,borderRadius:"50%",background:"white",boxShadow:"0 1px 5px rgba(0,0,0,0.25)",transition:"all 0.25s"}}/>
  </button>
);
const TopBar = ({title,extra}) => (
  <div className="admin-topbar" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"15px 22px",background:A.card,borderBottom:`1px solid ${A.border}`,flexWrap:"wrap",gap:8,position:"sticky",top:0,zIndex:10,backdropFilter:"blur(12px)"}}>
    <span style={{fontWeight:800,fontSize:17,color:A.p}}>{title}</span>
    {extra||<div/>}
  </div>
);

const Toast = ({msg,color}) => msg ? (
  <div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:A.card,border:`2px solid ${color||A.success}`,borderRadius:16,padding:"14px 24px",fontSize:14,fontWeight:700,color:color||A.success,zIndex:9999,boxShadow:"0 8px 30px rgba(0,0,0,0.15)",display:"flex",alignItems:"center",gap:10,whiteSpace:"nowrap"}}>
    {msg}
  </div>
) : null;

const Sidebar = ({screen,go,stats,isMobile}) => {
  const session=useAdminSession();
  const doLogout=()=>{localStorage.removeItem("mz_admin_session");window.location.reload();};
  const baseItems=[{id:"dashboard",l:"الرئيسية",i:"home"},{id:"orders",l:"الطلبات",i:"orders",badge:stats?.pendingOrders},{id:"users",l:"المستخدمون",i:"users"},{id:"stores",l:"المتاجر",i:"store"},{id:"drivers",l:"السائقون",i:"car"},{id:"feedback",l:"التقييمات والشكاوي",i:"star"},{id:"wallets",l:"المحافظ",i:"wallet"},{id:"banners",l:"البانرات",i:"photo"},{id:"categories",l:"صور الأقسام",i:"tag"},{id:"splashads",l:"إعلان الترحيب",i:"bell"},{id:"broadcast",l:"الإشعارات",i:"bell"},{id:"scheduled",l:"مؤجلة",i:"orders"},{id:"vip",l:"VIP",i:"crown"},{id:"offers",l:"العروض",i:"percent"},{id:"reports",l:"التقارير",i:"chart"}];
  const items=session?.is_superadmin?[...baseItems,{id:"adminaccounts",l:"إدارة المسؤولين",i:"users"}]:baseItems;
  if(isMobile){
    // تمرير التبويب النشط ليكون مرئياً
    useEffect(()=>{
      const el=document.querySelector(`[data-tab-id="${screen}"]`);
      if(el) el.scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"});
    },[screen]);
    return (<div className="admin-mobile-nav" style={{position:"fixed",bottom:0,left:0,right:0,background:A.p,display:"flex",overflowX:"auto",overflowY:"hidden",zIndex:900,borderTop:"1px solid rgba(255,255,255,0.1)",WebkitOverflowScrolling:"touch",scrollbarWidth:"none"}}>
      {items.map(t=>{const act=screen===t.id;return(
        <button key={t.id} data-tab-id={t.id} onClick={()=>go(t.id)} style={{flex:"0 0 auto",minWidth:72,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,padding:"10px 10px",background:act?"rgba(250,9,127,0.28)":"transparent",border:"none",cursor:"pointer",position:"relative"}}>
          <Ic n={t.i} size={22} color={act?"#FA097F":"rgba(255,255,255,0.55)"}/>
          <span style={{fontSize:10,fontWeight:act?700:500,color:act?"#FA097F":"rgba(255,255,255,0.65)",whiteSpace:"nowrap"}}>{t.l}</span>
          {t.badge>0&&<span style={{position:"absolute",top:4,left:8,background:"#EF4444",color:"white",fontSize:9,fontWeight:800,borderRadius:8,padding:"1px 6px",minWidth:16,textAlign:"center"}}>{t.badge}</span>}
        </button>);})}
    </div>);
  }
  const baseNAV=[{id:"dashboard",l:"الرئيسية",i:"home"},{id:"orders",l:"الطلبات",i:"orders",badge:stats?.pendingOrders},{id:"users",l:"المستخدمون",i:"users"},{id:"stores",l:"المتاجر",i:"store"},{id:"drivers",l:"السائقون",i:"car"},{id:"feedback",l:"التقييمات والشكاوي",i:"star"},{id:"wallets",l:"المحافظ",i:"wallet"},{id:"banners",l:"البانرات",i:"photo"},{id:"categories",l:"صور الأقسام",i:"tag"},{id:"splashads",l:"إعلان الترحيب",i:"bell"},{id:"broadcast",l:"الإشعارات",i:"bell"},{id:"scheduled",l:"طلبات مؤجلة",i:"orders"},{id:"vip",l:"عملاء VIP",i:"crown"},{id:"offers",l:"العروض",i:"percent"},{id:"reports",l:"التقارير",i:"chart"}];
  const NAV=session?.is_superadmin?[...baseNAV,{id:"adminaccounts",l:"إدارة المسؤولين",i:"users"}]:baseNAV;
  return (
  <div style={{width:230,background:"linear-gradient(180deg,#0F0E18 0%,#1B1A2E 100%)",minHeight:"100vh",display:"flex",flexDirection:"column",flexShrink:0,boxShadow:"4px 0 24px rgba(0,0,0,0.25)"}}>
    <div style={{padding:"26px 22px 20px",borderBottom:"1px solid rgba(255,255,255,0.07)"}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <div style={{width:38,height:38,borderRadius:12,background:"linear-gradient(135deg,#FA097F,#C20899)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>🧃</div>
        <div>
          <div style={{fontSize:18,fontWeight:900,color:"#fff",letterSpacing:"-0.3px"}}>مزاجيك</div>
          <div style={{fontSize:11,color:"rgba(255,255,255,0.35)",marginTop:1}}>لوحة المسؤول</div>
        </div>
      </div>
    </div>
    <div style={{flex:1,padding:"10px 0",overflowY:"auto"}}>
      {NAV.map(t=>{
        const act=screen===t.id;
        return (<button key={t.id} onClick={()=>go(t.id)} style={{width:"100%",display:"flex",alignItems:"center",gap:11,padding:"11px 18px",background:act?"rgba(250,9,127,0.13)":"transparent",cursor:"pointer",border:"none",borderRight:act?"3px solid #FA097F":"3px solid transparent",transition:"all .15s"}}>
          <div style={{width:32,height:32,borderRadius:9,background:act?"rgba(250,9,127,0.18)":"rgba(255,255,255,0.05)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            <Ic n={t.i} size={16} color={act?"#FA097F":"rgba(255,255,255,0.38)"}/>
          </div>
          <span style={{fontSize:13,fontWeight:act?700:400,color:act?"#FA097F":"rgba(255,255,255,0.45)",flex:1,textAlign:"right"}}>{t.l}</span>
          {t.badge>0&&<span style={{background:"#EF4444",color:"white",fontSize:10,fontWeight:800,borderRadius:10,padding:"2px 7px",flexShrink:0}}>{t.badge}</span>}
        </button>);
      })}
    </div>
    <div style={{padding:"14px 18px",borderTop:"1px solid rgba(255,255,255,0.07)",display:"flex",flexDirection:"column",gap:8}}>
      <div style={{fontSize:11,color:"rgba(255,255,255,0.25)",textAlign:"center",marginBottom:2}}>{session?.display_name||session?.username}</div>
      <button onClick={doLogout} style={{display:"flex",alignItems:"center",gap:9,color:"rgba(255,255,255,0.35)",fontSize:13,cursor:"pointer",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"9px 14px",width:"100%"}}>
        <Ic n="logout" size={15} color="rgba(255,255,255,0.35)"/>تسجيل الخروج
      </button>
    </div>
  </div>
);
};
function AdminLogin({onLogin}) {
  const [username,setUsername]=useState("");
  const [pass,setPass]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const login=async()=>{
    if(!username.trim()||!pass.trim()){setError("أدخل اسم المستخدم وكلمة المرور");return;}
    setLoading(true);setError("");
    try{
      const hash=await hashPassword(pass);
      const {data,error:e}=await supabase.rpc("admin_login",{p_username:username.trim(),p_password_hash:hash});
      if(e)throw e;
      if(!data)throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة");
      localStorage.setItem("mz_admin_session",JSON.stringify(data));
      onLogin(data);
    }catch(e){setError(e.message);}
    finally{setLoading(false);}
  };
  const INP={width:"100%",background:"rgba(255,255,255,0.07)",border:"1.5px solid rgba(255,255,255,0.12)",borderRadius:14,padding:"13px 16px",fontSize:14,color:"#fff",outline:"none",fontFamily:"'Cairo',sans-serif"};
  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(160deg,#0F0E18 0%,#1B1A2E 55%,#0F0E18 100%)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Cairo',sans-serif",direction:"rtl",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:"-12%",right:"-8%",width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(250,9,127,0.13),transparent 68%)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:"-12%",left:"-8%",width:500,height:500,borderRadius:"50%",background:"radial-gradient(circle,rgba(0,194,255,0.11),transparent 68%)",pointerEvents:"none"}}/>
      <div style={{background:"rgba(255,255,255,0.045)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",border:"1px solid rgba(255,255,255,0.09)",borderRadius:28,padding:"44px 40px",width:"min(420px,92vw)",boxShadow:"0 40px 80px rgba(0,0,0,0.45)",position:"relative",zIndex:1}}>
        <div style={{textAlign:"center",marginBottom:36}}>
          <div style={{width:72,height:72,borderRadius:22,background:"linear-gradient(135deg,#FA097F,#C20899)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,margin:"0 auto 16px",boxShadow:"0 8px 32px rgba(250,9,127,0.38)"}}>🧃</div>
          <div style={{fontSize:26,fontWeight:900,color:"#fff",letterSpacing:"-0.3px"}}>مزاجيك</div>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.38)",marginTop:5}}>لوحة تحكم المسؤول</div>
        </div>
        {error&&<div style={{background:"rgba(239,68,68,0.13)",border:"1px solid rgba(239,68,68,0.28)",borderRadius:12,padding:"12px 16px",color:"#FCA5A5",fontSize:13,marginBottom:22,display:"flex",alignItems:"center",gap:8}}>⚠️ {error}</div>}
        <div style={{marginBottom:18}}>
          <label style={{fontSize:11.5,fontWeight:700,color:"rgba(255,255,255,0.45)",display:"block",marginBottom:8,letterSpacing:"0.6px",textTransform:"uppercase"}}>اسم المستخدم</label>
          <input value={username} onChange={e=>setUsername(e.target.value)} type="text" placeholder="admin" style={{...INP,direction:"ltr"}} autoComplete="username"/>
        </div>
        <div style={{marginBottom:30}}>
          <label style={{fontSize:11.5,fontWeight:700,color:"rgba(255,255,255,0.45)",display:"block",marginBottom:8,letterSpacing:"0.6px",textTransform:"uppercase"}}>كلمة المرور</label>
          <input value={pass} onChange={e=>setPass(e.target.value)} type="password" placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&login()} style={{...INP,direction:"ltr"}} autoComplete="current-password"/>
        </div>
        <button onClick={login} disabled={loading} style={{width:"100%",background:loading?"rgba(255,255,255,0.08)":"linear-gradient(135deg,#FA097F 0%,#C20899 60%,#C20899 100%)",color:"white",borderRadius:16,padding:"15px",fontSize:15,fontWeight:800,border:"none",cursor:loading?"not-allowed":"pointer",boxShadow:loading?"none":"0 8px 32px rgba(250,9,127,0.35)",letterSpacing:"0.3px",opacity:loading?0.7:1,transition:"all .2s"}}>
          {loading?"⏳ جاري الدخول...":"دخول للوحة التحكم ←"}
        </button>
        <div style={{textAlign:"center",marginTop:24,fontSize:11.5,color:"rgba(255,255,255,0.2)"}}>مزاجيك © {new Date().getFullYear()}</div>
      </div>
    </div>
  );
}

function DashboardScreen({stats,loading,newOrders}) {
  if(loading)return <Spinner/>;
  const kpis=[
    {val:stats?.todayOrders||0,lbl:"طلبات اليوم",c:A.s,icon:"📦"},
    {val:fp(stats?.todayRevenue||0),lbl:"إيرادات اليوم",c:A.success,icon:"💰"},
    {val:stats?.pendingOrders||0,lbl:"طلبات معلقة",c:A.red,icon:"⏳"},
    {val:stats?.totalCustomers||0,lbl:"عملاء مسجلون",c:A.blue,icon:"👥"},
    {val:stats?.totalStores||0,lbl:"متاجر شريكة",c:"#8B5CF6",icon:"🏪"},
    {val:`${stats?.availableDrivers||0}/${stats?.totalDrivers||0}`,lbl:"سائقون متاحون",c:A.success,icon:"🛵"},
    {val:fp(stats?.totalRevenue||0),lbl:"إجمالي الإيرادات",c:A.s,icon:"📊"},
    {val:stats?.totalOrders||0,lbl:"إجمالي الطلبات",c:A.p,icon:"🧾"},
  ];
  return (
    <div>
      <TopBar title="لوحة التحكم الرئيسية"/>
      <div style={{padding:"20px 24px"}}>
        {newOrders.length>0&&(<div style={{background:`${A.red}10`,border:`1.5px solid ${A.red}40`,borderRadius:16,padding:"12px 18px",marginBottom:20,display:"flex",alignItems:"center",gap:12}}><div style={{fontSize:24}}>🔔</div><div><div style={{fontWeight:700,color:A.red}}>{newOrders.length} طلب جديد يحتاج مراجعة</div><div style={{fontSize:12,color:A.muted,marginTop:2}}>انتقل لصفحة الطلبات لمتابعتها</div></div></div>)}
        <div className="admin-stats-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:14,marginBottom:24}}>
          {kpis.map((k,i)=>(<div key={i} style={{background:A.card,borderRadius:18,padding:"18px 18px 16px",boxShadow:"0 2px 10px rgba(26,11,46,0.07)",position:"relative",overflow:"hidden"}}>
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:10}}>
              <div style={{width:46,height:46,borderRadius:14,background:`${k.c}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>{k.icon}</div>
              <div style={{textAlign:"left"}}>
                <div style={{fontSize:20,fontWeight:900,color:A.p,lineHeight:1}}>{k.val}</div>
              </div>
            </div>
            <div style={{fontSize:12,fontWeight:600,color:A.muted}}>{k.lbl}</div>
            <div style={{position:"absolute",bottom:0,left:0,right:0,height:3,background:`linear-gradient(90deg,${k.c},${k.c}55)`}}/>
          </div>))}
        </div>
        <div style={{background:A.card,borderRadius:18,padding:20,boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}}>
          <div style={{fontWeight:700,fontSize:16,color:A.p,marginBottom:14}}>حالة المنصة</div>
          {[{l:"المتاجر المفتوحة",val:`${stats?.openStores||0} / ${stats?.totalStores||0}`,c:A.success},{l:"السائقون المتاحون",val:`${stats?.availableDrivers||0} / ${stats?.totalDrivers||0}`,c:A.success},{l:"الطلبات المعلقة",val:stats?.pendingOrders||0,c:stats?.pendingOrders>5?A.red:A.a}].map((s,i)=>(<div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:i<2?`1px solid ${A.border}`:"none"}}><span style={{fontSize:14,color:A.muted}}>{s.l}</span><span style={{fontWeight:700,fontSize:15,color:s.c}}>{s.val}</span></div>))}
        </div>
      </div>
    </div>
  );
}

function calcDist(lat1,lng1,lat2,lng2){
  if(!lat1||!lng1||!lat2||!lng2)return null;
  const R=6371,dLat=(lat2-lat1)*Math.PI/180,dLng=(lng2-lng1)*Math.PI/180;
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return(R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))).toFixed(1);
}

function AssignDriverModal({order,onClose,onAssign}){
  const [drivers,setDrivers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [assigning,setAssigning]=useState(null);
  useEffect(()=>{
    adminGetDrivers().then(list=>{
      const available=list.filter(d=>d.is_available&&d.is_active);
      const withDist=available.map(d=>({...d,dist:calcDist(d.current_lat,d.current_lng,order.delivery_lat,order.delivery_lng)}));
      withDist.sort((a,b)=>{if(!a.dist&&!b.dist)return 0;if(!a.dist)return 1;if(!b.dist)return -1;return parseFloat(a.dist)-parseFloat(b.dist);});
      setDrivers(withDist);
    }).catch(console.error).finally(()=>setLoading(false));
  },[]);
  const assign=async(driver)=>{
    setAssigning(driver.id);
    try{await onAssign(order.id,driver.id,Math.floor(order.total*0.15));onClose();}
    catch(e){console.error(e.message);setAssigning(null);}
  };
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}}>
      <div style={{background:A.card,borderRadius:20,padding:24,width:"min(480px,94vw)",maxHeight:"80vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div><div style={{fontWeight:800,fontSize:16,color:A.p}}>تعيين سائق للطلب</div><div style={{fontSize:12,color:A.muted,marginTop:2}}>{order.order_number} • {order.delivery_address}</div></div>
          <button onClick={onClose} style={{width:32,height:32,borderRadius:"50%",background:A.bg,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",border:"none"}}><Ic n="x" size={16} color={A.muted}/></button>
        </div>
        {loading?<Spinner/>:drivers.length===0?(
          <div style={{textAlign:"center",padding:30,color:A.muted}}><div style={{fontSize:40,marginBottom:8}}>🛵</div><div>لا يوجد سائقون متاحون الآن</div></div>
        ):(
          <>
            <div style={{fontSize:12,color:A.muted,marginBottom:12,background:`${A.s}10`,padding:"6px 12px",borderRadius:8}}>🟢 {drivers.length} سائق متاح — مرتبون حسب القرب</div>
            {drivers.map((d,i)=>(
              <div key={d.id} style={{display:"flex",alignItems:"center",gap:12,padding:"12px",borderRadius:14,border:`1.5px solid ${i===0?A.s:A.border}`,marginBottom:10,background:i===0?`${A.s}05`:A.card,position:"relative"}}>
                {i===0&&<div style={{position:"absolute",top:-8,right:12,background:A.s,color:"white",fontSize:10,fontWeight:700,borderRadius:10,padding:"2px 10px"}}>الأقرب 🏆</div>}
                {d.avatar_url
                  ?<img src={d.avatar_url} style={{width:48,height:48,borderRadius:"50%",objectFit:"cover",border:`2px solid ${A.a}`,flexShrink:0}} alt="avatar"/>
                  :<div style={{width:48,height:48,borderRadius:"50%",background:`${A.a}20`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:20,color:A.a,flexShrink:0}}>{(d.profiles?.name||"س")[0]}</div>
                }
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14,color:A.p}}>{d.profiles?.name||"سائق"}</div>
                  <div style={{fontSize:11,color:A.muted,marginTop:2}}>🚗 {d.vehicle_model||"—"} • {d.plate_number||"—"}</div>
                  <div style={{display:"flex",gap:10,marginTop:4}}>
                    <span style={{fontSize:11,color:A.success}}>⭐ {d.total_orders>0?(d.rating||5.0):"جديد"}</span>
                    <span style={{fontSize:11,color:A.muted}}>📦 {d.total_orders||0} طلب</span>
                    {d.dist?<span style={{fontSize:11,color:A.s,fontWeight:700}}>📍 {d.dist} كم</span>:<span style={{fontSize:11,color:A.muted}}>📍 موقع غير محدد</span>}
                  </div>
                </div>
                <button onClick={()=>assign(d)} disabled={assigning===d.id} style={{background:i===0?A.s:A.p,color:"white",borderRadius:10,padding:"8px 16px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer",opacity:assigning===d.id?0.6:1,flexShrink:0}}>
                  {assigning===d.id?"جارٍ...":"تعيين"}
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function OrderDetailsModal({order,onClose,onAccept,onReject,onAssign}){
  const [alternatives,setAlternatives]=useState({});
  const [loadingAlts,setLoadingAlts]=useState(false);
  const [availableStores,setAvailableStores]=useState([]);
  const [selectedStoreId,setSelectedStoreId]=useState(order.store_id||null);

  const calcDist=(lat1,lng1,lat2,lng2)=>{
    if(!lat1||!lng1||!lat2||!lng2)return null;
    const R=6371,dLat=(lat2-lat1)*Math.PI/180,dLng=(lng2-lng1)*Math.PI/180;
    const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
    return(R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))).toFixed(1);
  };

  useEffect(()=>{
    const checkStock=async()=>{
      const outOfStock=order.order_items?.filter(i=>i.stock!==undefined&&i.stock<i.quantity)||[];
      if(outOfStock.length===0)return;
      setLoadingAlts(true);
      const alts={};
      for(const item of outOfStock){
        const {data}=await supabase.from("products")
          .select("id,name,emoji,price,stock,size")
          .eq("store_id",order.store_id)
          .eq("category_id",item.category_id)
          .eq("is_active",true).gt("stock",0).neq("id",item.product_id).limit(2);
        if(data?.length>0) alts[item.product_id]=data;
      }
      setAlternatives(alts);
      setLoadingAlts(false);
    };
    checkStock();

    const loadStores=async()=>{
      const {data}=await supabase.from("stores")
        .select("id,name,location,lat,lng,phone").eq("is_open",true).eq("is_active",true);
      if(data){
        const withDist=data.map(s=>({...s,dist:calcDist(s.lat,s.lng,order.delivery_lat,order.delivery_lng)}));
        withDist.sort((a,b)=>{if(!a.dist&&!b.dist)return 0;if(!a.dist)return 1;if(!b.dist)return -1;return parseFloat(a.dist)-parseFloat(b.dist);});
        setAvailableStores(withDist);
        if(withDist.length>0&&!selectedStoreId) setSelectedStoreId(withDist[0].id);
      }
    };
    loadStores();
  },[order]);

  const hasOutOfStock=order.order_items?.some(i=>i.stock!==undefined&&i.stock<i.quantity);

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
      <div style={{background:A.card,borderRadius:20,width:"min(580px,94vw)",maxHeight:"88vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
        <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"flex-start",position:"sticky",top:0,background:A.card,zIndex:1}}>
          <div>
            <div style={{fontWeight:800,fontSize:17,color:A.p}}>تفاصيل الطلب {order.order_number}</div>
            <div style={{fontSize:12,color:A.muted,marginTop:3}}>{fDT(order.created_at)}</div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <Badge label={STATUS_AR[order.status]||order.status} color={STATUS_COLOR[order.status]||A.muted}/>
            <button onClick={onClose} style={{width:30,height:30,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="x" size={14} color={A.muted}/></button>
          </div>
        </div>

        <div style={{padding:"16px 24px",display:"flex",flexDirection:"column",gap:14}}>
          <div style={{background:A.bg,borderRadius:14,padding:"12px 16px"}}>
            <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:8}}>👤 بيانات العميل</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,fontSize:13}}>
              <div><span style={{color:A.muted}}>الاسم: </span><span style={{fontWeight:600,color:A.p}}>{order.profiles?.name||"—"}</span></div>
              <div><span style={{color:A.muted}}>الهاتف: </span><span style={{fontWeight:600,color:A.p}}>{order.profiles?.phone||"—"}</span></div>
              <div style={{gridColumn:"span 2"}}><span style={{color:A.muted}}>📍 عنوان التوصيل: </span><span style={{fontWeight:600,color:A.p}}>{order.delivery_address||"—"}</span></div>
            </div>
          </div>

          <div style={{background:A.bg,borderRadius:14,padding:"12px 16px"}}>
            <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>🏪 اختيار المتجر — مرتب حسب القرب</div>
            {availableStores.length===0?(
              <div style={{fontSize:12,color:A.red,fontWeight:600,background:"#FEE2E2",padding:"8px 12px",borderRadius:8}}>⚠️ لا توجد متاجر مفتوحة حالياً</div>
            ):(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {availableStores.map((s,i)=>(
                  <div key={s.id} onClick={()=>setSelectedStoreId(s.id)}
                    style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:12,border:`2px solid ${selectedStoreId===s.id?A.s:A.border}`,background:selectedStoreId===s.id?`${A.s}08`:A.card,cursor:"pointer",transition:"all 0.15s"}}>
                    <div style={{width:34,height:34,borderRadius:10,background:i===0?`${A.s}20`:`${A.p}10`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>🏪</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontWeight:700,fontSize:13,color:A.p,display:"flex",alignItems:"center",gap:6}}>
                        {s.name}
                        {i===0&&<span style={{background:A.s,color:"white",fontSize:9,fontWeight:700,borderRadius:6,padding:"1px 6px"}}>الأقرب</span>}
                      </div>
                      <div style={{fontSize:11,color:A.muted,marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>📍 {s.location||"—"}</div>
                      {s.phone&&<div style={{fontSize:11,color:A.muted}}>📞 {s.phone}</div>}
                    </div>
                    <div style={{textAlign:"center",flexShrink:0}}>
                      {s.dist?<div style={{fontSize:13,fontWeight:800,color:A.s}}>{s.dist} كم</div>:<div style={{fontSize:11,color:A.muted}}>—</div>}
                      <div style={{width:18,height:18,borderRadius:"50%",background:selectedStoreId===s.id?A.s:A.border,display:"flex",alignItems:"center",justifyContent:"center",margin:"4px auto 0",transition:"all 0.15s"}}>
                        {selectedStoreId===s.id&&<Ic n="check" size={11} color="white"/>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{background:A.bg,borderRadius:14,padding:"12px 16px"}}>
            <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>📦 المنتجات المطلوبة</div>
            {order.order_items?.map((item,i)=>{
              const outOfStock=item.stock!==undefined&&item.stock<item.quantity;
              const alts=alternatives[item.product_id]||[];
              return(
                <div key={i} style={{marginBottom:10}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 12px",background:outOfStock?"#FEF2F2":A.card,borderRadius:10,border:`1px solid ${outOfStock?A.red:A.border}`}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:22}}>{item.product_emoji||"🥤"}</span>
                      <div>
                        <div style={{fontWeight:700,fontSize:13,color:A.p}}>{item.product_name}</div>
                        <div style={{fontSize:11,color:A.muted,marginTop:2}}>
                          الكمية: <strong>{item.quantity}</strong>
                          {item.stock!==undefined&&<span style={{marginRight:8,color:outOfStock?A.red:A.success}}> • المخزون: {item.stock}</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{textAlign:"left"}}>
                      <div style={{fontWeight:800,fontSize:13,color:A.success}}>{fp(item.subtotal)}</div>
                      {outOfStock&&<div style={{fontSize:10,color:A.red,fontWeight:700,marginTop:2}}>⚠️ غير متوفر</div>}
                    </div>
                  </div>

                  {outOfStock&&alts.length>0&&(
                    <div style={{marginTop:6,padding:"8px 12px",background:"#FFF7ED",borderRadius:10,border:`1px solid ${A.a}40`}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#C20899",marginBottom:6}}>💡 بدائل متاحة:</div>
                      {alts.map(alt=>(
                        <div key={alt.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12,marginBottom:4}}>
                          <span>{alt.emoji} {alt.name} {alt.size&&`(${alt.size})`}</span>
                          <span style={{color:A.success,fontWeight:700}}>{fp(alt.price)} • مخزون: {alt.stock}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {outOfStock&&alts.length===0&&!loadingAlts&&(
                    <div style={{marginTop:6,padding:"6px 12px",background:"#FEF2F2",borderRadius:10,fontSize:11,color:A.red}}>⚠️ لا توجد بدائل متاحة لهذا المنتج</div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{background:A.bg,borderRadius:14,padding:"12px 16px"}}>
            <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>💰 ملخص الفاتورة</div>
            {[
              {l:"المجموع الفرعي",v:fp(order.subtotal||order.total)},
              {l:"رسوم التوصيل",v:fp(order.delivery_fee||2000)},
              {l:"الخصم",v:order.discount?`- ${fp(order.discount)}`:"—"},
              {l:"طريقة الدفع",v:order.payment_method==="cash"?"💵 نقداً":order.payment_method==="card"?"💳 بطاقة":"👛 محفظة"},
            ].map((r,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:13,padding:"5px 0",borderBottom:i<3?`1px solid ${A.border}`:"none"}}>
                <span style={{color:A.muted}}>{r.l}</span>
                <span style={{fontWeight:600,color:A.p}}>{r.v}</span>
              </div>
            ))}
            <div style={{display:"flex",justifyContent:"space-between",fontSize:15,fontWeight:800,color:A.p,marginTop:8}}>
              <span>الإجمالي</span>
              <span style={{color:A.success}}>{fp(order.total)}</span>
            </div>
          </div>

          {hasOutOfStock&&(
            <div style={{background:"#FEF2F2",border:`1.5px solid ${A.red}`,borderRadius:14,padding:"12px 16px",display:"flex",gap:10,alignItems:"flex-start"}}>
              <span style={{fontSize:20}}>⚠️</span>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:A.red}}>تنبيه: بعض المنتجات غير متوفرة</div>
                <div style={{fontSize:12,color:A.red,marginTop:3,opacity:0.8}}>يُنصح بالتواصل مع العميل قبل القبول أو رفض الطلب وإشعاره بالبدائل المتاحة</div>
              </div>
            </div>
          )}

          {order.status==="pending"&&(
            <div style={{display:"flex",gap:10}}>
              <button onClick={async()=>{
                  if(selectedStoreId&&selectedStoreId!==order.store_id){
                    await supabase.from("orders").update({store_id:selectedStoreId}).eq("id",order.id);
                  }
                  onAccept(order.id);onClose();
                }}
                style={{flex:2,background:`linear-gradient(135deg,${A.success},#059669)`,color:"white",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>
                ✓ قبول الطلب {selectedStoreId&&availableStores.find(s=>s.id===selectedStoreId)?`— ${availableStores.find(s=>s.id===selectedStoreId).name}`:""}
              </button>
              <button onClick={()=>{onReject(order.id);onClose();}}
                style={{flex:1,background:"#FEE2E2",color:A.red,borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:`1.5px solid ${A.red}`,cursor:"pointer"}}>
                ✗ رفض
              </button>
            </div>
          )}
          {["confirmed","preparing"].includes(order.status)&&!order.deliveries?.[0]?.drivers?.profiles?.name&&(
            <button onClick={()=>{onClose();onAssign(order);}}
              style={{width:"100%",background:`${A.a}15`,border:`1.5px solid ${A.a}`,color:"#C20899",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer"}}>
              🛵 تعيين سائق
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function OrdersScreen({orders,loading,onUpdateStatus,onAssignDriver}){
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [selectedOrder,setSelectedOrder]=useState(null);
  const [detailOrder,setDetailOrder]=useState(null);
  const tabs=[{v:"all",l:"الكل"},{v:"pending",l:"جديد"},{v:"confirmed",l:"مؤكد"},{v:"preparing",l:"تجهيز"},{v:"on_the_way",l:"في الطريق"},{v:"delivered",l:"مكتمل"},{v:"cancelled",l:"ملغي"}];
  const filtered=(filter==="all"?orders:orders.filter(o=>o.status===filter)).filter(o=>!search||o.order_number?.includes(search)||o.profiles?.name?.includes(search));
  return (
    <div>
      {selectedOrder&&<AssignDriverModal order={selectedOrder} onClose={()=>setSelectedOrder(null)} onAssign={onAssignDriver}/>}
      {detailOrder&&<OrderDetailsModal
        order={detailOrder}
        onClose={()=>setDetailOrder(null)}
        onAccept={(id)=>onUpdateStatus(id,"confirmed")}
        onReject={(id)=>onUpdateStatus(id,"cancelled")}
        onAssign={(o)=>{setDetailOrder(null);setSelectedOrder(o);}}
      />}
      <TopBar title="إدارة الطلبات"/>
      <div style={{padding:"12px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",gap:12,alignItems:"center"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="بحث برقم الطلب أو اسم العميل..." style={{flex:1,background:A.bg,border:`1px solid ${A.border}`,borderRadius:10,padding:"9px 14px",fontSize:13,color:A.p,outline:"none"}}/>
        <div style={{display:"flex",gap:6,overflowX:"auto",scrollbarWidth:"none"}}>
          {tabs.map(t=>(<button key={t.v} onClick={()=>setFilter(t.v)} style={{background:filter===t.v?A.s:"transparent",color:filter===t.v?"white":A.muted,border:`1px solid ${filter===t.v?A.s:A.border}`,borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:600,flexShrink:0,cursor:"pointer"}}>{t.l}</button>))}
        </div>
      </div>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:680}}>
            <thead><tr>{["رقم الطلب","العميل / العنوان","المنتجات","السائق","المبلغ","الحالة","إجراء"].map(h=>(<th key={h} style={{textAlign:"right",padding:"10px 12px",fontSize:12,fontWeight:700,color:A.muted,borderBottom:`2px solid ${A.border}`,background:A.bg}}>{h}</th>))}</tr></thead>
            <tbody>
              {filtered.map(o=>{
                const si=STATUS_AR[o.status]||o.status;
                const sc=STATUS_COLOR[o.status]||A.muted;
                const hasDriver=o.deliveries?.[0]?.drivers?.profiles?.name;
                const needsDriver=["confirmed","preparing"].includes(o.status)&&!hasDriver;
                const totalItems=o.order_items?.reduce((s,i)=>s+i.quantity,0)||0;
                const hasStock=o.order_items?.some(i=>i.stock!==undefined&&i.stock<i.quantity);
                return (<tr key={o.id} style={{borderBottom:`1px solid ${A.border}`,background:o.status==="pending"?`${A.blue}05`:needsDriver?`${A.a}05`:"white"}}>
                  <td style={{padding:"12px"}}>
                    <div style={{fontWeight:700,fontSize:13,color:A.p}}>{o.order_number}</div>
                    <div style={{fontSize:11,color:A.muted,marginTop:2}}>{fDT(o.created_at)}</div>
                  </td>
                  <td style={{padding:"12px"}}>
                    <div style={{fontWeight:600,fontSize:13,color:A.p}}>{o.profiles?.name||"—"}</div>
                    <div style={{fontSize:11,color:A.muted,marginTop:2,maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>📍 {o.delivery_address||"—"}</div>
                  </td>
                  <td style={{padding:"12px"}}>
                    <div style={{fontSize:12,color:A.p}}>
                      {o.order_items?.slice(0,2).map((i,idx)=>(<div key={idx}>{i.product_emoji||"🥤"} {i.product_name} ×{i.quantity}</div>))}
                      {o.order_items?.length>2&&<div style={{color:A.muted,fontSize:11}}>+{o.order_items.length-2} منتجات أخرى</div>}
                    </div>
                    <div style={{marginTop:4,display:"flex",gap:6,flexWrap:"wrap"}}>
                      <span style={{background:`${A.s}15`,color:A.s,fontSize:10,fontWeight:700,borderRadius:8,padding:"2px 8px"}}>{totalItems} قطعة</span>
                      {hasStock&&<span style={{background:`${A.red}15`,color:A.red,fontSize:10,fontWeight:700,borderRadius:8,padding:"2px 8px"}}>⚠️ مخزون</span>}
                    </div>
                  </td>
                  <td style={{padding:"12px",fontSize:13}}>{hasDriver?<span style={{color:A.success,fontWeight:600}}>🛵 {hasDriver}</span>:<span style={{color:A.red,fontSize:12}}>لم يُعيَّن</span>}</td>
                  <td style={{padding:"12px",fontWeight:700,fontSize:13,color:A.success}}>{fp(o.total)}</td>
                  <td style={{padding:"12px"}}><Badge label={si} color={sc}/></td>
                  <td style={{padding:"12px"}}>
                    <div style={{display:"flex",flexDirection:"column",gap:4}}>
                      <button onClick={()=>setDetailOrder(o)} style={{background:`${A.s}15`,border:`1px solid ${A.s}`,color:A.p,borderRadius:8,padding:"5px 10px",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>📋 التفاصيل</button>
                      {o.status==="pending"&&(
                        <div style={{display:"flex",gap:4}}>
                          <button onClick={()=>onUpdateStatus(o.id,"confirmed")} style={{flex:1,background:`${A.success}15`,border:`1px solid ${A.success}`,color:A.success,borderRadius:8,padding:"5px 6px",fontSize:11,fontWeight:700,cursor:"pointer"}}>✓ قبول</button>
                          <button onClick={()=>onUpdateStatus(o.id,"cancelled")} style={{flex:1,background:`${A.red}10`,border:`1px solid ${A.red}`,color:A.red,borderRadius:8,padding:"5px 6px",fontSize:11,fontWeight:700,cursor:"pointer"}}>✗ رفض</button>
                        </div>
                      )}
                      {needsDriver&&<button onClick={()=>setSelectedOrder(o)} style={{background:`${A.a}15`,border:`1px solid ${A.a}`,color:"#C20899",borderRadius:8,padding:"5px 10px",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>🛵 تعيين سائق</button>}
                    </div>
                  </td>
                </tr>);
              })}
            </tbody>
          </table></div>
          {filtered.length===0&&<div style={{textAlign:"center",color:A.muted,padding:40}}>لا توجد طلبات</div>}
        </div>
      )}
    </div>
  );
}

function UsersScreen({loading}){
  const [users,setUsers]=useState([]);
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  useEffect(()=>{adminGetUsers().then(setUsers).catch(console.error);},[]);
  const filtered=users.filter(u=>(filter==="all"||u.role===filter)&&(!search||u.name?.includes(search)||u.phone?.includes(search)));
  const roleColors={customer:A.blue,store:A.success,driver:A.a,admin:A.s};
  const roleLabel={customer:"عميل",store:"متجر",driver:"سائق",admin:"مسؤول"};
  return (
    <div>
      <TopBar title="إدارة المستخدمين" extra={<span style={{fontSize:13,color:A.muted}}>{users.length} مستخدم</span>}/>
      <div style={{padding:"12px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",gap:10,alignItems:"center"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="بحث بالاسم أو الهاتف..." style={{flex:1,background:A.bg,border:`1px solid ${A.border}`,borderRadius:10,padding:"9px 14px",fontSize:13,color:A.p,outline:"none"}}/>
        {["all","customer","store","driver","admin"].map(r=>(<button key={r} onClick={()=>setFilter(r)} style={{background:filter===r?A.s:"transparent",color:filter===r?"white":A.muted,border:`1px solid ${filter===r?A.s:A.border}`,borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:600,flexShrink:0,cursor:"pointer"}}>{r==="all"?"الكل":roleLabel[r]}</button>))}
      </div>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:680}}>
            <thead><tr>{["الاسم","الهاتف","الدور","العنوان","تاريخ التسجيل"].map(h=>(<th key={h} style={{textAlign:"right",padding:"10px 12px",fontSize:12,fontWeight:700,color:A.muted,borderBottom:`2px solid ${A.border}`,background:A.bg}}>{h}</th>))}</tr></thead>
            <tbody>
              {filtered.map(u=>(<tr key={u.id} style={{borderBottom:`1px solid ${A.border}`}}>
                <td style={{padding:"12px"}}><div style={{display:"flex",alignItems:"center",gap:10}}><div style={{width:36,height:36,borderRadius:"50%",background:`${A.s}20`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,color:A.s,fontSize:14}}>{(u.name||"م")[0]}</div><span style={{fontWeight:600,fontSize:13,color:A.p}}>{u.name||"—"}</span></div></td>
                <td style={{padding:"12px",fontSize:13,color:A.muted}}>{u.phone||"—"}</td>
                <td style={{padding:"12px"}}><Badge label={roleLabel[u.role]||u.role} color={roleColors[u.role]||A.muted}/></td>
                <td style={{padding:"12px",fontSize:12,color:A.muted}}>{u.address||"—"}</td>
                <td style={{padding:"12px",fontSize:11,color:A.muted}}>{fDate(u.created_at)}</td>
              </tr>))}
            </tbody>
          </table></div>
          {filtered.length===0&&<div style={{textAlign:"center",color:A.muted,padding:40}}>لا توجد نتائج</div>}
        </div>
      )}
    </div>
  );
}

function StoresScreen(){
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_stores;
  const [stores,setStores]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showForm,setShowForm]=useState(false);
  const [editStore,setEditStore]=useState(null);
  const [detailStore,setDetailStore]=useState(null);
  const [permStore,setPermStore]=useState(null);
  const [form,setForm]=useState({name:"",city:"دمشق",location:"",phone:"",email:"",password:"",lat:"",lng:"",
    rank:"B",
    can_add_products:true,can_add_offers:false,can_add_gifts:false,can_add_scheduled:false});
  const [saving,setSaving]=useState(false);
  const [err,setErr]=useState("");
  const [toast,setToast]=useState("");
  const [locating,setLocating]=useState(false);
  const [mapSearch,setMapSearch]=useState("");
  const [mapResult,setMapResult]=useState(null);

  const loadStores=()=>{setLoading(true);adminGetStores().then(setStores).catch(console.error).finally(()=>setLoading(false));};
  useEffect(()=>{loadStores();},[]);
  const showToast=(msg)=>{setToast(msg);setTimeout(()=>setToast(""),4000);};
  const set=k=>e=>setForm(p=>({...p,[k]:e.target.value}));

  const searchLocation=async()=>{
    if(!mapSearch.trim())return;
    setLocating(true);
    try{
      const res=await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(mapSearch)}&format=json&limit=1&accept-language=ar`);
      const data=await res.json();
      if(data.length>0){const r=data[0];setMapResult({lat:parseFloat(r.lat),lng:parseFloat(r.lon),display:r.display_name});setForm(p=>({...p,lat:r.lat,lng:r.lon,location:r.display_name.split(",").slice(0,3).join("، ")}));}
      else setErr("لم يُعثر على الموقع");
    }catch{setErr("خطأ في البحث");}
    finally{setLocating(false);}
  };

  const detectLocation=()=>{
    if(!navigator.geolocation){setErr("المتصفح لا يدعم GPS");return;}
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async(pos)=>{
      const {latitude:lat,longitude:lng}=pos.coords;
      try{
        const res=await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=ar`);
        const data=await res.json();
        setForm(p=>({...p,lat:lat.toString(),lng:lng.toString(),location:data.display_name?.split(",").slice(0,3).join("، ")||""}));
        setMapResult({lat,lng,display:data.display_name||""});
      }catch{setForm(p=>({...p,lat:lat.toString(),lng:lng.toString()}));}
      finally{setLocating(false);}
    },()=>{setErr("تعذّر تحديد الموقع");setLocating(false);},{enableHighAccuracy:true,timeout:8000});
  };

  const createStore=async()=>{
    if(!form.name||!form.email||!form.password){setErr("الاسم والإيميل وكلمة المرور مطلوبة");return;}
    if(!form.email.includes("@")){setErr("الإيميل غير صالح");return;}
    if(form.password.length<6){setErr("كلمة المرور 6 أحرف على الأقل");return;}
    setSaving(true);setErr("");
    try{
      const {data:authData,error:authErr}=await supabase.auth.signUp({email:form.email,password:form.password,options:{data:{name:form.name,role:"store"}}});
      if(authErr)throw authErr;
      const userId=authData?.user?.id;
      if(!userId)throw new Error("فشل إنشاء المستخدم — تأكد من إيقاف تأكيد الإيميل");
      await supabase.from("profiles").upsert({id:userId,name:form.name,phone:form.phone,role:"store"});
      const permissions={
        can_add_products:form.can_add_products,
        can_add_offers:form.can_add_offers,
        can_add_gifts:form.can_add_gifts,
        can_add_scheduled:form.can_add_scheduled,
      };
      await supabase.from("stores").insert({owner_id:userId,name:form.name,city:form.city,location:form.location||form.city,phone:form.phone,lat:parseFloat(form.lat)||null,lng:parseFloat(form.lng)||null,is_open:true,is_active:true,permissions,rank:form.rank||"B"});
      await loadStores();
      setShowForm(false);
      setForm({name:"",city:"دمشق",location:"",phone:"",email:"",password:"",lat:"",lng:"",rank:"B",can_add_products:true,can_add_offers:false,can_add_gifts:false,can_add_scheduled:false});
      setMapResult(null);setMapSearch("");
      showToast(`✅ تم إنشاء متجر "${form.name}" بنجاح!`);
    }catch(e){setErr(e.message);}
    finally{setSaving(false);}
  };

  const [confirmDel,setConfirmDel]=useState(null);

  const deleteStore=(id,name)=>setConfirmDel({id,name});

  const doDeleteStore=async()=>{
    if(!confirmDel)return;
    try{
      const {error}=await supabase.rpc("delete_store_cascade",{store_id:confirmDel.id});
      if(error){
        await supabase.from("products").delete().eq("store_id",confirmDel.id);
        await supabase.from("stores").delete().eq("id",confirmDel.id);
      }
      setStores(prev=>prev.filter(s=>s.id!==confirmDel.id));
      showToast(`🗑️ تم حذف متجر "${confirmDel.name}"`);
    }catch(e){showToast("⚠️ "+e.message);}
    finally{setConfirmDel(null);}
  };

  const toggle=async(id,cur)=>{await adminToggleStore(id,!cur);setStores(prev=>prev.map(s=>s.id===id?{...s,is_active:!cur}:s));};

  const updateRank=async(id,rank)=>{
    try{
      await adminUpdateStoreRank(id,rank);
      setStores(prev=>prev.map(s=>s.id===id?{...s,rank}:s));
      showToast(`⭐ تم تحديث التصنيف إلى ${rank}`);
    }catch(e){showToast("⚠️ "+e.message);}
  };

  const savePermissions=async(newPerms)=>{
    if(!permStore)return;
    try{
      await adminUpdateStorePermissions(permStore.id,newPerms);
      setStores(prev=>prev.map(s=>s.id===permStore.id?{...s,permissions:newPerms}:s));
      setPermStore(null);
      showToast("✅ تم حفظ الصلاحيات");
    }catch(e){showToast("⚠️ "+e.message);}
  };

  const openEdit=async(s)=>{
    setEditStore(s);
    setErr("");setMapResult(s.lat&&s.lng?{lat:s.lat,lng:s.lng,display:s.location}:null);
    setMapSearch("");
    let ownerEmail="";
    if(s.owner_id){
      const {data}=await supabase.from("profiles").select("id").eq("id",s.owner_id).maybeSingle();
      if(data){
        const {data:u}=await supabase.auth.admin?.getUserById?.(s.owner_id).catch(()=>({data:null}))||{data:null};
        ownerEmail=u?.user?.email||"";
      }
    }
    setForm({name:s.name,city:s.city||"دمشق",location:s.location||"",phone:s.phone||"",email:ownerEmail,password:"",newPassword:"",lat:s.lat?.toString()||"",lng:s.lng?.toString()||"",rank:s.rank||"B"});
  };

  const saveEdit=async()=>{
    if(!editStore||!form.name){setErr("الاسم مطلوب");return;}
    setSaving(true);setErr("");
    try{
      await supabase.from("stores").update({
        name:form.name,city:form.city,location:form.location,
        phone:form.phone,lat:parseFloat(form.lat)||null,lng:parseFloat(form.lng)||null,
        rank:form.rank||"B",
      }).eq("id",editStore.id);

      if(editStore.owner_id&&form.phone){
        await supabase.from("profiles").update({name:form.name,phone:form.phone}).eq("id",editStore.owner_id);
      }

      if(form.newPassword&&form.newPassword.length>=6){
        const {error:pwErr}=await supabase.auth.admin.updateUserById(editStore.owner_id,{password:form.newPassword});
        if(pwErr)throw new Error("تعذّر تغيير كلمة المرور: "+pwErr.message);
      }

      await loadStores();
      setEditStore(null);
      showToast("✅ تم تعديل بيانات المتجر");
    }catch(e){setErr(e.message);}
    finally{setSaving(false);}
  };

  const LocationPicker=()=>(
    <div>
      <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:8}}>📍 الموقع على الخريطة</label>
      <div style={{display:"flex",gap:8,marginBottom:8}}>
        <input value={mapSearch} onChange={e=>setMapSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&searchLocation()} placeholder="ابحث... مثال: المزة، دمشق" style={{flex:1,background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:A.p,outline:"none"}}/>
        <button onClick={searchLocation} disabled={locating} style={{background:A.p,color:"white",borderRadius:10,padding:"9px 14px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer"}}>{locating?"...":"🔍"}</button>
        <button onClick={detectLocation} disabled={locating} style={{background:`${A.s}15`,border:`1px solid ${A.s}`,color:A.s,borderRadius:10,padding:"9px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>📍</button>
      </div>
      {mapResult&&<div style={{background:`${A.s}10`,border:`1px solid ${A.s}30`,borderRadius:10,padding:"8px 12px",fontSize:11,color:A.muted,marginBottom:8}}>✅ {mapResult.display?.slice(0,70)}</div>}
      <input value={form.location} onChange={set("location")} placeholder="أو اكتب العنوان يدوياً..." style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:A.p,outline:"none",marginBottom:8}}/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
        <div><label style={{fontSize:11,color:A.muted,display:"block",marginBottom:3}}>Latitude</label><input value={form.lat} onChange={set("lat")} placeholder="33.4989" style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:8,padding:"7px 10px",fontSize:12,color:A.p,outline:"none",direction:"ltr"}}/></div>
        <div><label style={{fontSize:11,color:A.muted,display:"block",marginBottom:3}}>Longitude</label><input value={form.lng} onChange={set("lng")} placeholder="36.2021" style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:8,padding:"7px 10px",fontSize:12,color:A.p,outline:"none",direction:"ltr"}}/></div>
      </div>
    </div>
  );

  // 🆕 مكوّن اختيار التصنيف A/B/C
  const RankPicker=({compact})=>(
    <div style={{background:compact?A.bg:`${A.a}08`,border:compact?"none":`1.5px solid ${A.a}40`,borderRadius:14,padding:"14px 16px",marginBottom:14,marginTop:compact?0:14}}>
      <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:800,fontSize:14,color:compact?A.p:"#C20899",marginBottom:compact?10:8}}>
        ⭐ تصنيف المتجر
      </div>
      {!compact&&<div style={{fontSize:11,color:A.muted,marginBottom:12}}>التصنيف يحدد أولوية المتجر عند تعيين الطلبات (A = الأعلى)</div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
        {[
          {r:"A",l:"متجر مفضّل",d:"الأولوية الأولى",c:A.success},
          {r:"B",l:"متجر عادي",d:"الافتراضي",c:A.a},
          {r:"C",l:"متجر احتياطي",d:"الأخير",c:A.muted},
        ].map(opt=>{
          const isOn=form.rank===opt.r;
          return (
            <div key={opt.r} onClick={()=>setForm(p=>({...p,rank:opt.r}))}
              style={{padding:compact?"10px 8px":"14px 10px",borderRadius:12,border:`2px solid ${isOn?opt.c:A.border}`,background:isOn?`${opt.c}15`:A.card,cursor:"pointer",textAlign:"center",transition:"all 0.2s"}}>
              <div style={{width:compact?32:36,height:compact?32:36,borderRadius:"50%",background:opt.c,color:"white",fontWeight:900,fontSize:compact?16:18,display:"flex",alignItems:"center",justifyContent:"center",margin:`0 auto ${compact?6:8}px`}}>{opt.r}</div>
              <div style={{fontWeight:700,fontSize:12,color:A.p}}>{opt.l}</div>
              {!compact&&<div style={{fontSize:10,color:A.muted,marginTop:2}}>{opt.d}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div>
      {permStore&&(()=>{
        const perms=permStore.permissions||{can_add_products:true,can_add_offers:true,can_add_gifts:false,can_add_scheduled:false};
        const PermRow=({id,label,desc,icon})=>{
          const isOn=perms[id];
          return (
            <div onClick={()=>savePermissions({...perms,[id]:!isOn})}
              style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",background:isOn?`${A.success}10`:A.bg,borderRadius:12,border:`1.5px solid ${isOn?A.success:A.border}`,cursor:"pointer",marginBottom:10,transition:"all 0.2s"}}>
              <div style={{fontSize:24,flexShrink:0}}>{icon}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14,color:A.p}}>{label}</div>
                <div style={{fontSize:11,color:A.muted,marginTop:2}}>{desc}</div>
              </div>
              <div style={{width:38,height:22,borderRadius:11,background:isOn?A.success:"#D1D5DB",position:"relative",flexShrink:0,transition:"all 0.2s"}}>
                <div style={{position:"absolute",top:2,right:isOn?2:undefined,left:isOn?undefined:2,width:18,height:18,borderRadius:"50%",background:"white",boxShadow:"0 1px 4px rgba(0,0,0,0.2)",transition:"all 0.2s"}}/>
              </div>
            </div>
          );
        };
        return (
          <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1500,padding:20}}>
            <div style={{background:A.card,borderRadius:20,width:"min(480px,94vw)",maxHeight:"85vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
              <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontWeight:800,fontSize:16,color:A.p}}>🔐 صلاحيات المتجر</div>
                  <div style={{fontSize:12,color:A.muted,marginTop:2}}>{permStore.name}</div>
                </div>
                <button onClick={()=>setPermStore(null)} style={{width:30,height:30,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",fontSize:16}}>✕</button>
              </div>
              <div style={{padding:"16px 24px"}}>
                <div style={{background:A.bg,borderRadius:12,padding:"10px 14px",marginBottom:16,fontSize:12,color:A.muted}}>
                  💡 اضغط على الصلاحية لتفعيلها أو إيقافها. التغييرات تُحفظ تلقائياً.
                </div>
                <PermRow id="can_add_products" label="إضافة منتجات" desc="المتجر يستطيع إضافة منتجات جديدة" icon="📦"/>
                <PermRow id="can_add_offers"   label="إضافة عروض"   desc="المتجر يستطيع إنشاء عروض وخصومات" icon="🎯"/>
                <PermRow id="can_add_gifts"    label="إضافة هدايا"  desc="المتجر يستطيع تقديم منتجات كهدايا مجانية" icon="🎁"/>
                <PermRow id="can_add_scheduled" label="طلبات مؤجلة" desc="استقبال طلبات المناسبات والأعراس" icon="📅"/>
              </div>
            </div>
          </div>
        );
      })()}

      {confirmDel&&<ConfirmModal
        msg={`هل أنت متأكد من حذف متجر "${confirmDel.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        onConfirm={doDeleteStore}
        onCancel={()=>setConfirmDel(null)}
        confirmLabel="حذف المتجر"
        confirmColor="#EF4444"
      />}
      {toast&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#ECFDF5",border:"2px solid #10B981",borderRadius:16,padding:"14px 24px",fontSize:14,fontWeight:700,color:"#065F46",zIndex:9999,boxShadow:"0 8px 30px rgba(16,185,129,0.25)",display:"flex",alignItems:"center",gap:10,whiteSpace:"nowrap"}}><span style={{fontSize:20}}>✅</span>{toast}</div>}

      {detailStore&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div style={{background:A.card,borderRadius:20,width:"min(500px,94vw)",maxHeight:"85vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,background:A.card,zIndex:1}}>
              <div style={{fontWeight:800,fontSize:16,color:A.p}}>📋 تفاصيل المتجر</div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>{setDetailStore(null);openEdit(detailStore);}}
                  style={{background:`${A.a}15`,border:`1px solid ${A.a}`,color:"#C20899",borderRadius:10,padding:"6px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>✏️ تعديل</button>
                <button onClick={()=>setDetailStore(null)} style={{width:30,height:30,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",fontSize:16}}>✕</button>
              </div>
            </div>
            <div style={{padding:"16px 24px"}}>
              <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:20,padding:16,background:`linear-gradient(135deg,${A.p},#3E006A)`,borderRadius:16}}>
                <div style={{width:64,height:64,borderRadius:16,background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:30}}>🏪</div>
                <div>
                  <div style={{fontWeight:800,fontSize:18,color:"white"}}>{detailStore.name}</div>
                  <div style={{fontSize:13,color:"rgba(255,255,255,0.6)",marginTop:2}}>{detailStore.city}</div>
                  <div style={{display:"flex",gap:8,marginTop:8}}>
                    <Badge label={detailStore.is_open?"مفتوح":"مغلق"} color={detailStore.is_open?A.success:A.red}/>
                    <Badge label={detailStore.is_active?"نشط":"معطّل"} color={detailStore.is_active?A.s:A.muted}/>
                    <Badge label={`تصنيف ${detailStore.rank||"B"}`} color={detailStore.rank==="A"?A.success:detailStore.rank==="C"?A.muted:A.a}/>
                  </div>
                </div>
              </div>

              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:12}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>🏪 بيانات المتجر</div>
                {[
                  {l:"الاسم",v:detailStore.name},
                  {l:"المدينة",v:detailStore.city||"—"},
                  {l:"الموقع",v:detailStore.location||"—"},
                  {l:"رقم الهاتف",v:detailStore.phone||"—"},
                  {l:"التصنيف",v:detailStore.rank||"B"},
                  {l:"التقييم",v:detailStore.review_count>0?`⭐ ${detailStore.rating||5.0} (${detailStore.review_count} تقييم)`:"لا تقييمات بعد"},
                ].map((r,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:i<5?`1px solid ${A.border}`:"none",fontSize:13}}>
                    <span style={{color:A.muted,fontWeight:600}}>{r.l}</span>
                    <span style={{color:A.p,fontWeight:500,maxWidth:260,textAlign:"left"}}>{r.v}</span>
                  </div>
                ))}
              </div>

              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:12}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>👤 بيانات صاحب المتجر</div>
                {[
                  {l:"الاسم",v:detailStore.profiles?.name||"—"},
                  {l:"رقم الهاتف",v:detailStore.profiles?.phone||"—"},
                  {l:"المعرّف",v:detailStore.owner_id?.slice(0,16)+"..."},
                ].map((r,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:i<2?`1px solid ${A.border}`:"none",fontSize:13}}>
                    <span style={{color:A.muted,fontWeight:600}}>{r.l}</span>
                    <span style={{color:A.p,fontWeight:500}}>{r.v}</span>
                  </div>
                ))}
              </div>

              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:12}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>🌐 الموقع الجغرافي</div>
                <div style={{fontSize:13,color:A.p,direction:"ltr",fontFamily:"monospace",background:A.card,padding:"8px 12px",borderRadius:8,marginBottom:10}}>
                  {detailStore.lat&&detailStore.lng?`${parseFloat(detailStore.lat).toFixed(6)}, ${parseFloat(detailStore.lng).toFixed(6)}`:"غير محدد"}
                </div>
                {detailStore.lat&&detailStore.lng&&(
                  <a href={`https://maps.google.com/?q=${detailStore.lat},${detailStore.lng}`} target="_blank" rel="noreferrer"
                    style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,background:`${A.s}15`,border:`1.5px solid ${A.s}`,borderRadius:12,padding:"10px",textDecoration:"none",color:A.s,fontWeight:700,fontSize:13}}>
                    🗺 عرض على Google Maps
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {editStore&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div style={{background:A.card,borderRadius:20,width:"min(580px,94vw)",maxHeight:"88vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,background:A.card,zIndex:1}}>
              <div style={{fontWeight:800,fontSize:16,color:A.p}}>تعديل المتجر ✏️ — {editStore.name}</div>
              <button onClick={()=>setEditStore(null)} style={{width:30,height:30,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",fontSize:16}}>✕</button>
            </div>
            <div style={{padding:"16px 24px",display:"flex",flexDirection:"column",gap:14}}>
              {err&&<div style={{background:"#FEE2E2",borderRadius:10,padding:"10px 14px",color:"#991B1B",fontSize:13}}>⚠️ {err}</div>}

              <div style={{background:A.bg,borderRadius:14,padding:"14px 16px"}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:12}}>🏪 بيانات المتجر</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  {[{k:"name",l:"اسم المتجر *",p:"متجر مزاجيك"},{k:"city",l:"المدينة",p:"دمشق"},{k:"phone",l:"رقم الهاتف",p:"011 234 5678"}].map(f=>(
                    <div key={f.k}><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>{f.l}</label>
                      <input value={form[f.k]} onChange={set(f.k)} placeholder={f.p} style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/></div>
                  ))}
                </div>
              </div>

              <div style={{background:A.bg,borderRadius:14,padding:"14px 16px"}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:12}}>🔐 بيانات حساب المالك</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div>
                    <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>البريد الإلكتروني</label>
                    <input value={form.email} onChange={set("email")} placeholder="store@mazajik.sy" type="email"
                      style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none",direction:"ltr"}}/>
                    <div style={{fontSize:10,color:A.muted,marginTop:4}}>* تعديل الإيميل للعرض فقط</div>
                  </div>
                  <div>
                    <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>كلمة مرور جديدة</label>
                    <input value={form.newPassword||""} onChange={e=>setForm(p=>({...p,newPassword:e.target.value}))} placeholder="اتركها فارغة للإبقاء" type="password"
                      style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/>
                    <div style={{fontSize:10,color:A.muted,marginTop:4}}>* 6 أحرف على الأقل</div>
                  </div>
                </div>
                {form.newPassword&&form.newPassword.length>0&&form.newPassword.length<6&&(
                  <div style={{marginTop:8,fontSize:12,color:A.red}}>⚠️ كلمة المرور يجب أن تكون 6 أحرف على الأقل</div>
                )}
                {form.newPassword&&form.newPassword.length>=6&&(
                  <div style={{marginTop:8,fontSize:12,color:A.success}}>✅ سيتم تغيير كلمة المرور عند الحفظ</div>
                )}
              </div>

              <div style={{background:A.bg,borderRadius:14,padding:"14px 16px"}}>
                <LocationPicker/>
              </div>

              <RankPicker compact={true}/>

              <button onClick={saveEdit} disabled={saving||(form.newPassword&&form.newPassword.length>0&&form.newPassword.length<6)}
                style={{width:"100%",background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",borderRadius:14,padding:"14px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>
                {saving?"جارٍ الحفظ...":"حفظ جميع التعديلات ✓"}
              </button>
            </div>
          </div>
        </div>
      )}

      <TopBar title="إدارة المتاجر" extra={
        canAdd&&<button onClick={()=>{setShowForm(!showForm);setErr("");setMapResult(null);setMapSearch("");}} style={{background:A.s,color:"white",borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>
          {showForm?"إغلاق ✕":"+ متجر جديد"}
        </button>
      }/>

      {showForm&&(
        <div style={{background:A.bg,padding:"20px 24px",borderBottom:`1px solid ${A.border}`}}>
          <div style={{background:A.card,borderRadius:20,padding:24,maxWidth:700,boxShadow:"0 4px 20px rgba(0,0,0,0.08)"}}>
            <div style={{fontWeight:800,fontSize:16,color:A.p,marginBottom:20}}>إنشاء متجر جديد 🏪</div>
            {err&&<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:10,padding:"10px 14px",color:"#991B1B",fontSize:13,marginBottom:16}}>⚠️ {err}</div>}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
              {[{k:"name",l:"اسم المتجر *",p:"متجر مزاجيك"},{k:"city",l:"المدينة",p:"دمشق"},{k:"phone",l:"رقم الهاتف",p:"011 234 5678"},{k:"email",l:"إيميل صاحب المتجر *",p:"store@mazajik.sy"},{k:"password",l:"كلمة المرور *",p:"••••••••",t:"password"}].map(f=>(
                <div key={f.k}><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>{f.l}</label>
                  <input value={form[f.k]} onChange={set(f.k)} type={f.t||"text"} placeholder={f.p} style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/></div>
              ))}
            </div>
            <LocationPicker/>

            <RankPicker compact={false}/>

            <div style={{background:`${A.s}08`,border:`1.5px solid ${A.s}40`,borderRadius:14,padding:"16px",marginBottom:14}}>
              <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:800,fontSize:14,color:A.s,marginBottom:12}}>
                🔐 صلاحيات المتجر
              </div>
              <div style={{fontSize:11,color:A.muted,marginBottom:14}}>حدد ما يستطيع المتجر فعله من لوحته</div>
              {[
                {k:"can_add_products",l:"إضافة منتجات",d:"المتجر يستطيع إضافة منتجات جديدة",icon:"📦"},
                {k:"can_add_offers",l:"إضافة عروض وخصومات",d:"إنشاء عروض ترويجية للعملاء",icon:"🎯"},
                {k:"can_add_gifts",l:"إضافة هدايا",d:"تقديم منتجات كهدايا مجانية",icon:"🎁"},
                {k:"can_add_scheduled",l:"طلبات مؤجلة",d:"استقبال طلبات الأعراس والمناسبات",icon:"📅"},
              ].map(p=>{
                const isOn=form[p.k];
                return (
                  <div key={p.k} onClick={()=>setForm(prev=>({...prev,[p.k]:!isOn}))}
                    style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:isOn?`${A.success}10`:A.card,borderRadius:10,border:`1.5px solid ${isOn?A.success:A.border}`,cursor:"pointer",marginBottom:8,transition:"all 0.2s"}}>
                    <div style={{fontSize:20,flexShrink:0}}>{p.icon}</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:13,color:A.p}}>{p.l}</div>
                      <div style={{fontSize:11,color:A.muted,marginTop:1}}>{p.d}</div>
                    </div>
                    <div style={{width:34,height:20,borderRadius:10,background:isOn?A.success:"#D1D5DB",position:"relative",flexShrink:0,transition:"all 0.2s"}}>
                      <div style={{position:"absolute",top:2,right:isOn?2:undefined,left:isOn?undefined:2,width:16,height:16,borderRadius:"50%",background:"white",boxShadow:"0 1px 3px rgba(0,0,0,0.2)",transition:"all 0.2s"}}/>
                    </div>
                  </div>
                );
              })}
            </div>

            <button onClick={createStore} disabled={saving} style={{width:"100%",background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",borderRadius:14,padding:"14px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>
              {saving?"جارٍ الإنشاء...":"إنشاء المتجر ✓"}
            </button>
          </div>
        </div>
      )}

      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
            {stores.map(s=>{
              const rankColors={A:A.success,B:A.a,C:A.muted};
              return (
              <div key={s.id} style={{background:A.card,borderRadius:18,padding:18,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",opacity:s.is_active?1:0.6,position:"relative"}}>
                <div style={{position:"absolute",top:12,left:12,width:32,height:32,borderRadius:"50%",background:rankColors[s.rank]||A.muted,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:900,fontSize:14,boxShadow:"0 2px 8px rgba(0,0,0,0.15)"}}>{s.rank||"B"}</div>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:44,height:44,borderRadius:14,background:`${A.s}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>🏪</div>
                    <div>
                      <div style={{fontWeight:700,fontSize:14,color:A.p}}>{s.name}</div>
                      <div style={{fontSize:12,color:A.muted}}>{s.city}</div>
                      <div style={{fontSize:11,color:A.muted,maxWidth:120,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.location}</div>
                    </div>
                  </div>
                  <Toggle on={s.is_active} onChange={()=>toggle(s.id,s.is_active)}/>
                </div>
                <div style={{display:"flex",gap:6,marginBottom:10,flexWrap:"wrap"}}>
                  <Badge label={s.is_open?"مفتوح":"مغلق"} color={s.is_open?A.success:A.red}/>
                  <Badge label={`تصنيف ${s.rank||"B"}`} color={rankColors[s.rank]||A.muted}/>
                </div>
                <div style={{fontSize:12,color:A.muted,marginBottom:10}}>👤 {s.profiles?.name||"—"} • 📞 {s.phone||"—"}</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
                  <button onClick={()=>setDetailStore(s)} style={{background:`${A.blue}15`,border:`1px solid ${A.blue}`,color:A.blue,borderRadius:8,padding:"6px 4px",fontSize:11,fontWeight:700,cursor:"pointer"}}>📋 تفاصيل</button>
                  <button onClick={()=>openEdit(s)} style={{background:`${A.a}15`,border:`1px solid ${A.a}`,color:"#C20899",borderRadius:8,padding:"6px 4px",fontSize:11,fontWeight:700,cursor:"pointer"}}>✏️ تعديل</button>
                  <button onClick={()=>setPermStore(s)} style={{background:`${A.s}15`,border:`1px solid ${A.s}`,color:A.s,borderRadius:8,padding:"6px 4px",fontSize:11,fontWeight:700,cursor:"pointer"}}>🔐 صلاحيات</button>
                  <button onClick={()=>deleteStore(s.id,s.name)} style={{background:`${A.red}10`,border:`1px solid ${A.red}`,color:A.red,borderRadius:8,padding:"6px 4px",fontSize:11,fontWeight:700,cursor:"pointer"}}>🗑️ حذف</button>
                </div>
                <div style={{display:"flex",gap:4,marginTop:8,background:A.bg,borderRadius:8,padding:4}}>
                  {["A","B","C"].map(r=>(
                    <button key={r} onClick={()=>updateRank(s.id,r)}
                      style={{flex:1,background:s.rank===r?rankColors[r]:"transparent",color:s.rank===r?"white":A.muted,borderRadius:6,padding:"5px",fontSize:11,fontWeight:800,border:"none",cursor:"pointer",transition:"all 0.2s"}}>
                      {r}
                    </button>
                  ))}
                </div>
                {s.lat&&s.lng&&<a href={`https://maps.google.com/?q=${s.lat},${s.lng}`} target="_blank" rel="noreferrer" style={{display:"inline-flex",alignItems:"center",gap:4,marginTop:8,fontSize:11,color:A.s,fontWeight:600,textDecoration:"none"}}>🗺 خريطة</a>}
              </div>
              );
            })}
          </div>
          {stores.length===0&&<div style={{textAlign:"center",color:A.muted,padding:40}}><div style={{fontSize:48}}>🏪</div><div style={{marginTop:8}}>لا توجد متاجر بعد</div></div>}
        </div>
      )}
    </div>
  );
}

function FeedbackScreen() {
  const [tab, setTab] = useState("support");
  const [supportBadge, setSupportBadge] = useState(0);
  const isMobile = useIsMobile();
  const TABS = [
    {id:"support",   icon:"💬", label:"الدعم الفني"},
    {id:"complaints",icon:"🚨", label:"الشكاوي"},
    {id:"ratings",   icon:"⭐", label:"التقييمات"},
  ];
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <TopBar title="التقييمات والشكاوي"/>
      {/* tab bar */}
      <div style={{display:"flex",gap:8,padding:"12px 16px",background:A.card,borderBottom:`1px solid ${A.border}`,overflowX:"auto",WebkitOverflowScrolling:"touch",scrollbarWidth:"none",flexShrink:0}}>
        {TABS.map(t=>{
          const act=tab===t.id;
          return (
            <button key={t.id} onClick={()=>setTab(t.id)}
              style={{position:"relative",display:"flex",alignItems:"center",gap:6,padding:isMobile?"9px 14px":"10px 20px",fontSize:isMobile?12:13,fontWeight:700,border:"none",cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,borderRadius:12,transition:"all 0.2s",
                background:act?`linear-gradient(135deg,${A.s},${A.a})`:`${A.border}`,
                color:act?"white":A.muted}}>
              <span>{t.icon}</span>
              <span>{t.label}</span>
              {t.id==="support"&&supportBadge>0&&(
                <span style={{background:"#EF4444",color:"white",borderRadius:"50%",width:16,height:16,fontSize:9,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{supportBadge}</span>
              )}
            </button>
          );
        })}
      </div>
      {tab==="support"    && <SupportTab onNewMsg={()=>setSupportBadge(0)} isMobile={isMobile}/>}
      {tab==="complaints" && <ComplaintsTab isMobile={isMobile}/>}
      {tab==="ratings"    && <RatingsTab isMobile={isMobile}/>}
    </div>
  );
}

function SupportTab({onNewMsg, isMobile}) {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const [myId, setMyId] = useState(null);

  useEffect(()=>{
    supabase.auth.getUser().then(({data})=>setMyId(data?.user?.id));
  },[]);

  const loadChats = async () => {
    try {
      const {data,error} = await supabase.from('support_chats')
        .select('*, customer:profiles!customer_id(name,phone)')
        .order('updated_at',{ascending:false});
      if(!error) setChats(data??[]);
    } catch(e){console.error(e);}
    finally{setLoading(false);}
  };

  useEffect(()=>{ loadChats(); },[]);

  // Realtime: تحديث قائمة المحادثات
  useEffect(()=>{
    const channel = supabase.channel('admin-support-list')
      .on('postgres_changes',{event:'*',schema:'public',table:'support_chats'},()=>loadChats())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages'},()=>{
        loadChats();
        if(onNewMsg) onNewMsg();
      })
      .subscribe();
    return ()=>supabase.removeChannel(channel);
  },[]);

  // فتح محادثة
  const openChat = async (chat) => {
    setActiveChat(chat);
    setReply("");
    try {
      const {data,error} = await supabase.from('support_messages')
        .select('*').eq('chat_id',chat.id).order('created_at',{ascending:true});
      setMsgs(data??[]);
    } catch(e){setMsgs([]);}
  };

  // Realtime للمحادثة المفتوحة
  useEffect(()=>{
    if(!activeChat?.id) return;
    const channel = supabase.channel(`admin-chat-${activeChat.id}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'support_messages',filter:`chat_id=eq.${activeChat.id}`},(p)=>{
        setMsgs(prev=>{
          if(prev.find(m=>m.id===p.new.id)) return prev;
          const filtered=prev.filter(m=>!(String(m.id).startsWith('temp-')&&m.text===p.new.text&&m.sender_role===p.new.sender_role));
          return [...filtered,p.new];
        });
      }).subscribe();
    return ()=>supabase.removeChannel(channel);
  },[activeChat?.id]);

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[msgs]);

  const sendReply = async () => {
    if(!reply.trim()||!activeChat?.id||!myId||sending) return;
    const text=reply.trim(); setReply(""); setSending(true);
    const tempId=`temp-${Date.now()}`;
    const tempMsg={id:tempId,chat_id:activeChat.id,sender_id:myId,sender_role:"admin",text,created_at:new Date().toISOString()};
    setMsgs(prev=>[...prev,tempMsg]);
    try {
      const {data,error}=await supabase.from('support_messages')
        .insert({chat_id:activeChat.id,sender_id:myId,sender_role:"admin",text})
        .select().single();
      if(data) setMsgs(prev=>prev.map(m=>m.id===tempId?data:m));
      await supabase.from('support_chats')
        .update({updated_at:new Date().toISOString()}).eq('id',activeChat.id);
    } catch(e){console.error(e); setReply(text); setMsgs(prev=>prev.filter(m=>m.id!==tempId));}
    finally{setSending(false);}
  };

  const closeChat = async () => {
    if(!activeChat) return;
    await supabase.from('support_chats').update({status:'closed',updated_at:new Date().toISOString()}).eq('id',activeChat.id);
    setChats(p=>p.map(c=>c.id===activeChat.id?{...c,status:'closed'}:c));
    setActiveChat(prev=>({...prev,status:'closed'}));
  };

  const fmt=d=>new Date(d).toLocaleString("ar-SY",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
  const fmtT=d=>new Date(d).toLocaleTimeString("ar-SY",{hour:"2-digit",minute:"2-digit"});

  /* ── Chat area component (shared between mobile/desktop) ── */
  const ChatArea = () => {
    const custName=activeChat.customer?.name||"عميل";
    const custInitial=custName[0];
    const isTemp=id=>String(id).startsWith('temp-');
    return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",minHeight:0}}>
      {/* ── header ── */}
      <div style={{padding:"12px 16px",borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",gap:12,background:A.card,flexShrink:0,boxShadow:"0 2px 8px rgba(0,0,0,0.04)"}}>
        {isMobile&&(
          <button onClick={()=>setActiveChat(null)}
            style={{width:34,height:34,borderRadius:10,background:A.bg,border:"none",cursor:"pointer",fontWeight:800,fontSize:16,color:A.p,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
            ←
          </button>
        )}
        {/* avatar */}
        <div style={{width:40,height:40,borderRadius:"50%",background:`linear-gradient(135deg,${A.s},${A.a})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:16,flexShrink:0}}>
          {custInitial}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:800,fontSize:14,color:A.p,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{custName}</div>
          <div style={{fontSize:11,color:activeChat.status==="open"?A.success:A.muted,fontWeight:600,display:"flex",alignItems:"center",gap:4}}>
            <span style={{width:6,height:6,borderRadius:"50%",background:activeChat.status==="open"?A.success:A.muted,display:"inline-block"}}/>
            {activeChat.status==="open"?"متصل":"مغلقة"}
          </div>
        </div>
        {activeChat.status==="open"&&(
          <button onClick={closeChat}
            style={{background:"#FEF2F2",color:A.red,border:`1px solid ${A.red}30`,borderRadius:10,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer",flexShrink:0,whiteSpace:"nowrap"}}>
            إغلاق المحادثة
          </button>
        )}
      </div>

      {/* ── الرسائل ── */}
      <div style={{flex:1,overflowY:"auto",padding:"16px",background:`${A.bg}`,display:"flex",flexDirection:"column",gap:6}}>
        {msgs.length===0&&(
          <div style={{margin:"auto",textAlign:"center",color:A.muted}}>
            <div style={{fontSize:44,marginBottom:8}}>💬</div>
            <div style={{fontSize:13}}>لا رسائل بعد</div>
          </div>
        )}
        {msgs.map((m,i)=>{
          const isAdmin=m.sender_role==="admin";
          const isPending=isTemp(m.id);
          const showAvatar= !isAdmin && (i===0||msgs[i-1]?.sender_role!==m.sender_role);
          return (
            <div key={m.id||i} style={{display:"flex",flexDirection:"column",alignItems:isAdmin?"flex-end":"flex-start"}}>
              {/* اسم المرسل فقط عند تغير الدور */}
              {(i===0||msgs[i-1]?.sender_role!==m.sender_role)&&(
                <div style={{fontSize:10,color:A.muted,fontWeight:600,marginBottom:4,padding:isAdmin?"0 4px 0 0":"0 0 0 4px"}}>
                  {isAdmin?"الإدارة":custName}
                </div>
              )}
              <div style={{display:"flex",alignItems:"flex-end",gap:8,flexDirection:isAdmin?"row-reverse":"row",maxWidth:"80%"}}>
                {/* avatar العميل */}
                {!isAdmin&&showAvatar?(
                  <div style={{width:28,height:28,borderRadius:"50%",background:`linear-gradient(135deg,${A.s},${A.a})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:12,flexShrink:0}}>
                    {custInitial}
                  </div>
                ):!isAdmin?<div style={{width:28,flexShrink:0}}/>:null}
                {/* فقاعة */}
                <div style={{
                  background:isAdmin?`linear-gradient(135deg,${A.s},${A.a})`:"white",
                  color:isAdmin?"white":A.p,
                  borderRadius:isAdmin?"18px 4px 18px 18px":"4px 18px 18px 18px",
                  padding:"10px 14px",
                  fontSize:13,lineHeight:1.7,
                  boxShadow:isAdmin?"0 4px 14px rgba(250,9,127,0.25)":"0 2px 8px rgba(0,0,0,0.08)",
                  opacity:isPending?0.65:1,
                  transition:"opacity 0.3s",
                  border:isAdmin?"none":`1px solid ${A.border}`,
                }}>
                  {m.text}
                </div>
              </div>
              {/* وقت */}
              <div style={{fontSize:10,color:A.muted,marginTop:3,padding:isAdmin?"0 4px":"0 40px"}}>
                {isPending?"يُرسل...":(m.created_at?fmtT(m.created_at):"")}
                {isAdmin&&!isPending&&" ✓✓"}
              </div>
            </div>
          );
        })}
        <div ref={endRef}/>
      </div>

      {/* ── خانة الإدخال ── */}
      {activeChat.status==="open"?(
        <div style={{padding:"12px 14px",background:A.card,borderTop:`1px solid ${A.border}`,display:"flex",gap:8,alignItems:"flex-end",flexShrink:0}}>
          <input value={reply} onChange={e=>setReply(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendReply()}
            placeholder="اكتب ردك هنا..."
            style={{flex:1,background:A.bg,border:`1.5px solid ${reply?A.s:A.border}`,borderRadius:22,padding:"11px 18px",fontSize:13,color:A.p,outline:"none",fontFamily:"inherit",transition:"border-color 0.2s"}}/>
          <button onClick={sendReply} disabled={!reply.trim()||sending}
            style={{width:44,height:44,borderRadius:"50%",background:reply.trim()?`linear-gradient(135deg,${A.s},${A.a})`:`${A.border}`,color:"white",border:"none",cursor:reply.trim()?"pointer":"default",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,boxShadow:reply.trim()?"0 4px 14px rgba(250,9,127,0.35)":"none",transition:"all 0.2s"}}>
            {sending?"⋯":"↑"}
          </button>
        </div>
      ):(
        <div style={{padding:"14px 16px",background:A.card,borderTop:`1px solid ${A.border}`,textAlign:"center",color:A.muted,fontSize:13,flexShrink:0}}>
          🔒 المحادثة مغلقة
        </div>
      )}
    </div>
  );};

  /* ── قائمة المحادثات ── */
  const ChatList = () => (
    <div style={{flex:isMobile?1:undefined,width:isMobile?undefined:290,borderLeft:isMobile?undefined:`1px solid ${A.border}`,overflowY:"auto",flexShrink:0,background:A.bg}}>
      {/* header */}
      <div style={{padding:"14px 16px",background:A.card,borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontWeight:800,fontSize:13,color:A.p}}>المحادثات</span>
        <span style={{background:`${A.success}18`,color:A.success,fontSize:11,fontWeight:700,borderRadius:20,padding:"3px 10px"}}>
          {chats.filter(c=>c.status==="open").length} مفتوحة
        </span>
      </div>
      {loading?<Spinner/>:chats.length===0?(
        <div style={{textAlign:"center",padding:50,color:A.muted}}>
          <div style={{fontSize:36,marginBottom:8}}>💬</div>
          <div style={{fontSize:13}}>لا توجد محادثات</div>
        </div>
      ):chats.map(c=>{
        const isOpen=c.status==="open";
        const initials=(c.customer?.name||"ع")[0];
        const isActive=activeChat?.id===c.id;
        return (
          <div key={c.id} onClick={()=>openChat(c)}
            style={{display:"flex",alignItems:"center",gap:12,padding:"13px 16px",cursor:"pointer",
              borderBottom:`1px solid ${A.border}`,
              background:isActive?`${A.s}10`:A.card,
              borderRight:isActive?`3px solid ${A.s}`:"3px solid transparent",
              transition:"all 0.15s"}}>
            {/* avatar */}
            <div style={{width:42,height:42,borderRadius:"50%",background:`linear-gradient(135deg,${A.s},${A.a})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:16,flexShrink:0,position:"relative"}}>
              {initials}
              <div style={{position:"absolute",bottom:0,right:0,width:11,height:11,borderRadius:"50%",background:isOpen?A.success:A.muted,border:"2px solid white"}}/>
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:2}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.customer?.name||"عميل"}</div>
                <div style={{fontSize:10,color:A.muted,flexShrink:0,marginRight:4}}>{fmt(c.updated_at)}</div>
              </div>
              <div style={{fontSize:11,color:A.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>📞 {c.customer?.phone||"—"}</div>
            </div>
          </div>
        );
      })}
    </div>
  );

  if (isMobile) {
    return (
      <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 130px)",overflow:"hidden"}}>
        {activeChat ? <ChatArea/> : <ChatList/>}
      </div>
    );
  }

  return (
    <div style={{display:"flex",height:"calc(100vh - 120px)",overflow:"hidden"}}>
      <ChatList/>
      {activeChat ? <ChatArea/> : (
        <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12,color:A.muted}}>
          <div style={{fontSize:52}}>💬</div>
          <div style={{fontSize:14}}>اختر محادثة من القائمة</div>
        </div>
      )}
    </div>
  );
}

function RatingsTab({isMobile}) {
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDriver, setFilterDriver] = useState("");
  const [drivers, setDrivers] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [r, d] = await Promise.all([
          supabase.from('driver_ratings')
            .select('*, customer:profiles!customer_id(name, phone), driver:drivers!driver_id(id, profiles!id(name))')
            .order('created_at', { ascending: false })
            .limit(200),
          adminGetDrivers(),
        ]);
        setRatings(r.data ?? []);
        setDrivers(d ?? []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const filtered = filterDriver ? ratings.filter(r => r.driver_id === filterDriver) : ratings;

  const avg = arr => arr.length ? (arr.reduce((s, r) => s + r.rating, 0) / arr.length).toFixed(1) : "—";
  const starColor = n => n >= 4 ? "#10B981" : n >= 3 ? "#F59E0B" : "#EF4444";
  const Stars = ({ n }) => (
    <span style={{ color: "#F59E0B", fontSize: 14, letterSpacing: 1 }}>
      {"★".repeat(n)}{"☆".repeat(5 - n)}
    </span>
  );

  const driverAvg = drivers.map(d => {
    const dr = ratings.filter(r => r.driver_id === d.id);
    return { ...d, avgRating: dr.length ? parseFloat(avg(dr)) : null, ratingCount: dr.length };
  }).sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0));

  const P = isMobile ? "12px 14px" : "16px 24px";
  const totalRatings = ratings.length || 1;
  const starDist = [5,4,3,2,1].map(n=>({n, count:ratings.filter(r=>r.rating===n).length}));

  return (
    <div style={{overflowY:"auto"}}>
      <div style={{padding:P}}>

        {/* ── بطاقات الإحصاء ── */}
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":"repeat(4,1fr)",gap:10,marginBottom:16}}>
          {[
            {label:"إجمالي التقييمات", val:ratings.length, color:A.s, icon:"⭐"},
            {label:"المتوسط العام",     val:avg(ratings)+"★", color:"#F59E0B", icon:"📊"},
            {label:"تقييمات 5 نجوم",   val:ratings.filter(r=>r.rating===5).length, color:A.success, icon:"🏆"},
            {label:"تقييمات سيئة",     val:ratings.filter(r=>r.rating<=2).length, color:A.red, icon:"⚠️"},
          ].map((s,i)=>(
            <div key={i} style={{background:A.card,borderRadius:16,padding:"16px 14px",border:`1px solid ${A.border}`,position:"relative",overflow:"hidden"}}>
              <div style={{position:"absolute",top:0,right:0,left:0,height:3,background:s.color,borderRadius:"16px 16px 0 0"}}/>
              <div style={{fontSize:22,marginBottom:8}}>{s.icon}</div>
              <div style={{fontSize:isMobile?20:24,fontWeight:900,color:A.p,lineHeight:1}}>{s.val}</div>
              <div style={{fontSize:11,color:A.muted,marginTop:5}}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── توزيع النجوم ── */}
        <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.border}`,padding:"16px",marginBottom:16}}>
          <div style={{fontWeight:800,fontSize:13,color:A.p,marginBottom:12}}>توزيع التقييمات</div>
          {starDist.map(({n,count})=>(
            <div key={n} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
              <span style={{fontSize:12,fontWeight:700,color:"#F59E0B",width:28,flexShrink:0}}>{n}★</span>
              <div style={{flex:1,height:8,borderRadius:6,background:A.bg,overflow:"hidden"}}>
                <div style={{height:"100%",borderRadius:6,background:n>=4?"#10B981":n===3?"#F59E0B":"#EF4444",width:`${(count/totalRatings)*100}%`,transition:"width 0.5s ease"}}/>
              </div>
              <span style={{fontSize:12,fontWeight:700,color:A.muted,width:24,textAlign:"left",flexShrink:0}}>{count}</span>
            </div>
          ))}
        </div>

        {/* ── ترتيب السائقين ── */}
        {driverAvg.filter(d=>d.ratingCount>0).length>0&&(
          <div style={{background:A.card,borderRadius:16,border:`1px solid ${A.border}`,marginBottom:16,overflow:"hidden"}}>
            <div style={{padding:"14px 16px",borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:16}}>🏆</span>
              <span style={{fontWeight:800,fontSize:13,color:A.p}}>ترتيب السائقين حسب التقييم</span>
            </div>
            {driverAvg.filter(d=>d.ratingCount>0).map((d,i)=>{
              const medalBg=i===0?"linear-gradient(135deg,#F59E0B,#D97706)":i===1?"linear-gradient(135deg,#9CA3AF,#6B7280)":i===2?"linear-gradient(135deg,#B45309,#92400E)":A.bg;
              const medalColor=i<3?"white":A.muted;
              const isSelected=filterDriver===d.id;
              return (
                <div key={d.id} onClick={()=>setFilterDriver(isSelected?"":d.id)}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"12px 16px",cursor:"pointer",
                    background:isSelected?`${A.s}0D`:A.card,
                    borderRight:isSelected?`3px solid ${A.s}`:"3px solid transparent",
                    borderBottom:`1px solid ${A.border}`,transition:"all 0.15s"}}>
                  {/* رتبة */}
                  <div style={{width:30,height:30,borderRadius:"50%",background:medalBg,color:medalColor,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:13,flexShrink:0,boxShadow:i<3?"0 2px 8px rgba(0,0,0,0.15)":"none"}}>
                    {i+1}
                  </div>
                  {/* avatar */}
                  <div style={{width:36,height:36,borderRadius:"50%",background:`${A.a}20`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:15,color:A.a,flexShrink:0}}>
                    {(d.profiles?.name||"س")[0]}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:700,fontSize:13,color:A.p,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.profiles?.name||"—"}</div>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3}}>
                      <div style={{flex:1,height:5,borderRadius:4,background:A.bg}}>
                        <div style={{height:"100%",borderRadius:4,background:"#F59E0B",width:`${(d.avgRating/5)*100}%`}}/>
                      </div>
                      <span style={{fontSize:10,color:A.muted,whiteSpace:"nowrap"}}>{d.ratingCount} تقييم</span>
                    </div>
                  </div>
                  <div style={{background:`${starColor(d.avgRating)}15`,color:starColor(d.avgRating),borderRadius:10,padding:"4px 10px",fontWeight:900,fontSize:14,flexShrink:0}}>
                    {d.avgRating}★
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── فلتر وعدد ── */}
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
          <select value={filterDriver} onChange={e=>setFilterDriver(e.target.value)}
            style={{flex:1,background:A.card,border:`1.5px solid ${filterDriver?A.s:A.border}`,borderRadius:12,padding:"10px 14px",fontSize:13,color:A.p,outline:"none",fontFamily:"inherit"}}>
            <option value="">📋 كل السائقين</option>
            {drivers.filter(d=>ratings.some(r=>r.driver_id===d.id)).map(d=>(
              <option key={d.id} value={d.id}>{d.profiles?.name||"—"}</option>
            ))}
          </select>
          <div style={{background:A.card,border:`1px solid ${A.border}`,borderRadius:12,padding:"10px 14px",fontSize:12,fontWeight:700,color:A.muted,whiteSpace:"nowrap",flexShrink:0}}>
            {filtered.length} تقييم
          </div>
        </div>

        {/* ── قائمة التقييمات ── */}
        {loading?<Spinner/>:filtered.length===0?(
          <div style={{textAlign:"center",color:A.muted,padding:50}}>
            <div style={{fontSize:40,marginBottom:8}}>⭐</div>
            <div style={{fontSize:14}}>لا تقييمات تطابق الفلتر</div>
          </div>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {filtered.map(r=>(
              <div key={r.id} style={{background:A.card,borderRadius:16,border:`1px solid ${A.border}`,overflow:"hidden"}}>
                {/* شريط اللون العلوي */}
                <div style={{height:4,background:`linear-gradient(90deg,${starColor(r.rating)},${starColor(r.rating)}44)`}}/>
                <div style={{padding:isMobile?"12px 14px":"14px 18px",display:"flex",gap:12,alignItems:"flex-start"}}>
                  {/* نجمة كبيرة */}
                  <div style={{width:48,height:48,borderRadius:14,background:`${starColor(r.rating)}15`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <div style={{fontSize:18,fontWeight:900,color:starColor(r.rating),lineHeight:1}}>{r.rating}</div>
                    <div style={{fontSize:10,color:"#F59E0B"}}>★★★★★</div>
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:4}}>
                      <div style={{minWidth:0}}>
                        <div style={{fontWeight:700,fontSize:13,color:A.p,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.customer?.name||"عميل"}</div>
                        <div style={{fontSize:11,color:A.muted,marginTop:1}}>📞 {r.customer?.phone||"—"}</div>
                      </div>
                      <div style={{flexShrink:0,textAlign:"left"}}>
                        <div style={{fontSize:10,color:A.muted}}>{fDate(r.created_at)}</div>
                        <div style={{color:"#F59E0B",fontSize:12,marginTop:2}}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</div>
                      </div>
                    </div>
                    {r.comment&&(
                      <div style={{background:A.bg,borderRadius:10,padding:"8px 12px",fontSize:12,color:A.p,lineHeight:1.6,marginTop:6,borderRight:`3px solid ${A.s}`}}>
                        "{r.comment}"
                      </div>
                    )}
                    <div style={{marginTop:6,fontSize:11,color:A.muted,display:"flex",alignItems:"center",gap:6}}>
                      <span>🛵</span>
                      <span style={{color:A.p,fontWeight:600}}>{r.driver?.profiles?.name||"—"}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DriversScreen(){
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_drivers;
  const [drivers,setDrivers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showForm,setShowForm]=useState(false);
  const [form,setForm]=useState({name:"",email:"",password:"",phone:"",whatsapp:"",vehicle_type:"دراجة نارية",vehicle_model:"",plate_number:"",zone:"دمشق",commission_rate:"5"});
  const [avatarFile,setAvatarFile]=useState(null);
  const [vehicleFile,setVehicleFile]=useState(null);
  const [avatarPreview,setAvatarPreview]=useState(null);
  const [vehiclePreview,setVehiclePreview]=useState(null);
  const [saving,setSaving]=useState(false);
  const [err,setErr]=useState("");
  const [toast,setToast]=useState("");

  const loadDrivers=()=>{setLoading(true);adminGetDrivers().then(setDrivers).catch(console.error).finally(()=>setLoading(false));};
  useEffect(()=>{loadDrivers();},[]);
  const showToast=(msg)=>{setToast(msg);setTimeout(()=>setToast(""),4000);};

  const pickFile=(setter,previewSetter)=>e=>{const f=e.target.files[0];if(!f)return;setter(f);previewSetter(URL.createObjectURL(f));};

  const uploadImg=async(file,bucket,path)=>{
    if(!file)return null;
    const ext=file.name.split(".").pop();
    const name=`${path}_${Date.now()}.${ext}`;
    const {error}=await supabase.storage.from(bucket).upload(name,file,{upsert:true});
    if(error)throw error;
    const {data}=supabase.storage.from(bucket).getPublicUrl(name);
    return data.publicUrl;
  };

  const createDriver=async()=>{
    if(!form.name||!form.email||!form.password||!form.phone){setErr("الاسم والإيميل وكلمة المرور والهاتف مطلوبة");return;}
    if(!form.email.includes("@")){setErr("الإيميل غير صالح — مثال: driver1@mazajik.sy");return;}
    if(form.password.length<6){setErr("كلمة المرور 6 أحرف على الأقل");return;}
    setSaving(true);setErr("");
    try{
      const {data:authData,error:authErr}=await supabase.auth.signUp({email:form.email,password:form.password,options:{data:{name:form.name,phone:form.phone,role:"driver"}}});
      if(authErr)throw authErr;
      const userId=authData?.user?.id;
      if(!userId)throw new Error("فشل إنشاء المستخدم — تأكد من إيقاف تأكيد الإيميل");
      const [avatarUrl,vehicleUrl]=await Promise.all([uploadImg(avatarFile,"avatars",`driver_${userId}`),uploadImg(vehicleFile,"vehicles",`vehicle_${userId}`)]);
      await supabase.from("profiles").upsert({id:userId,name:form.name,phone:form.phone,whatsapp:form.whatsapp,role:"driver",avatar_url:avatarUrl});
      await supabase.from("drivers").upsert({id:userId,vehicle_type:form.vehicle_type,vehicle_model:form.vehicle_model,plate_number:form.plate_number,zone:form.zone,is_available:false,is_active:true,avatar_url:avatarUrl,vehicle_image:vehicleUrl,whatsapp:form.whatsapp,commission_rate:parseFloat(form.commission_rate)||5});
      await adminGetDrivers().then(setDrivers);
      setShowForm(false);
      setForm({name:"",email:"",password:"",phone:"",whatsapp:"",vehicle_type:"دراجة نارية",vehicle_model:"",plate_number:"",zone:"دمشق",commission_rate:"5"});
      setAvatarFile(null);setVehicleFile(null);setAvatarPreview(null);setVehiclePreview(null);
      showToast(`✅ تم إنشاء حساب السائق "${form.name}" بنجاح!`);
    }catch(e){setErr(e.message);}
    finally{setSaving(false);}
  };

  const toggleDriver=async(id,cur)=>{await supabase.from("drivers").update({is_active:!cur}).eq("id",id);setDrivers(prev=>prev.map(d=>d.id===id?{...d,is_active:!cur}:d));};
  const set=k=>e=>setForm(prev=>({...prev,[k]:e.target.value}));

  return (
    <div>
      <Toast msg={toast}/>
      <TopBar title="إدارة السائقين" extra={canAdd&&<button onClick={()=>{setShowForm(!showForm);setErr("");}} style={{background:A.s,color:"white",borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>{showForm?"إغلاق ✕":"+ سائق جديد"}</button>}/>

      {showForm&&(
        <div style={{background:A.bg,padding:"20px 24px",borderBottom:`1px solid ${A.border}`}}>
          <div style={{background:A.card,borderRadius:20,padding:24,maxWidth:700,boxShadow:"0 4px 20px rgba(0,0,0,0.08)"}}>
            <div style={{fontWeight:800,fontSize:16,color:A.p,marginBottom:20}}>إنشاء حساب سائق جديد 🛵</div>
            {err&&<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:10,padding:"10px 14px",color:"#991B1B",fontSize:13,marginBottom:16}}>⚠️ {err}</div>}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
              {[{file:avatarFile,preview:avatarPreview,setter:setAvatarFile,pSetter:setAvatarPreview,label:"صورة السائق",icon:"👤",bucket:"avatars"},{file:vehicleFile,preview:vehiclePreview,setter:setVehicleFile,pSetter:setVehiclePreview,label:"صورة المركبة",icon:"🚗",bucket:"vehicles"}].map((item,i)=>(
                <div key={i}>
                  <div style={{fontSize:13,fontWeight:600,color:A.p,marginBottom:8}}>{item.label}</div>
                  <label style={{display:"block",cursor:"pointer"}}>
                    <div style={{height:140,borderRadius:14,border:`2px dashed ${item.preview?A.s:A.border}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflow:"hidden",background:A.bg}}>
                      {item.preview?<img src={item.preview} style={{width:"100%",height:"100%",objectFit:"cover"}} alt="preview"/>:<><div style={{fontSize:36,marginBottom:8}}>{item.icon}</div><div style={{fontSize:12,color:A.muted}}>اضغط لرفع صورة</div></>}
                    </div>
                    <input type="file" accept="image/*" onChange={pickFile(item.setter,item.pSetter)} style={{display:"none"}}/>
                  </label>
                </div>
              ))}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
              {[{k:"name",l:"الاسم الكامل *",p:"محمد أحمد السيد"},{k:"phone",l:"رقم الهاتف *",p:"+963 9XX XXX XXX"},{k:"whatsapp",l:"رقم واتساب",p:"+963 9XX XXX XXX"},{k:"email",l:"الإيميل *",p:"driver1@mazajik.sy"},{k:"password",l:"كلمة المرور *",p:"••••••••",t:"password"},{k:"vehicle_model",l:"موديل المركبة *",p:"دايهاتسو شاريد"},{k:"plate_number",l:"رقم اللوحة *",p:"ABC 1234"},{k:"zone",l:"منطقة التوصيل",p:"دمشق"},{k:"commission_rate",l:"💎 نسبة المنصة (%)",p:"5",t:"number"}].map(f=>(<div key={f.k}><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>{f.l}</label><input value={form[f.k]} onChange={set(f.k)} type={f.t||"text"} placeholder={f.p} style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/></div>))}
            </div>
            <div style={{marginBottom:20}}><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>نوع المركبة</label><select value={form.vehicle_type} onChange={set("vehicle_type")} style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}><option>دراجة نارية</option><option>سيارة صغيرة</option><option>دراجة هوائية</option><option>مشياً على الأقدام</option></select></div>
            <button onClick={createDriver} disabled={saving} style={{width:"100%",background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",borderRadius:14,padding:"14px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>{saving?"جارٍ الإنشاء...":"إنشاء حساب السائق ✓"}</button>
          </div>
        </div>
      )}

      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
            {drivers.map(d=>(
              <div key={d.id} style={{background:A.card,borderRadius:18,padding:18,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",opacity:d.is_active?1:0.5}}>
                <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
                  {d.avatar_url?<img src={d.avatar_url} style={{width:52,height:52,borderRadius:"50%",objectFit:"cover",border:`2px solid ${A.a}`}} alt="avatar"/>:<div style={{width:52,height:52,borderRadius:"50%",background:`${A.a}20`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:22,color:A.a}}>{(d.profiles?.name||"س")[0]}</div>}
                  <div style={{flex:1}}><div style={{fontWeight:700,fontSize:14,color:A.p}}>{d.profiles?.name||"—"}</div><div style={{fontSize:11,color:A.muted}}>📞 {d.profiles?.phone||"—"}</div>{d.whatsapp&&<div style={{fontSize:11,color:"#25D366"}}>💬 {d.whatsapp}</div>}</div>
                  <Toggle on={d.is_active} onChange={()=>toggleDriver(d.id,d.is_active)}/>
                </div>
                {d.vehicle_image&&<img src={d.vehicle_image} style={{width:"100%",height:100,objectFit:"cover",borderRadius:10,marginBottom:10}} alt="vehicle"/>}
                <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap"}}><Badge label={d.is_available?"متاح":"غير متاح"} color={d.is_available?A.success:A.muted}/><Badge label={d.is_active?"نشط":"معطّل"} color={d.is_active?A.s:A.red}/></div>
                <div style={{fontSize:12,color:A.muted}}>🚗 {d.vehicle_model||"—"} • {d.plate_number||"—"}</div>
                <div style={{fontSize:12,color:A.muted,marginTop:3}}>📦 {d.total_orders||0} طلب • ⭐ {d.total_orders>0?(d.rating||"—"):"جديد"}</div>
              </div>
            ))}
          </div>
          {drivers.length===0&&<div style={{textAlign:"center",color:A.muted,padding:40}}><div style={{fontSize:48}}>🛵</div><div style={{marginTop:8}}>لا يوجد سائقون بعد</div></div>}
        </div>
      )}
    </div>
  );
}

function OffersScreen(){
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_offers;
  const [offers,setOffers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({code:"",title:"",discount_type:"percent",discount_value:"",min_order:"0",max_uses:"200"});
  useEffect(()=>{getActiveOffers().then(setOffers).catch(console.error).finally(()=>setLoading(false));},[]);
  const add=async()=>{try{const d=await createOffer({code:form.code.toUpperCase(),title:form.title,discount_type:form.discount_type,discount_value:parseInt(form.discount_value),min_order:parseInt(form.min_order)||0,max_uses:parseInt(form.max_uses)||200});setOffers(prev=>[d,...prev]);setShowAdd(false);}catch(e){console.error(e.message);}};
  return (
    <div>
      <TopBar title="إدارة العروض" extra={canAdd&&<button onClick={()=>setShowAdd(!showAdd)} style={{background:A.s,color:"white",borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>+ إضافة عرض</button>}/>
      {showAdd&&(<div style={{background:A.bg,padding:"16px 24px",borderBottom:`1px solid ${A.border}`}}><div style={{background:A.card,borderRadius:16,padding:18,maxWidth:500,border:`1.5px solid ${A.s}`}}><div style={{fontWeight:700,fontSize:14,color:A.p,marginBottom:14}}>عرض جديد</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>{[{k:"code",l:"الكود",p:"SUMMER20"},{k:"title",l:"الوصف",p:"خصم..."},{k:"discount_value",l:"القيمة",p:"20"},{k:"min_order",l:"حد أدنى",p:"0"},{k:"max_uses",l:"استخدامات",p:"200"}].map(f=>(<div key={f.k}><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:4}}>{f.l}</label><input value={form[f.k]} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))} placeholder={f.p} style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:8,padding:"8px 10px",fontSize:13,color:A.p,outline:"none"}}/></div>))}<div><label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:4}}>النوع</label><select value={form.discount_type} onChange={e=>setForm(p=>({...p,discount_type:e.target.value}))} style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:8,padding:"8px 10px",fontSize:13,color:A.p,outline:"none"}}><option value="percent">نسبة (%)</option><option value="fixed">ثابت (ل.س)</option><option value="free_delivery">توصيل مجاني</option></select></div></div><button onClick={add} style={{marginTop:14,background:A.s,color:"white",borderRadius:10,padding:"10px 20px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>حفظ ✓</button></div></div>)}
      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:680}}>
            <thead><tr>{["الكود","الوصف","النوع","القيمة","الاستخدامات","الحالة"].map(h=>(<th key={h} style={{textAlign:"right",padding:"10px 12px",fontSize:12,fontWeight:700,color:A.muted,borderBottom:`2px solid ${A.border}`,background:A.bg}}>{h}</th>))}</tr></thead>
            <tbody>{offers.map(o=>(<tr key={o.id} style={{borderBottom:`1px solid ${A.border}`}}><td style={{padding:"12px",fontWeight:800,fontSize:14,color:A.p,letterSpacing:1}}>{o.code}</td><td style={{padding:"12px",fontSize:13,color:A.muted}}>{o.title}</td><td style={{padding:"12px"}}><Badge label={o.discount_type==="percent"?"نسبة":o.discount_type==="fixed"?"ثابت":"توصيل"} color={A.s}/></td><td style={{padding:"12px",fontWeight:700,color:A.success}}>{o.discount_type==="percent"?`${o.discount_value}%`:fp(o.discount_value)}</td><td style={{padding:"12px",fontSize:13,color:A.muted}}>{o.used_count}/{o.max_uses}</td><td style={{padding:"12px"}}><Badge label={o.is_active?"نشط":"معطّل"} color={o.is_active?A.success:A.red}/></td></tr>))}</tbody>
          </table></div>
          {offers.length===0&&<div style={{textAlign:"center",color:A.muted,padding:40}}>لا توجد عروض</div>}
        </div>
      )}
    </div>
  );
}

function ReportsScreen({orders,stats}){
  const completed=orders.filter(o=>o.status==="delivered");
  const cancelled=orders.filter(o=>o.status==="cancelled");
  const conversionRate=orders.length>0?((completed.length/orders.length)*100).toFixed(1):0;
  const avgOrder=completed.length>0?Math.floor(completed.reduce((s,o)=>s+o.total,0)/completed.length):0;
  const byDay=completed.reduce((acc,o)=>{const d=new Date(o.created_at).toLocaleDateString("ar-SY",{weekday:"long"});acc[d]=(acc[d]||0)+o.total;return acc;},{});
  const maxVal=Math.max(...Object.values(byDay),1);
  return (
    <div>
      <TopBar title="التقارير والتحليلات 📊"/>
      <div style={{padding:"20px 24px"}}>
        <div className="admin-stats-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:14,marginBottom:24}}>
          {[{val:fp(stats?.totalRevenue||0),lbl:"إجمالي الإيرادات",c:A.success},{val:stats?.totalOrders||0,lbl:"إجمالي الطلبات",c:A.s},{val:`${conversionRate}%`,lbl:"معدل الإتمام",c:A.blue},{val:fp(avgOrder),lbl:"متوسط قيمة الطلب",c:A.a}].map((s,i)=>(<div key={i} style={{background:A.card,borderRadius:16,padding:"16px 18px",boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}}><div style={{fontSize:22,fontWeight:800,color:s.c}}>{s.val}</div><div style={{fontSize:12,color:A.muted,marginTop:4}}>{s.lbl}</div></div>))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:16}}>
          <div style={{background:A.card,borderRadius:18,padding:20,boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}} className="mz-card-in">
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16}}><span style={{fontSize:18}}>📈</span><span style={{fontWeight:800,fontSize:15,color:A.p}}>الإيرادات حسب اليوم</span></div>
            {Object.keys(byDay).length===0
              ? <div style={{textAlign:"center",color:A.muted,padding:30}}>لا توجد بيانات بعد</div>
              : (()=>{
                  const data=Object.entries(byDay).slice(0,7);
                  const W=Math.max(data.length*66,260),H=210,pad=30,bw=32;
                  const max=Math.max(...data.map(d=>d[1]),1);
                  const gap=data.length>1?(W-pad*2-bw*data.length)/(data.length-1):0;
                  return (
                    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",height:"auto",overflow:"visible"}}>
                      <defs><linearGradient id="mzBarG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FA097F"/><stop offset="100%" stopColor="#C20899"/></linearGradient></defs>
                      {[0.25,0.5,0.75,1].map((g,i)=>(<line key={i} x1={pad} y1={pad+(H-pad*2)*(1-g)} x2={W-pad} y2={pad+(H-pad*2)*(1-g)} stroke="#EFEAF5" strokeWidth="1"/>))}
                      {data.map(([day,val],i)=>{
                        const bh=Math.max((val/max)*(H-pad*2),3),x=pad+i*(bw+gap),y=H-pad-bh;
                        return (<g key={day}>
                          <rect className="mz-bar" style={{animationDelay:`${i*0.08}s`}} x={x} y={y} width={bw} height={bh} rx="8" fill="url(#mzBarG)"/>
                          <text x={x+bw/2} y={y-7} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={A.p}>{val>=1000?Math.round(val/1000)+"k":val}</text>
                          <text x={x+bw/2} y={H-pad+15} textAnchor="middle" fontSize="9" fill={A.muted}>{day}</text>
                        </g>);
                      })}
                    </svg>
                  );
                })()}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div style={{background:A.card,borderRadius:18,padding:18,boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}} className="mz-card-in"><div style={{fontWeight:800,fontSize:14,color:A.p,marginBottom:14}}>🍩 حالة الطلبات</div>{(()=>{
              const segs=[{l:"مكتملة",v:completed.length,c:A.success},{l:"ملغاة",v:cancelled.length,c:A.red},{l:"معلقة",v:stats?.pendingOrders||0,c:A.a},{l:"قيد التوصيل",v:orders.filter(o=>o.status==="on_the_way").length,c:A.s}];
              const total=segs.reduce((s,x)=>s+x.v,0)||1,R=52,C=2*Math.PI*R;let acc=0;
              return (<div style={{display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}}>
                <svg width="130" height="130" viewBox="0 0 130 130" style={{flexShrink:0}}>
                  <circle cx="65" cy="65" r={R} fill="none" stroke="#F0ECF6" strokeWidth="15"/>
                  {segs.map((s,i)=>{const len=(s.v/total)*C,rot=(acc/total)*360-90;acc+=s.v;if(s.v<=0)return null;return (<circle key={i} className="mz-donut-seg" style={{"--mz-len":len,animationDelay:`${i*0.15}s`}} cx="65" cy="65" r={R} fill="none" stroke={s.c} strokeWidth="15" strokeLinecap="round" strokeDasharray={`${len} ${C-len}`} transform={`rotate(${rot} 65 65)`}/>);})}
                  <text x="65" y="61" textAnchor="middle" fontSize="23" fontWeight="800" fill={A.p}>{total}</text>
                  <text x="65" y="79" textAnchor="middle" fontSize="10" fill={A.muted}>طلب</text>
                </svg>
                <div style={{flex:1,minWidth:120}}>{segs.map((s,i)=>(<div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"5px 0"}}><span style={{display:"flex",alignItems:"center",gap:7,fontSize:12.5,color:A.muted}}><span style={{width:10,height:10,borderRadius:3,background:s.c,display:"inline-block"}}/>{s.l}</span><span style={{fontWeight:800,color:s.c,fontSize:13}}>{s.v}</span></div>))}</div>
              </div>);
            })()}</div>
            <div style={{background:A.card,borderRadius:18,padding:18}}><div style={{fontWeight:700,fontSize:14,color:A.p,marginBottom:10}}>إحصائيات المنصة</div><div style={{fontSize:13,color:A.muted,lineHeight:2}}><div>👥 عملاء: <strong style={{color:A.p}}>{stats?.totalCustomers||0}</strong></div><div>🏪 متاجر: <strong style={{color:A.p}}>{stats?.totalStores||0}</strong></div><div>🛵 سائقون: <strong style={{color:A.p}}>{stats?.totalDrivers||0}</strong></div></div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComplaintsTab({isMobile}){
  const [complaints,setComplaints]=useState([]);
  const [loading,setLoading]=useState(true);
  const [selected,setSelected]=useState(null);
  const [response,setResponse]=useState("");
  const [saving,setSaving]=useState(false);
  const [toast,setToast]=useState("");

  const load=()=>{setLoading(true);adminGetAllComplaints().then(setComplaints).catch(console.error).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);
  const showToast=(m)=>{setToast(m);setTimeout(()=>setToast(""),4000);};

  const respond=async(status)=>{
    if(!selected)return;
    setSaving(true);
    try{
      await adminRespondComplaint(selected.id,response,status);
      await load();
      setSelected(null);setResponse("");
      showToast(status==="resolved"?"✅ تم حل الشكوى":"⚠️ تم إغلاق الشكوى");
    }catch(e){showToast("⚠️ "+e.message);}
    finally{setSaving(false);}
  };

  const SC={pending:A.a, in_review:A.blue, resolved:A.success, closed:A.muted};
  const SL={pending:"جديدة", in_review:"قيد المراجعة", resolved:"محلولة", closed:"مغلقة"};
  const SI={pending:"⏳", in_review:"👀", resolved:"✅", closed:"❌"};
  const [filterStatus, setFilterStatus] = useState("all");
  const displayed = filterStatus==="all" ? complaints : complaints.filter(c=>c.status===filterStatus);

  return (
    <div>
      {toast&&<Toast msg={toast} color={A.success}/>}

      {/* modal تفاصيل الشكوى */}
      {selected&&(
        <div style={{position:"fixed",inset:0,background:"rgba(15,11,40,0.6)",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:isMobile?12:20}}>
          <div style={{background:A.card,borderRadius:22,width:"min(560px,96vw)",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 80px rgba(0,0,0,0.3)",display:"flex",flexDirection:"column"}}>
            {/* header */}
            <div style={{padding:"18px 20px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:36,height:36,borderRadius:10,background:`${SC[selected.status]||A.muted}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>
                  {SI[selected.status]||"📮"}
                </div>
                <div>
                  <div style={{fontWeight:800,fontSize:15,color:A.p}}>تفاصيل الشكوى</div>
                  <div style={{fontSize:11,color:SC[selected.status]||A.muted,fontWeight:700}}>{SL[selected.status]||"—"}</div>
                </div>
              </div>
              <button onClick={()=>setSelected(null)} style={{width:32,height:32,borderRadius:"50%",background:`${A.red}15`,color:A.red,border:"none",cursor:"pointer",fontSize:16,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
            </div>
            <div style={{padding:"16px 20px",display:"flex",flexDirection:"column",gap:14,flex:1}}>
              {/* بيانات العميل */}
              <div style={{background:`linear-gradient(135deg,${A.dark},#3E006A)`,borderRadius:14,padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
                <div style={{width:42,height:42,borderRadius:"50%",background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:800,fontSize:18,flexShrink:0}}>
                  {(selected.profiles?.name||"ع")[0]}
                </div>
                <div>
                  <div style={{color:"white",fontWeight:700,fontSize:14}}>{selected.profiles?.name||"—"}</div>
                  <div style={{color:"rgba(255,255,255,0.6)",fontSize:12,marginTop:2}}>📞 {selected.profiles?.phone||"—"}</div>
                </div>
                <div style={{marginRight:"auto",flexShrink:0}}>
                  <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",marginBottom:2}}>التاريخ</div>
                  <div style={{color:"rgba(255,255,255,0.85)",fontSize:11}}>{fDT(selected.created_at)}</div>
                </div>
              </div>
              {/* الموضوع */}
              <div>
                <div style={{fontSize:11,color:A.muted,fontWeight:600,marginBottom:5,textTransform:"uppercase",letterSpacing:"0.5px"}}>الموضوع</div>
                <div style={{fontWeight:800,fontSize:15,color:A.p}}>{selected.subject}</div>
              </div>
              {/* الوصف */}
              <div>
                <div style={{fontSize:11,color:A.muted,fontWeight:600,marginBottom:5,textTransform:"uppercase",letterSpacing:"0.5px"}}>الوصف</div>
                <div style={{fontSize:13,color:A.p,lineHeight:1.8,background:A.bg,padding:"12px 14px",borderRadius:12,borderRight:`3px solid ${A.s}`}}>
                  {selected.description||"—"}
                </div>
              </div>
              {/* صورة مرفقة */}
              {selected.image_url&&(
                <div>
                  <div style={{fontSize:11,color:A.muted,fontWeight:600,marginBottom:6,textTransform:"uppercase",letterSpacing:"0.5px"}}>صورة مرفقة</div>
                  <img src={selected.image_url} style={{width:"100%",borderRadius:14,maxHeight:260,objectFit:"cover"}} alt="complaint"/>
                </div>
              )}
              {/* رد سابق */}
              {selected.admin_response&&(
                <div style={{background:`${A.success}10`,border:`1px solid ${A.success}30`,borderRadius:12,padding:"12px 14px"}}>
                  <div style={{fontSize:11,color:A.success,fontWeight:700,marginBottom:6}}>✅ الرد السابق</div>
                  <div style={{fontSize:13,color:A.p,lineHeight:1.7}}>{selected.admin_response}</div>
                </div>
              )}
              {/* خانة الرد */}
              <div>
                <div style={{fontSize:11,color:A.muted,fontWeight:600,marginBottom:6,textTransform:"uppercase",letterSpacing:"0.5px"}}>ردك على العميل</div>
                <textarea value={response} onChange={e=>setResponse(e.target.value)} placeholder="اكتب ردك هنا..." rows={3}
                  style={{width:"100%",background:A.bg,border:`1.5px solid ${response?A.s:A.border}`,borderRadius:12,padding:"10px 14px",fontSize:13,color:A.p,outline:"none",resize:"vertical",fontFamily:"inherit",transition:"border 0.2s"}}/>
              </div>
              {/* أزرار الإجراء */}
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>respond("resolved")} disabled={saving||!response.trim()}
                  style={{flex:2,background:saving||!response.trim()?A.border:`linear-gradient(135deg,${A.success},#059669)`,color:"white",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:"none",cursor:saving||!response.trim()?"default":"pointer",opacity:saving?0.7:1}}>
                  ✅ حل الشكوى
                </button>
                <button onClick={()=>respond("closed")} disabled={saving}
                  style={{flex:1,background:A.bg,color:A.muted,borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:`1.5px solid ${A.border}`,cursor:"pointer",opacity:saving?0.7:1}}>
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* فلاتر الحالة */}
      <div style={{padding:"12px 14px",background:A.card,borderBottom:`1px solid ${A.border}`,display:"flex",gap:8,overflowX:"auto",WebkitOverflowScrolling:"touch",scrollbarWidth:"none"}}>
        {[{k:"all",l:"الكل",c:A.muted},...Object.keys(SL).map(k=>({k,l:SL[k],c:SC[k]}))].map(f=>(
          <button key={f.k} onClick={()=>setFilterStatus(f.k)}
            style={{display:"flex",alignItems:"center",gap:5,padding:"7px 14px",borderRadius:20,border:"none",cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,fontSize:12,fontWeight:700,transition:"all 0.2s",
              background:filterStatus===f.k?f.c:"transparent",
              color:filterStatus===f.k?"white":A.muted}}>
            {f.k!=="all"&&<span>{SI[f.k]}</span>}
            {f.l}
            <span style={{background:filterStatus===f.k?"rgba(255,255,255,0.25)":`${f.c}18`,color:filterStatus===f.k?"white":f.c,borderRadius:10,padding:"1px 7px",fontSize:11}}>
              {f.k==="all"?complaints.length:complaints.filter(c=>c.status===f.k).length}
            </span>
          </button>
        ))}
      </div>

      {loading?<Spinner/>:displayed.length===0?(
        <div style={{textAlign:"center",color:A.muted,padding:60}}>
          <div style={{fontSize:48,marginBottom:8}}>📮</div>
          <div style={{fontSize:14}}>لا توجد شكاوى</div>
        </div>
      ):(
        <div style={{padding:isMobile?"12px 14px":"16px 24px",display:"flex",flexDirection:"column",gap:10}}>
          {displayed.map(c=>{
            const sc=SC[c.status]||A.muted;
            return (
              <div key={c.id} onClick={()=>{setSelected(c);setResponse(c.admin_response||"");}}
                style={{background:A.card,borderRadius:16,cursor:"pointer",border:`1px solid ${A.border}`,overflow:"hidden",transition:"all 0.2s",boxShadow:"0 2px 8px rgba(0,0,0,0.04)"}}>
                {/* شريط الحالة */}
                <div style={{height:3,background:sc}}/>
                <div style={{padding:isMobile?"12px 14px":"14px 18px"}}>
                  <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
                    {/* أيقونة الحالة */}
                    <div style={{width:40,height:40,borderRadius:12,background:`${sc}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>
                      {SI[c.status]||"📮"}
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,marginBottom:4}}>
                        <div style={{fontWeight:800,fontSize:13,color:A.p,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.subject}</div>
                        <span style={{background:`${sc}15`,color:sc,fontSize:10,fontWeight:700,borderRadius:20,padding:"3px 9px",flexShrink:0,whiteSpace:"nowrap"}}>{SL[c.status]||c.status}</span>
                      </div>
                      <div style={{fontSize:11,color:A.muted,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                        <span>👤 {c.profiles?.name||"—"}</span>
                        <span>•</span>
                        <span>{fDT(c.created_at)}</span>
                        {c.image_url&&<span style={{color:A.s}}>📎 صورة</span>}
                      </div>
                      {c.description&&(
                        <div style={{fontSize:12,color:A.muted,marginTop:6,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",lineHeight:1.5}}>
                          {c.description}
                        </div>
                      )}
                      {c.admin_response&&(
                        <div style={{marginTop:7,fontSize:11,color:A.success,display:"flex",alignItems:"center",gap:5,fontWeight:700}}>
                          <span>✅</span><span>تم الرد على هذه الشكوى</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ScheduledOrdersScreen(){
  const [orders,setOrders]=useState([]);
  const [loading,setLoading]=useState(true);
  const [selected,setSelected]=useState(null);
  const [adminNotes,setAdminNotes]=useState("");
  const [toast,setToast]=useState("");

  const load=()=>{setLoading(true);adminGetScheduledOrders().then(setOrders).catch(console.error).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);
  const showToast=(m)=>{setToast(m);setTimeout(()=>setToast(""),4000);};

  const updateStatus=async(status)=>{
    if(!selected)return;
    try{
      await adminUpdateScheduledOrder(selected.id,status,adminNotes);
      if(status==="approved"&&selected.profiles?.phone){
        const phone=selected.profiles.phone.replace(/[^\d]/g,"");
        const msg=encodeURIComponent(`مرحباً ${selected.profiles.name||""} 👋\n\nتم استلام طلبك المؤجل لتاريخ ${selected.event_date}.\nبإمكانك التواصل معنا لإتمام التفاصيل.\n\nمزاجيك 🧃`);
        window.open(`https://wa.me/${phone}?text=${msg}`,"_blank");
      }
      await load();
      setSelected(null);setAdminNotes("");
      showToast(status==="approved"?"✅ تمت الموافقة":"⚠️ تم الرفض");
    }catch(e){showToast("⚠️ "+e.message);}
  };

  const statusColors={pending:A.a,approved:A.success,rejected:A.red,delivered:A.blue,cancelled:A.muted};
  const statusLabels={pending:"⏳ جديد",approved:"✅ مقبول",rejected:"❌ مرفوض",delivered:"🎉 تم",cancelled:"إلغاء"};

  return (
    <div>
      {toast&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#ECFDF5",border:"2px solid #10B981",borderRadius:16,padding:"14px 24px",fontSize:14,fontWeight:700,color:"#065F46",zIndex:9999,boxShadow:"0 8px 30px rgba(16,185,129,0.25)"}}>{toast}</div>}
      <TopBar title="الطلبات المؤجلة (أعراس ومناسبات)" extra={<span style={{fontSize:13,color:A.muted}}>{orders.length} طلب</span>}/>
      {selected&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div style={{background:A.card,borderRadius:20,width:"min(580px,94vw)",maxHeight:"88vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,background:A.card,zIndex:1}}>
              <div>
                <div style={{fontWeight:800,fontSize:16,color:A.p}}>طلب مؤجل {selected.order_number}</div>
                <div style={{fontSize:12,color:A.muted,marginTop:3}}>🎉 {selected.event_type||"مناسبة"} • {selected.event_date}</div>
              </div>
              <button onClick={()=>setSelected(null)} style={{width:30,height:30,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",fontSize:16}}>✕</button>
            </div>
            <div style={{padding:"16px 24px"}}>
              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:14}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:8}}>👤 بيانات العميل</div>
                <div style={{fontSize:13,color:A.p}}>{selected.profiles?.name||"—"} • 📞 {selected.profiles?.phone||"—"}</div>
                <div style={{fontSize:12,color:A.muted,marginTop:4}}>📍 {selected.delivery_address||"—"}</div>
              </div>
              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:14}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>📅 تفاصيل المناسبة</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,fontSize:13}}>
                  <div><span style={{color:A.muted}}>التاريخ: </span><span style={{fontWeight:600,color:A.p}}>{selected.event_date}</span></div>
                  <div><span style={{color:A.muted}}>الوقت: </span><span style={{fontWeight:600,color:A.p}}>{selected.event_time||"—"}</span></div>
                  <div style={{gridColumn:"span 2"}}><span style={{color:A.muted}}>النوع: </span><span style={{fontWeight:600,color:A.p}}>{selected.event_type||"—"}</span></div>
                </div>
              </div>
              <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:14}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p,marginBottom:10}}>📦 الأصناف المطلوبة</div>
                {selected.items?.map((item,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:i<selected.items.length-1?`1px solid ${A.border}`:"none",fontSize:13}}>
                    <span>{item.emoji||""} {item.name} × {item.quantity}</span>
                    <span style={{fontWeight:600,color:A.p}}>{(item.price*item.quantity).toLocaleString()} ل.س</span>
                  </div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",paddingTop:8,marginTop:4,borderTop:`2px solid ${A.border}`,fontWeight:800,fontSize:14,color:A.p}}>
                  <span>الإجمالي التقريبي</span><span style={{color:A.success}}>{(selected.subtotal||0).toLocaleString()} ل.س</span>
                </div>
              </div>
              {selected.notes&&(
                <div style={{background:A.bg,borderRadius:14,padding:"12px 16px",marginBottom:14}}>
                  <div style={{fontSize:12,color:A.muted,marginBottom:4}}>ملاحظات العميل</div>
                  <div style={{fontSize:13,color:A.p,lineHeight:1.7}}>{selected.notes}</div>
                </div>
              )}
              <div style={{marginBottom:14}}>
                <div style={{fontSize:12,fontWeight:600,color:A.p,marginBottom:6}}>ملاحظات الإدارة (اختياري)</div>
                <textarea value={adminNotes} onChange={e=>setAdminNotes(e.target.value)} placeholder="ملاحظات..." rows={3}
                  style={{width:"100%",background:A.bg,border:`1px solid ${A.border}`,borderRadius:12,padding:"10px 14px",fontSize:13,color:A.p,outline:"none",resize:"vertical"}}/>
              </div>
              {selected.status==="pending"&&(
                <div style={{display:"flex",gap:10}}>
                  <button onClick={()=>updateStatus("approved")} style={{flex:2,background:`linear-gradient(135deg,${A.success},#059669)`,color:"white",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>✅ قبول + واتساب</button>
                  <button onClick={()=>updateStatus("rejected")} style={{flex:1,background:"#FEE2E2",color:A.red,borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:`1.5px solid ${A.red}`,cursor:"pointer"}}>رفض</button>
                </div>
              )}
              {selected.status==="approved"&&(
                <button onClick={()=>updateStatus("delivered")} style={{width:"100%",background:A.blue,color:"white",borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>🎉 تم التسليم</button>
              )}
            </div>
          </div>
        </div>
      )}
      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          {orders.length===0?(
            <div style={{textAlign:"center",color:A.muted,padding:60}}>
              <div style={{fontSize:48,marginBottom:8}}>📅</div>
              <div>لا توجد طلبات مؤجلة</div>
            </div>
          ):(
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
              {orders.map(o=>(
                <div key={o.id} onClick={()=>{setSelected(o);setAdminNotes(o.admin_notes||"");}}
                  style={{background:A.card,borderRadius:16,padding:16,cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:`1px solid ${A.border}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:14,color:A.p}}>🎉 {o.event_type||"مناسبة"}</div>
                      <div style={{fontSize:12,color:A.muted,marginTop:2}}>📅 {o.event_date} • {o.event_time||""}</div>
                    </div>
                    <Badge label={statusLabels[o.status]||o.status} color={statusColors[o.status]||A.muted}/>
                  </div>
                  <div style={{fontSize:12,color:A.muted,marginBottom:6}}>👤 {o.profiles?.name||"—"}</div>
                  <div style={{fontSize:12,color:A.muted}}>📦 {o.items?.length||0} صنف</div>
                  <div style={{fontSize:13,fontWeight:700,color:A.success,marginTop:6}}>{(o.subtotal||0).toLocaleString()} ل.س</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VipRewardsScreen(){
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_vip;
  const [rewards,setRewards]=useState([]);
  const [loading,setLoading]=useState(true);
  const [checking,setChecking]=useState(false);
  const [toast,setToast]=useState("");

  const load=()=>{setLoading(true);adminGetAllVipRewards().then(setRewards).catch(console.error).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);

  const runCheck=async()=>{
    setChecking(true);
    try{
      const newRewards=await checkVipRewards();
      await load();
      setToast(newRewards?.length>0?`🎉 تم إنشاء ${newRewards.length} مكافأة جديدة!`:"✅ لا يوجد عملاء جدد تجاوزوا المليون");
      setTimeout(()=>setToast(""),5000);
    }catch(e){setToast("⚠️ "+e.message);}
    finally{setChecking(false);}
  };

  return (
    <div>
      {toast&&<div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:"#ECFDF5",border:"2px solid #10B981",borderRadius:16,padding:"14px 24px",fontSize:14,fontWeight:700,color:"#065F46",zIndex:9999,boxShadow:"0 8px 30px rgba(16,185,129,0.25)"}}>{toast}</div>}
      <TopBar title="عملاء VIP" extra={
        canAdd&&<button onClick={runCheck} disabled={checking} style={{background:A.s,color:"white",borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer",opacity:checking?0.7:1}}>
          {checking?"جارٍ الفحص...":"🎁 فحص المكافآت الشهرية"}
        </button>
      }/>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 24px"}}>
          <div style={{background:`linear-gradient(135deg,${A.p},#3E006A)`,borderRadius:20,padding:24,marginBottom:20,color:"white"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:14,color:"rgba(255,255,255,0.6)"}}>👑 إجمالي المكافآت</div>
                <div style={{fontSize:28,fontWeight:900,marginTop:6}}>{rewards.length}</div>
                <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",marginTop:4}}>العملاء المتميزون</div>
              </div>
              <div style={{fontSize:60}}>🎁</div>
            </div>
          </div>
          {rewards.length===0?(
            <div style={{textAlign:"center",color:A.muted,padding:60}}>
              <div style={{fontSize:48,marginBottom:8}}>🎁</div>
              <div>لا توجد مكافآت بعد</div>
              <div style={{fontSize:12,marginTop:6}}>اضغط "فحص المكافآت" لإنشاء مكافآت للعملاء الذين تجاوزوا المليون الشهر الماضي</div>
            </div>
          ):(
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
              {rewards.map(r=>(
                <div key={r.id} style={{background:A.card,borderRadius:16,padding:16,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",border:`2px solid ${r.is_used?A.muted:A.a}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:14,color:A.p}}>👑 {r.profiles?.name||"—"}</div>
                      <div style={{fontSize:12,color:A.muted,marginTop:2}}>📞 {r.profiles?.phone||"—"}</div>
                    </div>
                    <Badge label={r.is_used?"مستخدم":"نشط"} color={r.is_used?A.muted:A.success}/>
                  </div>
                  <div style={{background:A.bg,borderRadius:10,padding:"8px 12px",marginBottom:8,display:"flex",justifyContent:"space-between",fontSize:13}}>
                    <span style={{color:A.muted}}>شهر:</span>
                    <span style={{fontWeight:700,color:A.p}}>{r.month}</span>
                  </div>
                  <div style={{background:A.bg,borderRadius:10,padding:"8px 12px",marginBottom:8,display:"flex",justifyContent:"space-between",fontSize:13}}>
                    <span style={{color:A.muted}}>مجموع الإنفاق:</span>
                    <span style={{fontWeight:700,color:A.success}}>{(r.total_spent||0).toLocaleString()} ل.س</span>
                  </div>
                  <div style={{background:`${A.a}15`,borderRadius:10,padding:"10px 12px",textAlign:"center",border:`1.5px dashed ${A.a}`}}>
                    <div style={{fontSize:11,color:"#C20899",marginBottom:4}}>كود الخصم</div>
                    <div style={{fontWeight:900,fontSize:16,color:"#C20899",letterSpacing:1}}>{r.reward_code}</div>
                    <div style={{fontSize:12,color:"#C20899",marginTop:4}}>قيمة: {(r.reward_value||25000).toLocaleString()} ل.س</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ─── مساعد: بطاقة حقل في الفورم ───────────────────────────────────
const Field=({label,children})=>(
  <div style={{display:"flex",flexDirection:"column",gap:5}}>
    <label style={{fontSize:12,fontWeight:700,color:A.muted,letterSpacing:"0.5px",textTransform:"uppercase"}}>{label}</label>
    {children}
  </div>
);
const FInput=(props)=>(
  <input {...props} style={{background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"10px 14px",fontSize:13,color:A.p,fontFamily:"inherit",outline:"none",width:"100%",...props.style}}/>
);

// ─── BANNERS SCREEN ────────────────────────────────────────────────
function BannersScreen() {
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_banners;
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  // confirm dialog state
  const [confirmDelete, setConfirmDelete] = useState(null); // { banner, isDeleting }

  // form state
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [badge, setBadge] = useState("");
  const [emoji, setEmoji] = useState("🎁");
  const [bgGradient, setBgGradient] = useState("fuchsia");
  const [imageUrl, setImageUrl] = useState("");
  const [linkType, setLinkType] = useState("none");
  const [linkValue, setLinkValue] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const GRADIENTS = {
    fuchsia: { name: "وردي", color: "linear-gradient(135deg, #FA097F, #C026D3)" },
    indigo:  { name: "بنفسجي", color: "linear-gradient(135deg, #6366F1, #4338CA)" },
    blue:    { name: "أزرق", color: "linear-gradient(135deg, #01A7F4, #0284C7)" },
    gold:    { name: "ذهبي", color: "linear-gradient(135deg, #F59E0B, #D97706)" },
    success: { name: "أخضر", color: "linear-gradient(135deg, #10B981, #059669)" },
  };

  const LINK_TYPES = [
    { value: "none", label: "بدون رابط" },
    { value: "product", label: "منتج محدد" },
    { value: "store", label: "متجر محدد" },
    { value: "category", label: "قسم" },
    { value: "offer", label: "صفحة عرض" },
    { value: "external", label: "رابط خارجي" },
  ];

  const loadBanners = async () => {
    setLoading(true);
    try {
      const data = await adminGetAllBanners();
      setBanners(data || []);
    } catch (e) {
      console.error(e);
      setErr(e.message || "تعذّر تحميل البانرات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBanners(); }, []);

  const resetForm = () => {
    setTitle(""); setSubtitle(""); setBadge(""); setEmoji("🎁");
    setBgGradient("fuchsia"); setImageUrl(""); setLinkType("none");
    setLinkValue(""); setSortOrder(0); setExpiresAt(""); setIsActive(true);
    setEditing(null); setErr("");
  };

  const openCreate = () => {
    resetForm();
    setShowForm(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setTitle(b.title || "");
    setSubtitle(b.subtitle || "");
    setBadge(b.badge || "");
    setEmoji(b.emoji || "🎁");
    setBgGradient(b.bg_gradient || "fuchsia");
    setImageUrl(b.image_url || "");
    setLinkType(b.link_type || "none");
    setLinkValue(b.link_value || "");
    setSortOrder(b.sort_order || 0);
    setExpiresAt(b.expires_at ? b.expires_at.split("T")[0] : "");
    setIsActive(b.is_active !== false);
    setShowForm(true);
    setErr("");
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      const result = await adminUploadBannerImage(file);
      setImageUrl(result.publicUrl);
    } catch (e) {
      setErr("فشل رفع الصورة: " + (e.message || e));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setErr("");
    if (!title.trim()) {
      setErr("العنوان الرئيسي مطلوب");
      return;
    }
    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        badge: badge.trim() || null,
        emoji: emoji || "🎁",
        bg_gradient: bgGradient,
        image_url: imageUrl || null,
        link_type: linkType,
        link_value: linkValue.trim() || null,
        sort_order: parseInt(sortOrder) || 0,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        is_active: isActive,
      };

      if (editing) {
        await adminUpdateBanner(editing.id, data);
      } else {
        await adminCreateBanner(data);
      }

      setShowForm(false);
      resetForm();
      await loadBanners();
    } catch (e) {
      console.error(e);
      setErr("فشل الحفظ: " + (e.message || e));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (b) => {
    try {
      await adminToggleBanner(b.id, !b.is_active);
      setBanners(prev => prev.map(x => x.id === b.id ? { ...x, is_active: !x.is_active } : x));
    } catch (e) {
      alert("فشل التغيير: " + e.message);
    }
  };

  // فتح مودال تأكيد الحذف
  const handleDelete = (b) => {
    setConfirmDelete({ banner: b, isDeleting: false });
  };

  // تنفيذ الحذف الفعلي (بعد ضغط "نعم")
  const confirmDeleteAction = async () => {
    if (!confirmDelete?.banner) return;
    setConfirmDelete(prev => ({ ...prev, isDeleting: true }));
    try {
      await adminDeleteBanner(confirmDelete.banner.id);
      setBanners(prev => prev.filter(x => x.id !== confirmDelete.banner.id));
      setConfirmDelete(null);
    } catch (e) {
      alert("فشل الحذف: " + e.message);
      setConfirmDelete(null);
    }
  };

  // إحصاءات
  const total = banners.length;
  const active = banners.filter(b => b.is_active).length;
  const expired = banners.filter(b => b.expires_at && new Date(b.expires_at) < new Date()).length;
  const disabled = total - active;

  const filtered = banners.filter(b => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (b.title || "").toLowerCase().includes(q) ||
           (b.badge || "").toLowerCase().includes(q) ||
           (b.subtitle || "").toLowerCase().includes(q);
  });

  return (
    <div>
      <TopBar title="البانرات" extra={
        canAdd&&<button onClick={openCreate}
          style={{background:`linear-gradient(135deg,${A.s},#C026D3)`,color:"white",borderRadius:10,padding:"9px 18px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer",boxShadow:`0 4px 14px ${A.s}40`,display:"flex",alignItems:"center",gap:6}}>
          + بانر جديد
        </button>
      }/>

      <div style={{padding:"20px 20px 32px"}}>

        {/* ── إحصاءات نظيفة ── */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:20}}>
          {[
            {val:total,   lbl:"الإجمالي",  c:A.p,       dot:"#6366F1"},
            {val:active,  lbl:"نشطة",       c:A.success,  dot:A.success},
            {val:disabled,lbl:"موقوفة",     c:A.muted,    dot:"#94A3B8"},
            {val:expired, lbl:"منتهية",     c:A.red,      dot:A.red},
          ].map((s,i)=>(
            <div key={i} style={{background:A.card,borderRadius:14,padding:"14px 16px",boxShadow:"0 1px 6px rgba(0,0,0,0.06)",display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:s.dot,flexShrink:0}}/>
              <div>
                <div style={{fontSize:20,fontWeight:800,color:s.c,lineHeight:1}}>{s.val}</div>
                <div style={{fontSize:11,color:A.muted,marginTop:3}}>{s.lbl}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── شريط البحث ── */}
        <div style={{background:A.card,borderRadius:12,padding:"11px 14px",marginBottom:16,boxShadow:"0 1px 6px rgba(0,0,0,0.05)",display:"flex",alignItems:"center",gap:8}}>
          <span style={{color:A.muted,fontSize:16}}>⌕</span>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث بالعنوان أو الشارة..."
            style={{flex:1,border:"none",outline:"none",fontSize:14,color:A.p,fontFamily:"inherit",background:"transparent"}}/>
          {search&&<button onClick={()=>setSearch("")} style={{background:"none",border:"none",color:A.muted,cursor:"pointer",fontSize:14}}>✕</button>}
        </div>

        {err&&<div style={{background:`${A.red}10`,border:`1px solid ${A.red}30`,borderRadius:10,padding:"10px 14px",color:A.red,fontSize:13,marginBottom:14}}>⚠️ {err}</div>}

        {/* ── قائمة البانرات ── */}
        {loading ? <div style={{textAlign:"center",padding:60}}><Spinner/></div>
        : filtered.length===0 ? (
          <div style={{background:A.card,borderRadius:18,padding:"60px 20px",textAlign:"center",color:A.muted,border:`1.5px dashed ${A.border}`}}>
            <div style={{fontSize:40,marginBottom:12,opacity:0.4}}>🖼️</div>
            <div style={{fontSize:15,fontWeight:700,color:A.p,marginBottom:6}}>لا توجد بانرات</div>
            <div style={{fontSize:12}}>اضغط «+ بانر جديد» للبدء</div>
          </div>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {filtered.map(b=>{
              const isExpired=b.expires_at&&new Date(b.expires_at)<new Date();
              const grad=GRADIENTS[b.bg_gradient]?.color||GRADIENTS.fuchsia.color;
              return(
                <div key={b.id} style={{background:A.card,borderRadius:16,overflow:"hidden",boxShadow:"0 1px 8px rgba(0,0,0,0.06)",opacity:b.is_active?1:0.65}}>
                  <div className="banner-card-row">
                    {/* معاينة */}
                    <div style={{flex:"0 0 260px",minHeight:140,position:"relative",overflow:"hidden",
                      background:b.image_url?"#111":grad,
                      display:"flex",alignItems:"flex-end",
                    }}>
                      {b.image_url
                        ?<img src={b.image_url} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>
                        :<><div style={{position:"absolute",top:-20,right:-20,width:80,height:80,borderRadius:"50%",background:"rgba(255,255,255,0.1)"}}/>
                           <span style={{fontSize:36,padding:"0 14px",position:"relative",alignSelf:"center"}}>{b.emoji||"🎁"}</span></>
                      }
                      <div style={{position:"relative",zIndex:1,padding:"8px 12px",color:"white",width:"100%",
                        background:b.image_url?"linear-gradient(to top,rgba(0,0,0,0.6) 0%,transparent 100%)":"transparent",
                      }}>
                        {b.badge&&<div style={{background:"rgba(255,255,255,0.22)",borderRadius:6,padding:"1px 7px",fontSize:9,fontWeight:700,marginBottom:3,display:"inline-block"}}>{b.badge}</div>}
                        <div style={{fontWeight:800,fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.title}</div>
                      </div>
                    </div>

                    {/* تفاصيل */}
                    <div style={{flex:1,padding:"14px 16px",display:"flex",flexDirection:"column",justifyContent:"center",gap:8,minWidth:0}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                        <span style={{fontWeight:700,fontSize:14,color:A.p}}>{b.title}</span>
                        {isExpired&&<span style={{background:`${A.red}12`,color:A.red,fontSize:10,fontWeight:700,borderRadius:6,padding:"2px 7px"}}>منتهي</span>}
                        {b.link_type!=="none"&&<span style={{background:`${A.blue}12`,color:A.blue,fontSize:10,fontWeight:700,borderRadius:6,padding:"2px 7px"}}>{LINK_TYPES.find(l=>l.value===b.link_type)?.label}</span>}
                      </div>
                      <div style={{display:"flex",gap:14,fontSize:11,color:A.muted}}>
                        <span>{b.view_count||0} مشاهدة</span>
                        <span>{b.click_count||0} نقرة</span>
                        {b.expires_at&&<span>{fDate(b.expires_at)}</span>}
                      </div>
                    </div>

                    {/* أزرار */}
                    <div style={{display:"flex",alignItems:"center",gap:8,padding:"0 14px",flexShrink:0}}>
                      <Toggle on={b.is_active} onChange={()=>handleToggle(b)}/>
                      <button onClick={()=>openEdit(b)}
                        style={{background:A.bg,border:`1px solid ${A.border}`,borderRadius:9,padding:"7px 12px",fontSize:12,color:A.p,cursor:"pointer",fontWeight:600}}>
                        تعديل
                      </button>
                      <button onClick={()=>handleDelete(b)}
                        style={{background:`${A.red}10`,border:`1px solid ${A.red}25`,borderRadius:9,padding:"7px 10px",fontSize:12,color:A.red,cursor:"pointer"}}>
                        حذف
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── مودال تأكيد الحذف ── */}
      {confirmDelete&&(
        <div onClick={()=>!confirmDelete.isDeleting&&setConfirmDelete(null)}
          style={{position:"fixed",inset:0,background:"rgba(15,11,75,0.5)",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20,zIndex:2000}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:A.card,borderRadius:20,width:"100%",maxWidth:400,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.35)"}}>
            <div style={{background:`linear-gradient(135deg,${A.red},#B91C1C)`,padding:"22px 24px",textAlign:"center"}}>
              <div style={{color:"white",fontWeight:800,fontSize:18}}>تأكيد الحذف</div>
              <div style={{color:"rgba(255,255,255,0.8)",fontSize:12,marginTop:4}}>لا يمكن التراجع عن هذه العملية</div>
            </div>
            <div style={{padding:"20px 24px"}}>
              <div style={{background:A.bg,borderRadius:12,padding:"12px 14px",marginBottom:16}}>
                <div style={{fontWeight:700,fontSize:13,color:A.p}}>{confirmDelete.banner?.title}</div>
                {confirmDelete.banner?.subtitle&&<div style={{fontSize:11,color:A.muted,marginTop:3}}>{confirmDelete.banner.subtitle}</div>}
              </div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>setConfirmDelete(null)} disabled={confirmDelete.isDeleting}
                  style={{flex:1,background:A.bg,color:A.p,borderRadius:12,padding:"12px",fontSize:14,fontWeight:600,border:`1px solid ${A.border}`,cursor:"pointer",fontFamily:"inherit"}}>
                  إلغاء
                </button>
                <button onClick={confirmDeleteAction} disabled={confirmDelete.isDeleting}
                  style={{flex:1,background:confirmDelete.isDeleting?A.muted:`linear-gradient(135deg,${A.red},#B91C1C)`,color:"white",borderRadius:12,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",fontFamily:"inherit"}}>
                  {confirmDelete.isDeleting?"جارٍ الحذف...":"حذف"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── مودال الفورم ── */}
      {showForm&&(
        <div onClick={()=>!saving&&setShowForm(false)}
          style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",backdropFilter:"blur(5px)",display:"flex",alignItems:"center",justifyContent:"center",padding:"16px",zIndex:1000}}>
          <div onClick={e=>e.stopPropagation()}
            style={{background:A.card,borderRadius:20,width:"100%",maxWidth:580,maxHeight:"92vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>

            {/* رأس المودال */}
            <div style={{position:"sticky",top:0,background:A.card,borderBottom:`1px solid ${A.border}`,padding:"16px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",zIndex:2}}>
              <div style={{fontWeight:800,fontSize:17,color:A.p}}>{editing?"تعديل بانر":"بانر جديد"}</div>
              <button onClick={()=>!saving&&setShowForm(false)}
                style={{background:A.bg,border:"none",borderRadius:8,width:32,height:32,cursor:"pointer",color:A.muted,fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>✕</button>
            </div>

            <div style={{padding:"20px"}}>
              {err&&<div style={{background:`${A.red}10`,border:`1px solid ${A.red}30`,borderRadius:10,padding:"10px 14px",color:A.red,fontSize:13,marginBottom:16}}>⚠️ {err}</div>}

              {/* معاينة مباشرة */}
              <div style={{borderRadius:16,marginBottom:20,overflow:"hidden",minHeight:110,position:"relative",
                background:imageUrl?"#000":(GRADIENTS[bgGradient]?.color||GRADIENTS.fuchsia.color),
                display:"flex",alignItems:imageUrl?"flex-end":"center",
              }}>
                {imageUrl
                  ?<img src={imageUrl} alt="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",opacity:0.9}}/>
                  :<span style={{fontSize:44,flexShrink:0,padding:"0 16px"}}>{emoji||"🎁"}</span>
                }
                <div style={{position:"relative",zIndex:1,padding:"14px 16px",color:"white",flex:1,
                  background:imageUrl?"linear-gradient(to top,rgba(0,0,0,0.65) 0%,transparent 100%)":"transparent",
                }}>
                  {badge&&<div style={{background:"rgba(255,255,255,0.22)",borderRadius:10,padding:"2px 10px",fontSize:10,fontWeight:700,marginBottom:5,display:"inline-block"}}>{badge}</div>}
                  <div style={{fontWeight:800,fontSize:16}}>{title||"العنوان الرئيسي"}</div>
                  {subtitle&&<div style={{fontSize:12,opacity:0.85,marginTop:2}}>{subtitle}</div>}
                </div>
              </div>

              <div style={{display:"grid",gap:14}}>
                <Field label="العنوان الرئيسي *">
                  <FInput value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً: خصم 15% اليوم"/>
                </Field>

                <Field label="العنوان الفرعي">
                  <FInput value={subtitle} onChange={e=>setSubtitle(e.target.value)} placeholder="وفّر أكثر مع مزاجيك"/>
                </Field>

                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <Field label="نص الشارة">
                    <FInput value={badge} onChange={e=>setBadge(e.target.value)} placeholder="عرض اليوم"/>
                  </Field>
                  <Field label="الإيموجي (إن لم تكن صورة)">
                    <FInput value={emoji} onChange={e=>setEmoji(e.target.value)} placeholder="🎁" style={{textAlign:"center",fontSize:20}}/>
                  </Field>
                </div>

                {/* لون الخلفية — يختفي عند وجود صورة */}
                {!imageUrl&&(
                  <Field label="لون الخلفية">
                    <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8}}>
                      {Object.entries(GRADIENTS).map(([key,g])=>(
                        <button key={key} onClick={()=>setBgGradient(key)}
                          style={{background:g.color,border:bgGradient===key?`3px solid ${A.p}`:"3px solid transparent",borderRadius:10,padding:"12px 0",color:"white",fontSize:11,fontWeight:700,cursor:"pointer",transition:"border 0.15s"}}>
                          {g.name}
                        </button>
                      ))}
                    </div>
                  </Field>
                )}

                {/* ─ صورة البانر ─ */}
                <Field label="صورة البانر (اختيارية)">
                  <div style={{background:A.bg,borderRadius:12,padding:14,display:"flex",flexDirection:"column",gap:10}}>
                    {/* معاينة إذا موجودة */}
                    {imageUrl&&(
                      <div style={{display:"flex",alignItems:"center",gap:10,background:A.card,borderRadius:10,padding:"8px 12px"}}>
                        <img src={imageUrl} alt="" style={{width:44,height:44,borderRadius:8,objectFit:"cover"}}/>
                        <div style={{flex:1,fontSize:11,color:A.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",direction:"ltr"}}>{imageUrl}</div>
                        <button onClick={()=>setImageUrl("")}
                          style={{background:`${A.red}12`,border:"none",borderRadius:7,padding:"4px 9px",fontSize:11,color:A.red,cursor:"pointer",flexShrink:0}}>
                          حذف
                        </button>
                      </div>
                    )}
                    {/* رفع ملف */}
                    <label style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,background:A.card,border:`1.5px dashed ${A.border}`,borderRadius:10,padding:"12px",cursor:"pointer",fontSize:13,color:A.p,fontWeight:600}}>
                      {uploading?"⏳ جارٍ الرفع...":"📁 رفع صورة من الجهاز"}
                      <input type="file" accept="image/*" style={{display:"none"}} disabled={uploading} onChange={e=>handleImageUpload(e.target.files?.[0])}/>
                    </label>
                    {/* أو URL */}
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{flex:1,height:1,background:A.border}}/>
                      <span style={{fontSize:11,color:A.muted}}>أو</span>
                      <div style={{flex:1,height:1,background:A.border}}/>
                    </div>
                    <FInput value={imageUrl} onChange={e=>setImageUrl(e.target.value)}
                      placeholder="ألصق رابط الصورة هنا... https://"
                      style={{direction:"ltr"}}/>
                  </div>
                </Field>

                {/* رابط */}
                <Field label="الرابط عند النقر">
                  <div style={{display:"grid",gridTemplateColumns:"160px 1fr",gap:8}}>
                    <select value={linkType} onChange={e=>setLinkType(e.target.value)}
                      style={{background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,fontFamily:"inherit",outline:"none",color:A.p}}>
                      {LINK_TYPES.map(l=><option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                    <FInput value={linkValue} onChange={e=>setLinkValue(e.target.value)}
                      disabled={linkType==="none"}
                      placeholder={linkType==="external"?"https://...":linkType==="none"?"—":"ID المنتج أو القسم"}
                      style={{background:linkType==="none"?A.border:A.bg}}/>
                  </div>
                </Field>

                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <Field label="الترتيب">
                    <FInput type="number" value={sortOrder} onChange={e=>setSortOrder(e.target.value)}/>
                  </Field>
                  <Field label="ينتهي في (اختياري)">
                    <FInput type="date" dir="ltr" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)}/>
                  </Field>
                </div>

                {/* مفعّل */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:A.bg,borderRadius:12,padding:"12px 16px"}}>
                  <span style={{fontSize:13,fontWeight:600,color:A.p}}>مفعّل — يظهر للعملاء</span>
                  <Toggle on={isActive} onChange={v=>setIsActive(v)}/>
                </div>
              </div>

              {/* أزرار الفورم */}
              <div style={{display:"flex",gap:10,marginTop:20}}>
                <button onClick={()=>!saving&&setShowForm(false)} disabled={saving}
                  style={{flex:1,background:A.bg,color:A.p,borderRadius:12,padding:"13px",fontSize:14,fontWeight:600,border:`1px solid ${A.border}`,cursor:"pointer",fontFamily:"inherit"}}>
                  إلغاء
                </button>
                <button onClick={handleSave} disabled={saving||uploading}
                  style={{flex:2,background:saving?A.muted:`linear-gradient(135deg,${A.s},#C026D3)`,color:"white",borderRadius:12,padding:"13px",fontSize:14,fontWeight:700,border:"none",cursor:saving?"not-allowed":"pointer",fontFamily:"inherit",boxShadow:saving?"none":`0 4px 14px ${A.s}35`}}>
                  {saving?"جارٍ الحفظ...":(editing?"حفظ التعديلات":"إضافة البانر")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .banner-card-row{display:flex;align-items:stretch;flex-wrap:wrap;}
        @media(max-width:600px){
          .banner-card-row{flex-direction:column;}
          .banner-card-row>div:first-child{flex:none!important;min-height:80px;}
        }
      `}</style>
    </div>
  );
}


// 📢 BROADCAST SCREEN — إرسال إشعارات للمستخدمين
function BroadcastScreen() {
  const [target, setTarget] = useState("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [icon, setIcon] = useState("📢");
  const [color, setColor] = useState("fuchsia");
  const [linkType, setLinkType] = useState("none");
  const [linkValue, setLinkValue] = useState("");

  const [sending, setSending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [err, setErr] = useState("");

  const [counts, setCounts] = useState({ all: 0, customers: 0, drivers: 0, stores: 0 });
  const [history, setHistory] = useState([]);
  const [loadingHist, setLoadingHist] = useState(true);

  const TARGETS = [
    { value: "all", label: "الكل", icon: "🌍" },
    { value: "customers", label: "العملاء", icon: "👥" },
    { value: "drivers", label: "السائقون", icon: "🛵" },
    { value: "stores", label: "المتاجر", icon: "🏪" },
  ];

  const EMOJIS = ["📢", "🎁", "⚠️", "🎉", "💰", "🛡️", "🔥", "✨", "🆕", "📦", "🚀", "💎"];

  const COLORS = [
    { value: "fuchsia", name: "وردي", hex: "#EC4899" },
    { value: "indigo", name: "بنفسجي", hex: "#6366F1" },
    { value: "blue", name: "أزرق", hex: "#3B82F6" },
    { value: "gold", name: "ذهبي", hex: "#F59E0B" },
    { value: "success", name: "أخضر", hex: "#10B981" },
    { value: "red", name: "أحمر", hex: "#EF4444" },
  ];

  const LINK_TYPES = [
    { value: "none", label: "بدون رابط" },
    { value: "order", label: "صفحة طلبات" },
    { value: "offer", label: "صفحة عروض" },
    { value: "external", label: "رابط خارجي" },
  ];

  // عدّ المستخدمين حسب الدور
  const loadCounts = async () => {
    try {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("role");
      if (error) throw error;
      const c = { all: 0, customers: 0, drivers: 0, stores: 0 };
      (profiles || []).forEach(p => {
        c.all++;
        if (p.role === "customer") c.customers++;
        else if (p.role === "driver") c.drivers++;
        else if (p.role === "store") c.stores++;
      });
      setCounts(c);
    } catch (e) {
      console.error("[BROADCAST] counts:", e);
    }
  };

  // سجل الـ broadcasts
  const loadHistory = async () => {
    setLoadingHist(true);
    try {
      const data = await adminGetBroadcastHistory(20);
      setHistory(data || []);
    } catch (e) {
      console.error("[BROADCAST] history:", e);
    } finally {
      setLoadingHist(false);
    }
  };

  useEffect(() => {
    loadCounts();
    loadHistory();
  }, []);

  const handleOpenConfirm = () => {
    setErr("");
    if (!title.trim()) {
      setErr("العنوان مطلوب");
      return;
    }
    if (linkType === "external" && !linkValue.trim()) {
      setErr("الرابط الخارجي مطلوب");
      return;
    }
    setShowConfirm(true);
  };

  const handleSend = async () => {
    setSending(true);
    setErr("");
    try {
      const recipientCount = await adminBroadcastNotification({
        target,
        title: title.trim(),
        body: body.trim() || null,
        icon,
        color,
        linkType,
        linkValue: linkValue.trim() || null,
      });

      setSuccessMsg(`✅ تم الإرسال بنجاح لـ ${recipientCount} مستخدم`);
      // reset
      setTitle("");
      setBody("");
      setIcon("📢");
      setColor("fuchsia");
      setLinkType("none");
      setLinkValue("");
      setShowConfirm(false);
      // أعد تحميل السجل
      loadHistory();

      // إخفاء رسالة النجاح بعد 5 ثوانٍ
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch (e) {
      console.error(e);
      setErr("فشل الإرسال: " + (e.message || e));
      setShowConfirm(false);
    } finally {
      setSending(false);
    }
  };

  const currentColor = COLORS.find(c => c.value === color)?.hex || COLORS[0].hex;
  const targetCount = counts[target] || 0;

  const relTime = (iso) => {
    if (!iso) return "";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "الآن";
    if (diff < 3600) return `منذ ${Math.floor(diff/60)} د`;
    if (diff < 86400) return `منذ ${Math.floor(diff/3600)} س`;
    if (diff < 604800) return `منذ ${Math.floor(diff/86400)} يوم`;
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };

  return (
    <div>
      <TopBar title="📢 إرسال إشعارات للمستخدمين"/>

      <div className="admin-page-pad" style={{padding:"22px 26px",display:"grid",gridTemplateColumns:"1fr 380px",gap:20}}>
        {/* النموذج */}
        <div style={{background:A.card,borderRadius:18,padding:22,boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}}>
          <div style={{fontWeight:800,fontSize:16,color:A.p,marginBottom:18,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:22}}>✍️</span> إنشاء إشعار جديد
          </div>

          {successMsg && (
            <div style={{background:`${A.success}15`,border:`1px solid ${A.success}40`,borderRadius:12,padding:"12px 14px",color:A.success,fontSize:13,fontWeight:700,marginBottom:14}}>
              {successMsg}
            </div>
          )}

          {err && (
            <div style={{background:`${A.red}15`,border:`1px solid ${A.red}40`,borderRadius:12,padding:"10px 14px",color:A.red,fontSize:13,marginBottom:14}}>
              ⚠️ {err}
            </div>
          )}

          {/* الفئة المستهدفة */}
          <div style={{marginBottom:18}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:8,display:"block"}}>🎯 الفئة المستهدفة</label>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              {TARGETS.map(t => (
                <button
                  key={t.value}
                  onClick={() => setTarget(t.value)}
                  style={{
                    background: target === t.value ? `${currentColor}15` : A.bg,
                    border: target === t.value ? `2px solid ${currentColor}` : `1.5px solid ${A.border}`,
                    borderRadius: 12,
                    padding: "11px 14px",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    transition: "all 0.2s",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}>
                  <span style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:A.p}}>
                    <span style={{fontSize:18}}>{t.icon}</span>
                    {t.label}
                  </span>
                  <span style={{fontSize:11,color:A.muted,fontWeight:600,background:A.card,borderRadius:8,padding:"2px 8px"}}>
                    {counts[t.value] || 0}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* العنوان */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:6,display:"block"}}>📝 العنوان <span style={{color:A.red}}>*</span></label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="مثلاً: خصم 25% الجمعة فقط!"
              maxLength={80}
              style={{width:"100%",background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:12,padding:"11px 14px",fontSize:14,color:A.p,outline:"none",fontFamily:"inherit"}}
            />
            <div style={{fontSize:10,color:A.muted,marginTop:4,textAlign:"left"}}>{title.length}/80</div>
          </div>

          {/* الرسالة */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:6,display:"block"}}>📄 الرسالة (اختياري)</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              placeholder="نص الإشعار..."
              rows={3}
              maxLength={200}
              style={{width:"100%",background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:12,padding:"11px 14px",fontSize:13,color:A.p,outline:"none",fontFamily:"inherit",resize:"vertical"}}
            />
            <div style={{fontSize:10,color:A.muted,marginTop:4,textAlign:"left"}}>{body.length}/200</div>
          </div>

          {/* الإيموجي */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:6,display:"block"}}>🎨 الإيموجي</label>
            <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
              {EMOJIS.map(e => (
                <button
                  key={e}
                  onClick={() => setIcon(e)}
                  style={{
                    background: icon === e ? `${currentColor}20` : A.bg,
                    border: icon === e ? `2px solid ${currentColor}` : `1.5px solid ${A.border}`,
                    borderRadius: 10,
                    padding: "8px",
                    cursor: "pointer",
                    fontSize: 22,
                    width: 44,
                    height: 44,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>{e}</button>
              ))}
            </div>
          </div>

          {/* اللون */}
          <div style={{marginBottom:14}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:6,display:"block"}}>🌈 اللون</label>
            <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6}}>
              {COLORS.map(c => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  title={c.name}
                  style={{
                    background: c.hex,
                    border: color === c.value ? "3px solid white" : "3px solid transparent",
                    boxShadow: color === c.value ? `0 0 0 2px ${c.hex}, 0 4px 12px ${c.hex}60` : "none",
                    borderRadius: 12,
                    padding: "16px 0",
                    cursor: "pointer",
                    color: "white",
                    fontSize: 10,
                    fontWeight: 700,
                  }}>{c.name}</button>
              ))}
            </div>
          </div>

          {/* الرابط */}
          <div style={{marginBottom:18}}>
            <label style={{fontSize:13,fontWeight:700,color:A.p,marginBottom:6,display:"block"}}>🔗 رابط (اختياري)</label>
            <div style={{display:"grid",gridTemplateColumns:"180px 1fr",gap:8}}>
              <select value={linkType} onChange={e => setLinkType(e.target.value)} style={{background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,fontFamily:"inherit",outline:"none"}}>
                {LINK_TYPES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
              <input
                value={linkValue}
                onChange={e => setLinkValue(e.target.value)}
                placeholder={linkType === "external" ? "https://..." : linkType === "none" ? "—" : "(اختياري)"}
                disabled={linkType === "none"}
                style={{width:"100%",background:linkType === "none" ? A.border : A.bg,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,fontFamily:"inherit",outline:"none"}}
              />
            </div>
          </div>

          {/* عدّاد المستلمين */}
          <div style={{
            background:`linear-gradient(135deg, ${currentColor}10, ${currentColor}05)`,
            border:`1.5px solid ${currentColor}30`,
            borderRadius:14,
            padding:"12px 16px",
            marginBottom:14,
            display:"flex",
            alignItems:"center",
            gap:10,
          }}>
            <div style={{fontSize:24}}>📊</div>
            <div>
              <div style={{fontSize:11,color:A.muted,fontWeight:600}}>سيستلمها</div>
              <div style={{fontSize:18,fontWeight:900,color:currentColor}}>
                {targetCount.toLocaleString("ar-SY")} {target === "all" ? "مستخدم" : target === "customers" ? "عميل" : target === "drivers" ? "سائق" : "متجر"}
              </div>
            </div>
          </div>

          {/* زر الإرسال */}
          <button
            onClick={handleOpenConfirm}
            disabled={!title.trim() || sending}
            style={{
              width:"100%",
              background:!title.trim()||sending ? A.muted : `linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,
              color:"white",
              borderRadius:14,
              padding:"14px",
              fontSize:15,
              fontWeight:800,
              border:"none",
              cursor:!title.trim()||sending ? "not-allowed" : "pointer",
              fontFamily:"inherit",
              boxShadow:!title.trim()||sending ? "none" : `0 6px 18px ${currentColor}40`,
            }}>
            📤 إرسال الآن
          </button>
        </div>

        {/* العمود الأيمن — معاينة + سجل */}
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          {/* المعاينة الحية */}
          <div style={{background:A.card,borderRadius:18,padding:18,boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}}>
            <div style={{fontWeight:800,fontSize:13,color:A.p,marginBottom:12,display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:16}}>👁</span> معاينة حية
            </div>
            <div style={{
              background:A.bg,
              borderRadius:16,
              padding:"14px 14px",
              border:`1.5px solid ${currentColor}30`,
              boxShadow:`0 4px 16px ${currentColor}20`,
              display:"flex",
              alignItems:"center",
              gap:12,
            }}>
              <div style={{
                width:44,height:44,
                borderRadius:13,
                background:`linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,
                display:"flex",alignItems:"center",justifyContent:"center",
                flexShrink:0,
                fontSize:22,
                boxShadow:`0 4px 14px ${currentColor}40`,
              }}>{icon}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:800,fontSize:13,color:A.p,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{title || "العنوان..."}</div>
                {body && (
                  <div style={{fontSize:11,color:A.muted,lineHeight:1.5,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{body}</div>
                )}
              </div>
            </div>
            <div style={{fontSize:10,color:A.muted,marginTop:10,textAlign:"center"}}>
              💡 هكذا سيظهر للمستخدم
            </div>
          </div>

          {/* سجل الإرسالات */}
          <div style={{background:A.card,borderRadius:18,padding:18,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",flex:1}}>
            <div style={{fontWeight:800,fontSize:13,color:A.p,marginBottom:12,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:16}}>📋</span> آخر الإرسالات
              </div>
              <span style={{fontSize:10,color:A.muted}}>{history.length}</span>
            </div>

            {loadingHist ? (
              <div style={{textAlign:"center",padding:20,color:A.muted,fontSize:12}}>جارٍ التحميل...</div>
            ) : history.length === 0 ? (
              <div style={{textAlign:"center",padding:30,color:A.muted}}>
                <div style={{fontSize:32,marginBottom:6,opacity:0.4}}>📭</div>
                <div style={{fontSize:12}}>لا يوجد إرسالات سابقة</div>
              </div>
            ) : (
              <div style={{maxHeight:480,overflowY:"auto"}}>
                {history.map((h, i) => {
                  const COLOR_MAP = { fuchsia:"#EC4899",indigo:"#6366F1",blue:"#3B82F6",gold:"#F59E0B",success:"#10B981",red:"#EF4444",muted:"#64748B" };
                  const accent = COLOR_MAP[h.color] || "#EC4899";
                  return (
                    <div key={i} style={{
                      borderBottom: i < history.length - 1 ? `1px solid ${A.border}` : "none",
                      padding:"10px 0",
                      display:"flex",
                      gap:10,
                      alignItems:"flex-start",
                    }}>
                      <div style={{
                        width:32,height:32,
                        borderRadius:10,
                        background:`${accent}15`,
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:16,
                        flexShrink:0,
                      }}>{h.icon || "🔔"}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:12,fontWeight:700,color:A.p,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.title}</div>
                        <div style={{display:"flex",alignItems:"center",gap:8,fontSize:10,color:A.muted}}>
                          <span style={{background:`${accent}10`,color:accent,fontWeight:700,borderRadius:6,padding:"1px 6px"}}>👥 {h.recipients}</span>
                          <span>{relTime(h.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* مودال التأكيد */}
      {showConfirm && (
        <div onClick={() => !sending && setShowConfirm(false)} style={{position:"fixed",inset:0,background:"rgba(15,11,75,0.55)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20,zIndex:2000,animation:"fadeIn 0.2s ease"}}>
          <div onClick={e => e.stopPropagation()} style={{background:A.card,borderRadius:24,padding:0,width:"100%",maxWidth:440,boxShadow:"0 25px 70px rgba(0,0,0,0.4)",animation:"slideUp 0.3s cubic-bezier(0.34,1.4,0.64,1)",overflow:"hidden"}}>
            <div style={{background:`linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,padding:"24px 24px 28px",textAlign:"center"}}>
              <div style={{width:72,height:72,borderRadius:"50%",background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",fontSize:40,border:"3px solid rgba(255,255,255,0.3)",boxShadow:"0 6px 20px rgba(0,0,0,0.2)"}}>📤</div>
              <div style={{color:"white",fontWeight:900,fontSize:20,marginBottom:4}}>تأكيد الإرسال</div>
              <div style={{color:"rgba(255,255,255,0.85)",fontSize:13}}>هذا الإجراء لا يمكن التراجع عنه</div>
            </div>

            <div style={{padding:"24px 26px 0"}}>
              <div style={{textAlign:"center",fontSize:14,color:A.p,lineHeight:1.8,marginBottom:18}}>
                أنت على وشك إرسال:
              </div>

              {/* معاينة الإشعار */}
              <div style={{background:A.bg,borderRadius:14,padding:"14px 14px",borderRight:`4px solid ${currentColor}`,display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
                <div style={{width:40,height:40,borderRadius:11,background:`${currentColor}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{icon}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:800,fontSize:14,color:A.p,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{title}</div>
                  {body && (<div style={{fontSize:11,color:A.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{body}</div>)}
                </div>
              </div>

              {/* عدّاد + تحذير */}
              <div style={{background:`${currentColor}10`,border:`1px solid ${currentColor}30`,borderRadius:10,padding:"12px 14px",fontSize:13,color:A.p,lineHeight:1.7,marginBottom:6,display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:18}}>📊</span>
                <span>سيستلمها فوراً: <strong style={{color:currentColor,fontSize:15}}>{targetCount}</strong> {target === "all" ? "مستخدم" : target === "customers" ? "عميل" : target === "drivers" ? "سائق" : "متجر"}</span>
              </div>

              <div style={{background:`${A.a}10`,border:`1px solid ${A.a}30`,borderRadius:10,padding:"10px 14px",fontSize:11,color:"#C20899",lineHeight:1.7,marginTop:10,display:"flex",alignItems:"flex-start",gap:8}}>
                <span style={{fontSize:14,flexShrink:0}}>⏰</span>
                <span>هذا الإرسال نهائي ولا يمكن سحبه أو حذفه من تطبيقات المستخدمين بعد الإرسال.</span>
              </div>
            </div>

            <div style={{padding:"20px 26px 24px",display:"flex",gap:10}}>
              <button onClick={() => setShowConfirm(false)} disabled={sending} style={{flex:1,background:A.bg,color:A.p,borderRadius:14,padding:"13px",fontSize:14,fontWeight:700,border:`1.5px solid ${A.border}`,cursor:sending ? "not-allowed" : "pointer",fontFamily:"inherit"}}>
                إلغاء
              </button>
              <button onClick={handleSend} disabled={sending} style={{flex:1.4,background:sending ? A.muted : `linear-gradient(135deg, ${currentColor}, ${currentColor}cc)`,color:"white",borderRadius:14,padding:"13px",fontSize:14,fontWeight:800,border:"none",cursor:sending ? "not-allowed" : "pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:sending ? "none" : `0 6px 18px ${currentColor}40`}}>
                {sending ? (
                  <>
                    <div style={{width:14,height:14,borderRadius:"50%",border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"white",animation:"spin 0.7s linear infinite"}}/>
                    جارٍ الإرسال...
                  </>
                ) : (<>✅ تأكيد الإرسال</>)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WalletsScreen(){
  const [drivers,setDrivers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [search,setSearch]=useState("");
  const [selected,setSelected]=useState(null);
  const [history,setHistory]=useState([]);
  const [loadingHistory,setLoadingHistory]=useState(false);
  const [opType,setOpType]=useState(null);
  const [amount,setAmount]=useState("");
  const [note,setNote]=useState("");
  const [newRate,setNewRate]=useState("");
  const [saving,setSaving]=useState(false);
  const [toast,setToast]=useState({msg:"",color:A.success});

  const load=()=>{setLoading(true);adminGetDriverWallets().then(setDrivers).catch(e=>console.error(e)).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);

  const showToast=(msg,color=A.success)=>{setToast({msg,color});setTimeout(()=>setToast({msg:"",color:A.success}),3500);};

  const openManage=async(d)=>{
    setSelected(d);setOpType(null);setAmount("");setNote("");setNewRate(d.commission_rate?.toString()||"5");
    setLoadingHistory(true);
    try{
      const h=await adminGetWalletHistory(d.id);
      setHistory(h||[]);
    }catch(e){console.error(e);}
    finally{setLoadingHistory(false);}
  };

  const doOp=async()=>{
    if(!selected||!opType)return;
    setSaving(true);
    try{
      if(opType==="rate"){
        const r=parseFloat(newRate);
        if(isNaN(r)||r<0||r>100){showToast("⚠️ النسبة بين 0 و 100",A.red);setSaving(false);return;}
        await adminUpdateDriverRate(selected.id,r);
        showToast(`✅ تم تحديث النسبة إلى ${r}%`);
      }else{
        const a=parseFloat(amount);
        if(opType!=="reset"&&(isNaN(a)||a<=0)){showToast("⚠️ أدخل مبلغاً صحيحاً",A.red);setSaving(false);return;}
        await adminAdjustDriverWallet(selected.id,opType,opType==="reset"?0:a,note);
        showToast(opType==="charge"?`✅ تم شحن ${a.toLocaleString("ar-SY")}`:opType==="deduct"?`✅ تم خصم ${a.toLocaleString("ar-SY")}`:`✅ تم التصفير`);
      }
      await load();
      const h=await adminGetWalletHistory(selected.id);setHistory(h||[]);
      const fresh=(await adminGetDriverWallets()).find(d=>d.id===selected.id);
      if(fresh)setSelected(fresh);
      setOpType(null);setAmount("");setNote("");
    }catch(e){showToast("⚠️ "+(e.message||"خطأ"),A.red);}
    finally{setSaving(false);}
  };

  const filtered=drivers.filter(d=>!search||d.name?.includes(search)||d.phone?.includes(search));
  const totalCharged=drivers.reduce((s,d)=>s+(parseFloat(d.total_charged)||0),0);
  const totalDeducted=drivers.reduce((s,d)=>s+(parseFloat(d.total_deducted)||0),0);
  const totalBalance=drivers.reduce((s,d)=>s+(parseFloat(d.balance)||0),0);
  const negativeCount=drivers.filter(d=>(parseFloat(d.balance)||0)<0).length;
  const typeLabels={charge:"شحن",deduct:"خصم يدوي",reset:"تصفير",order_commission:"عمولة طلب",manual_adjust:"تعديل"};
  const typeColors={charge:A.success,deduct:A.red,reset:A.muted,order_commission:A.a,manual_adjust:A.blue};

  return (
    <div>
      <Toast msg={toast.msg} color={toast.color}/>
      <TopBar title="💎 محافظ السائقين" extra={<span style={{fontSize:13,color:A.muted}}>{drivers.length} سائق</span>}/>

      <div style={{padding:"20px 24px 0"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:14,marginBottom:18}}>
          {[
            {val:drivers.length,lbl:"محافظ مفعّلة",c:A.s,icon:"💎"},
            {val:totalBalance.toLocaleString("ar-SY"),lbl:"مجموع الأرصدة",c:A.success,icon:"💰"},
            {val:totalCharged.toLocaleString("ar-SY"),lbl:"إجمالي مشحون",c:A.blue,icon:"📥"},
            {val:totalDeducted.toLocaleString("ar-SY"),lbl:"إجمالي مخصوم",c:A.a,icon:"📤"},
            {val:negativeCount,lbl:"محافظ بعجز",c:negativeCount>0?A.red:A.muted,icon:"⚠️"},
          ].map((k,i)=>(
            <div key={i} style={{background:A.card,borderRadius:16,padding:"14px 16px",boxShadow:"0 2px 8px rgba(0,0,0,0.05)",borderTop:`3px solid ${k.c}`}}>
              <div style={{fontSize:22}}>{k.icon}</div>
              <div style={{fontSize:18,fontWeight:800,color:k.c,marginTop:6}}>{k.val}</div>
              <div style={{fontSize:11,color:A.muted,marginTop:2}}>{k.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{padding:"0 24px 12px"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 ابحث باسم السائق أو الهاتف..."
          style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:12,padding:"10px 14px",fontSize:13,color:A.p,outline:"none"}}/>
      </div>

      {loading?<Spinner/>:(
        <div style={{padding:"0 24px 24px"}}>
          <div style={{background:A.card,borderRadius:16,overflow:"hidden",boxShadow:"0 2px 8px rgba(0,0,0,0.05)"}}>
            <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
              <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
                <thead>
                  <tr>{["السائق","الهاتف","النسبة","الرصيد","مشحون","مخصوم","إجراء"].map(h=>(
                    <th key={h} style={{textAlign:"right",padding:"12px 14px",fontSize:12,fontWeight:700,color:A.muted,borderBottom:`2px solid ${A.border}`,background:A.bg}}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {filtered.map(d=>{
                    const bal=parseFloat(d.balance)||0;
                    const isNeg=bal<0;
                    return (
                      <tr key={d.id} style={{borderBottom:`1px solid ${A.border}`,background:isNeg?`${A.red}06`:"white"}}>
                        <td style={{padding:"12px 14px"}}>
                          <div style={{display:"flex",alignItems:"center",gap:10}}>
                            {d.avatar_url
                              ?<img src={d.avatar_url} style={{width:36,height:36,borderRadius:"50%",objectFit:"cover"}} alt=""/>
                              :<div style={{width:36,height:36,borderRadius:"50%",background:`${A.s}20`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:A.s,fontSize:13}}>{(d.name||"س")[0]}</div>
                            }
                            <span style={{fontWeight:700,fontSize:13,color:A.p}}>{d.name||"—"}</span>
                          </div>
                        </td>
                        <td style={{padding:"12px 14px",fontSize:12,color:A.muted,direction:"ltr",textAlign:"right"}}>{d.phone||"—"}</td>
                        <td style={{padding:"12px 14px"}}><Badge label={`${d.commission_rate||5}%`} color={A.s}/></td>
                        <td style={{padding:"12px 14px",fontWeight:800,fontSize:14,color:isNeg?A.red:A.success}}>{bal.toLocaleString("ar-SY")} {isNeg?"⚠":"✓"}</td>
                        <td style={{padding:"12px 14px",fontSize:13,color:A.muted}}>{(parseFloat(d.total_charged)||0).toLocaleString("ar-SY")}</td>
                        <td style={{padding:"12px 14px",fontSize:13,color:A.muted}}>{(parseFloat(d.total_deducted)||0).toLocaleString("ar-SY")}</td>
                        <td style={{padding:"12px 14px"}}>
                          <button onClick={()=>openManage(d)} style={{background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",borderRadius:10,padding:"7px 14px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer",whiteSpace:"nowrap"}}>💎 إدارة</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length===0&&(
              <div style={{textAlign:"center",color:A.muted,padding:40}}>
                <div style={{fontSize:42,marginBottom:8}}>💎</div>
                <div>لا توجد محافظ {search?"مطابقة للبحث":"بعد"}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {selected&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
          <div style={{background:A.card,borderRadius:20,width:"min(620px,94vw)",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.3)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,background:A.card,zIndex:2}}>
              <div>
                <div style={{fontWeight:800,fontSize:16,color:A.p}}>💎 محفظة {selected.name}</div>
                <div style={{fontSize:12,color:A.muted,marginTop:2,direction:"ltr",textAlign:"right"}}>{selected.phone||"—"}</div>
              </div>
              <button onClick={()=>{setSelected(null);setOpType(null);}} style={{width:32,height:32,borderRadius:"50%",background:A.bg,border:"none",cursor:"pointer",fontSize:16}}>✕</button>
            </div>

            <div style={{padding:"16px 24px"}}>
              <div style={{background:`linear-gradient(135deg,${A.p},#3E006A)`,borderRadius:18,padding:"20px 22px",color:"white",position:"relative",overflow:"hidden",marginBottom:14}}>
                <div style={{position:"absolute",top:-30,right:-20,width:120,height:120,borderRadius:"50%",background:"rgba(255,255,255,0.06)"}}/>
                <div style={{position:"relative"}}>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.6)",marginBottom:6}}>الرصيد الحالي</div>
                  <div style={{fontSize:32,fontWeight:900,letterSpacing:-1}}>{(parseFloat(selected.balance)||0).toLocaleString("ar-SY")} <span style={{fontSize:14,opacity:0.7,fontWeight:600}}>نقطة</span></div>
                  <div style={{display:"flex",gap:14,marginTop:14,fontSize:12,color:"rgba(255,255,255,0.7)",flexWrap:"wrap"}}>
                    <div>💎 النسبة: <strong style={{color:"white"}}>{selected.commission_rate||5}%</strong></div>
                    <div>📥 مشحون: <strong style={{color:"white"}}>{(parseFloat(selected.total_charged)||0).toLocaleString("ar-SY")}</strong></div>
                    <div>📤 مخصوم: <strong style={{color:"white"}}>{(parseFloat(selected.total_deducted)||0).toLocaleString("ar-SY")}</strong></div>
                  </div>
                </div>
              </div>

              {!opType&&(
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:14}}>
                  <button onClick={()=>setOpType("charge")} style={{background:`${A.success}15`,border:`1.5px solid ${A.success}`,color:A.success,borderRadius:12,padding:"12px 6px",fontSize:12,fontWeight:800,cursor:"pointer"}}>➕ شحن</button>
                  <button onClick={()=>setOpType("deduct")} style={{background:`${A.red}10`,border:`1.5px solid ${A.red}`,color:A.red,borderRadius:12,padding:"12px 6px",fontSize:12,fontWeight:800,cursor:"pointer"}}>➖ خصم</button>
                  <button onClick={()=>setOpType("reset")} style={{background:`${A.muted}15`,border:`1.5px solid ${A.muted}`,color:A.muted,borderRadius:12,padding:"12px 6px",fontSize:12,fontWeight:800,cursor:"pointer"}}>🔄 تصفير</button>
                  <button onClick={()=>setOpType("rate")} style={{background:`${A.s}15`,border:`1.5px solid ${A.s}`,color:A.s,borderRadius:12,padding:"12px 6px",fontSize:12,fontWeight:800,cursor:"pointer"}}>⚙️ النسبة</button>
                </div>
              )}

              {opType&&(
                <div style={{background:A.bg,borderRadius:14,padding:"14px 16px",marginBottom:14,border:`1.5px solid ${opType==="charge"?A.success:opType==="deduct"?A.red:opType==="reset"?A.muted:A.s}`}}>
                  <div style={{fontWeight:800,fontSize:14,color:A.p,marginBottom:10}}>
                    {opType==="charge"&&"➕ شحن نقاط"}
                    {opType==="deduct"&&"➖ خصم نقاط يدوي"}
                    {opType==="reset"&&"🔄 تصفير الرصيد"}
                    {opType==="rate"&&"⚙️ تعديل نسبة المنصة"}
                  </div>
                  {opType==="rate"?(
                    <div>
                      <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>النسبة الجديدة (%)</label>
                      <input type="number" value={newRate} onChange={e=>setNewRate(e.target.value)} min="0" max="100" step="0.5" placeholder="5"
                        style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:14,color:A.p,outline:"none",marginBottom:10}}/>
                      <div style={{fontSize:11,color:A.muted}}>💡 ستُطبَّق على الطلبات الجديدة لهذا السائق فقط</div>
                    </div>
                  ):opType==="reset"?(
                    <div>
                      <div style={{background:`${A.red}10`,borderRadius:10,padding:"10px 12px",fontSize:12,color:A.red,marginBottom:10}}>
                        ⚠️ سيُصفَّر الرصيد إلى 0 — العملية مسجّلة وقابلة للمراجعة
                      </div>
                      <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>سبب التصفير (اختياري)</label>
                      <input value={note} onChange={e=>setNote(e.target.value)} placeholder="مثلاً: تسوية شهرية..."
                        style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/>
                    </div>
                  ):(
                    <div>
                      <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>المبلغ (نقاط)</label>
                      <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} min="1" placeholder="مثال: 10000"
                        style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:14,color:A.p,outline:"none",marginBottom:10}}/>
                      <label style={{fontSize:12,fontWeight:600,color:A.p,display:"block",marginBottom:5}}>ملاحظة (اختياري)</label>
                      <input value={note} onChange={e=>setNote(e.target.value)} placeholder={opType==="charge"?"مثلاً: شحن أسبوعي":"مثلاً: تسوية..."}
                        style={{width:"100%",background:A.card,border:`1px solid ${A.border}`,borderRadius:10,padding:"10px 12px",fontSize:13,color:A.p,outline:"none"}}/>
                    </div>
                  )}
                  <div style={{display:"flex",gap:10,marginTop:14}}>
                    <button onClick={doOp} disabled={saving} style={{flex:2,background:opType==="charge"?A.success:opType==="deduct"?A.red:opType==="reset"?A.muted:A.s,color:"white",borderRadius:12,padding:"11px",fontSize:14,fontWeight:800,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>
                      {saving?"جارٍ...":"✓ تأكيد العملية"}
                    </button>
                    <button onClick={()=>{setOpType(null);setAmount("");setNote("");}} disabled={saving} style={{flex:1,background:A.bg,color:A.muted,borderRadius:12,padding:"11px",fontSize:13,fontWeight:700,border:`1px solid ${A.border}`,cursor:"pointer"}}>إلغاء</button>
                  </div>
                </div>
              )}

              <div style={{background:A.bg,borderRadius:14,padding:"14px 16px"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                  <div style={{fontWeight:800,fontSize:14,color:A.p}}>📋 السجل (آخر {history.length})</div>
                  {history.length>0&&<span style={{fontSize:11,color:A.muted}}>الأحدث أولاً</span>}
                </div>
                {loadingHistory?<Spinner/>:history.length===0?(
                  <div style={{textAlign:"center",color:A.muted,padding:24,fontSize:13}}>📭 لا توجد عمليات بعد</div>
                ):(
                  <div style={{display:"flex",flexDirection:"column",gap:8}}>
                    {history.map(tx=>{
                      const amt=parseFloat(tx.amount)||0;
                      const positive=amt>0;
                      const tColor=typeColors[tx.type]||A.muted;
                      return (
                        <div key={tx.id} style={{background:A.card,borderRadius:10,padding:"10px 12px",borderRight:`3px solid ${tColor}`}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:3,flexWrap:"wrap"}}>
                                <Badge label={typeLabels[tx.type]||tx.type} color={tColor}/>
                                {tx.order_number&&<span style={{fontSize:11,color:A.muted,fontWeight:600}}>📦 {tx.order_number}</span>}
                              </div>
                              {tx.note&&<div style={{fontSize:12,color:A.muted,marginTop:2}}>{tx.note}</div>}
                              {tx.commission_rate&&tx.order_total&&(
                                <div style={{fontSize:11,color:A.muted,marginTop:2}}>{(parseFloat(tx.order_total)||0).toLocaleString("ar-SY")} × {tx.commission_rate}%</div>
                              )}
                              <div style={{fontSize:10,color:A.muted,marginTop:3}}>{fDT(tx.created_at)}</div>
                            </div>
                            <div style={{textAlign:"left",flexShrink:0}}>
                              <div style={{fontWeight:800,fontSize:14,color:positive?A.success:amt<0?A.red:A.muted,whiteSpace:"nowrap"}}>{positive?"+":""}{amt.toLocaleString("ar-SY")}</div>
                              <div style={{fontSize:10,color:A.muted,marginTop:2,whiteSpace:"nowrap"}}>الرصيد: {(parseFloat(tx.balance_after)||0).toLocaleString("ar-SY")}</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function CategoryImagesScreen(){
  const session=useAdminSession();
  const canAdd=session?.is_superadmin||session?.can_add_categories;
  const [cats,setCats]=useState([]);
  const [loading,setLoading]=useState(true);
  const [urls,setUrls]=useState({});
  const [saving,setSaving]=useState(null);
  const [uploading,setUploading]=useState(null);
  const [flash,setFlash]=useState({});
  const [errMsg,setErrMsg]=useState(null);

  useEffect(()=>{load();},[]);

  const load=async()=>{
    setLoading(true);
    const{data,error}=await supabase.from("categories").select("*").order("id");
    if(error){setErrMsg(error.message);}
    else{
      setCats(data||[]);
      const init={};
      (data||[]).forEach(c=>{init[c.id]=c.image_url||"";});
      setUrls(init);
    }
    setLoading(false);
  };

  const save=async(cat)=>{
    setSaving(cat.id);setErrMsg(null);
    const val=urls[cat.id]?.trim()||null;
    const{error}=await supabase.from("categories").update({image_url:val}).eq("id",cat.id);
    setSaving(null);
    if(error){setErrMsg("فشل الحفظ: "+error.message);}
    else{
      setCats(p=>p.map(c=>c.id===cat.id?{...c,image_url:val}:c));
      setFlash(p=>({...p,[cat.id]:true}));
      setTimeout(()=>setFlash(p=>({...p,[cat.id]:false})),2200);
    }
  };

  const upload=async(cat,file)=>{
    setUploading(cat.id);setErrMsg(null);
    try{
      const{publicUrl}=await adminUploadCategoryImage(file);
      setUrls(p=>({...p,[cat.id]:publicUrl}));
    }catch(e){setErrMsg(e.message);}
    finally{setUploading(null);}
  };

  const clear=async(cat)=>{
    setUrls(p=>({...p,[cat.id]:""}));
    await supabase.from("categories").update({image_url:null}).eq("id",cat.id);
    setCats(p=>p.map(c=>c.id===cat.id?{...c,image_url:null}:c));
  };

  if(loading)return <div style={{padding:60,textAlign:"center"}}><Spinner/></div>;

  return(
    <div style={{padding:"24px 20px",maxWidth:960,margin:"0 auto"}}>
      <TopBar title="🖼️ صور الأقسام" extra={
        <div style={{fontSize:12,color:A.muted}}>انقر «حفظ» بعد كل تعديل</div>
      }/>
      <div style={{padding:"20px 0"}}>
        {errMsg&&<div style={{background:"#FEE2E2",color:"#991B1B",padding:"10px 16px",borderRadius:10,marginBottom:16,fontSize:13}}>{errMsg}</div>}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:16}}>
          {cats.map(cat=>{
            const imgSrc=urls[cat.id];
            const isSaving=saving===cat.id;
            const isUp=uploading===cat.id;
            const ok=flash[cat.id];
            return(
              <div key={cat.id} style={{background:A.card,borderRadius:18,padding:16,border:`1px solid ${A.border}`,boxShadow:"0 2px 12px rgba(0,0,0,0.06)",display:"flex",flexDirection:"column",gap:12}}>
                {/* اسم القسم + إيموجي */}
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:44,height:44,borderRadius:12,background:cat.color||"#FF6635",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>{cat.emoji||"🛍️"}</div>
                  <div>
                    <div style={{fontWeight:800,fontSize:15,color:A.p}}>{cat.name}</div>
                    <div style={{fontSize:11,color:A.muted}}>ID: {cat.id}</div>
                  </div>
                </div>
                {/* معاينة الصورة الحالية */}
                <div style={{height:140,borderRadius:12,overflow:"hidden",background:cat.color||"#FF6635",position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  {imgSrc
                    ?<img src={imgSrc} style={{width:"100%",height:"100%",objectFit:"cover"}} alt={cat.name}
                        onError={e=>{e.target.style.display="none";}}/>
                    :<div style={{fontSize:52,filter:"drop-shadow(0 4px 8px rgba(0,0,0,0.3))"}}>{cat.emoji||"🛍️"}</div>
                  }
                  {imgSrc&&(
                    <button onClick={()=>clear(cat)} style={{position:"absolute",top:8,left:8,background:"rgba(0,0,0,0.55)",color:"white",border:"none",borderRadius:8,padding:"4px 10px",fontSize:11,cursor:"pointer",fontWeight:700}}>
                      ✕ حذف الصورة
                    </button>
                  )}
                </div>
                {/* حقل الرابط */}
                <div>
                  <div style={{fontSize:11,color:A.muted,marginBottom:5,fontWeight:600}}>رابط الصورة (URL)</div>
                  <input
                    type="text"
                    value={imgSrc}
                    onChange={e=>setUrls(p=>({...p,[cat.id]:e.target.value}))}
                    placeholder="https://images.unsplash.com/..."
                    style={{background:A.bg,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"9px 12px",fontSize:12,color:A.p,outline:"none",direction:"ltr",width:"100%",boxSizing:"border-box"}}
                  />
                </div>
                {/* أزرار الحفظ والرفع */}
                <div style={{display:"flex",gap:8}}>
                  <label style={{flex:1,background:A.bg,color:A.p,border:`1.5px solid ${A.border}`,borderRadius:10,padding:"9px",fontSize:12,fontWeight:700,cursor:"pointer",textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center",gap:5}}>
                    {isUp?"⏳ جارٍ...":"📁 رفع صورة"}
                    <input type="file" accept="image/*" style={{display:"none"}} disabled={isUp||isSaving}
                      onChange={e=>{if(e.target.files[0])upload(cat,e.target.files[0]);}}/>
                  </label>
                  <button onClick={()=>save(cat)} disabled={isSaving||isUp}
                    style={{flex:1,background:ok?"#10B981":A.s,color:"white",border:"none",borderRadius:10,padding:"9px",fontSize:13,fontWeight:800,cursor:isSaving||isUp?"not-allowed":"pointer",opacity:isSaving||isUp?0.7:1,transition:"background 0.3s"}}>
                    {isSaving?"⏳ حفظ...":ok?"✓ تم":"💾 حفظ"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SplashAdsScreen() {
  const [ads, setAds]         = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState({image_url:"",video_url:"",duration_seconds:4,is_active:true});
  const [editId, setEditId]   = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [toast, setToast]     = useState("");
  const [confirmDel, setConfirmDel] = useState(null);

  const load = async () => {
    setLoading(true);
    try { setAds(await adminGetSplashAds()); }
    catch(e){ console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[]);

  const flash = msg => { setToast(msg); setTimeout(()=>setToast(""),3000); };

  const openNew  = () => { setEditId(null); setForm({image_url:"",video_url:"",duration_seconds:4,is_active:true,expires_at:""}); setShowForm(true); };
  const openEdit = ad => { setEditId(ad.id); setForm({image_url:ad.image_url||"",video_url:ad.video_url||"",duration_seconds:ad.duration_seconds,is_active:ad.is_active,expires_at:ad.expires_at||""}); setShowForm(true); };

  const save = async () => {
    if (!form.image_url && !form.video_url) { alert("يجب إدخال رابط الصورة أو الفيديو"); return; }
    try {
      const payload = {...form, expires_at: form.expires_at || null};
      if (editId) await adminUpdateSplashAd(editId, payload);
      else await adminCreateSplashAd(payload);
      setShowForm(false); setEditId(null);
      flash(editId ? "تم التعديل ✓" : "تم الإضافة ✓");
      load();
    } catch(e){ alert(e.message); }
  };

  const del = async id => {
    try { await adminDeleteSplashAd(id); flash("تم الحذف"); load(); }
    catch(e){ alert(e.message); }
    setConfirmDel(null);
  };

  const toggle = async (ad) => {
    try { await adminToggleSplashAd(ad.id, !ad.is_active); load(); }
    catch(e){ alert(e.message); }
  };

  const upload = async e => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await adminUploadSplashImage(file);
      setForm(f => ({...f, image_url: publicUrl}));
    } catch(err){ alert(err.message); }
    finally { setUploading(false); }
  };

  const uploadVideo = async e => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingVideo(true);
    try {
      const { publicUrl } = await adminUploadSplashVideo(file);
      setForm(f => ({...f, video_url: publicUrl}));
    } catch(err){ alert(err.message); }
    finally { setUploadingVideo(false); }
  };

  return (
    <div>
      <TopBar title="إعلان الترحيب" extra={
        <button onClick={openNew} style={{background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",border:"none",borderRadius:12,padding:"9px 18px",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
          <Ic n="plus" size={16} color="white"/> إعلان جديد
        </button>
      }/>

      {toast && <Toast msg={toast} color={A.success}/>}
      {confirmDel && <ConfirmModal msg="حذف هذا الإعلان؟" onConfirm={()=>del(confirmDel)} onCancel={()=>setConfirmDel(null)}/>}

      <div style={{padding:"20px 24px"}}>
        {/* شرح */}
        <div style={{background:`${A.blue}12`,border:`1px solid ${A.blue}30`,borderRadius:14,padding:"12px 18px",marginBottom:20,fontSize:13,color:A.p,lineHeight:1.8}}>
          💡 الإعلان المفعّل يظهر عند فتح التطبيق على كامل الشاشة لمدة محددة مع زر تخطي. يُعرض إعلان واحد فقط (الأحدث المفعّل).
        </div>

        {loading ? <Spinner/> : ads.length===0 ? (
          <div style={{textAlign:"center",padding:60,color:A.muted}}>
            <div style={{fontSize:48,marginBottom:12}}>📢</div>
            <div style={{fontSize:15,fontWeight:600}}>لا توجد إعلانات بعد</div>
            <div style={{fontSize:13,marginTop:6}}>أضف إعلانك الأول</div>
          </div>
        ) : (
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
            {ads.map(ad=>(
              <div key={ad.id} style={{background:A.card,borderRadius:18,overflow:"hidden",boxShadow:"0 2px 12px rgba(26,11,46,0.07)",border:`1px solid ${A.border}`,opacity:ad.is_active?1:0.65}}>
                {/* صورة/فيديو المعاينة */}
                <div style={{height:160,background:"#0F0E18",position:"relative",overflow:"hidden"}}>
                  {ad.image_url ? (
                    <img src={ad.image_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                  ) : (
                    <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",color:"rgba(255,255,255,0.3)",fontSize:13}}>{ad.video_url?"🎬 يحتوي فيديو إقلاع":"لا توجد صورة"}</div>
                  )}
                  <div style={{position:"absolute",top:8,right:8,display:"flex",gap:6}}>
                    <Badge label={ad.is_active?"مفعّل":"موقف"} color={ad.is_active?A.success:A.muted}/>
                    {ad.video_url && <span style={{background:"rgba(0,0,0,0.7)",borderRadius:20,padding:"3px 8px",color:"white",fontSize:11,fontWeight:700}}>🎬</span>}
                  </div>
                  <div style={{position:"absolute",bottom:8,left:8,display:"flex",gap:6}}>
                    <span style={{background:"rgba(0,0,0,0.6)",borderRadius:8,padding:"4px 10px",color:"white",fontSize:12,fontWeight:700}}>⏱ {ad.duration_seconds}ث</span>
                    {ad.expires_at && <span style={{background:"rgba(0,0,0,0.6)",borderRadius:8,padding:"4px 10px",color:"white",fontSize:12,fontWeight:700}}>📅 {ad.expires_at}</span>}
                  </div>
                </div>
                {/* أزرار */}
                <div style={{padding:"12px 14px",display:"flex",gap:8,alignItems:"center"}}>
                  <Toggle on={ad.is_active} onChange={()=>toggle(ad)}/>
                  <span style={{fontSize:12,color:A.muted,flex:1}}>{fDate(ad.created_at)}</span>
                  <button onClick={()=>openEdit(ad)} style={{background:`${A.blue}15`,color:A.blue,border:"none",borderRadius:9,padding:"6px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>تعديل</button>
                  <button onClick={()=>setConfirmDel(ad.id)} style={{background:`${A.red}15`,color:A.red,border:"none",borderRadius:9,padding:"6px 12px",fontSize:12,fontWeight:700,cursor:"pointer"}}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* فورم الإضافة/التعديل */}
      {showForm && (
        <div style={{position:"fixed",inset:0,background:"rgba(15,11,40,0.6)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:20}}>
          <div className="mz-modal-pop" style={{background:A.card,borderRadius:24,width:"min(480px,96vw)",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 80px rgba(0,0,0,0.25)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontWeight:800,fontSize:16,color:A.p}}>{editId?"تعديل الإعلان":"إعلان جديد"}</span>
              <button onClick={()=>setShowForm(false)} style={{background:`${A.red}15`,color:A.red,border:"none",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontWeight:700}}>✕</button>
            </div>
            <div style={{padding:"20px 24px",display:"flex",flexDirection:"column",gap:18}}>

              {/* معاينة */}
              {form.image_url && (
                <div style={{height:180,borderRadius:14,overflow:"hidden",background:"#111",flexShrink:0}}>
                  <img src={form.image_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                </div>
              )}

              {/* رفع صورة */}
              <Field label="صورة الإعلان (تظهر بعد تسجيل الدخول)">
                <label style={{display:"flex",alignItems:"center",gap:10,background:A.bg,border:`1.5px dashed ${A.border}`,borderRadius:12,padding:"12px 16px",cursor:"pointer"}}>
                  <input type="file" accept="image/*" onChange={upload} style={{display:"none"}}/>
                  <span style={{fontSize:20}}>🖼️</span>
                  <span style={{fontSize:13,color:A.muted}}>{uploading?"⏳ جاري الرفع...":"اختر صورة من جهازك"}</span>
                </label>
              </Field>

              <Field label="أو أدخل رابط الصورة">
                <FInput
                  dir="ltr"
                  placeholder="https://..."
                  value={form.image_url}
                  onChange={e=>setForm(f=>({...f,image_url:e.target.value}))}
                />
              </Field>

              {/* فيديو الإقلاع */}
              <div style={{borderTop:`1px solid ${A.border}`,paddingTop:14}}>
                <div style={{fontSize:12,color:A.blue,fontWeight:700,marginBottom:10}}>🎬 فيديو شاشة الإقلاع (اختياري)</div>
                {form.video_url && (
                  <div style={{background:"#111",borderRadius:10,padding:"8px 12px",marginBottom:10,display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:18}}>🎬</span>
                    <span style={{fontSize:12,color:"#7CF",wordBreak:"break-all",flex:1}}>{form.video_url.split('/').pop()}</span>
                    <button onClick={()=>setForm(f=>({...f,video_url:""}))} style={{background:"rgba(255,0,0,0.2)",color:"#f88",border:"none",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:11}}>حذف</button>
                  </div>
                )}
                <label style={{display:"flex",alignItems:"center",gap:10,background:A.bg,border:`1.5px dashed ${A.border}`,borderRadius:12,padding:"12px 16px",cursor:"pointer"}}>
                  <input type="file" accept="video/*" onChange={uploadVideo} style={{display:"none"}}/>
                  <span style={{fontSize:20}}>🎬</span>
                  <span style={{fontSize:13,color:A.muted}}>{uploadingVideo?"⏳ جاري رفع الفيديو...":"ارفع فيديو الإقلاع (mp4, webm...)"}</span>
                </label>
                <div style={{marginTop:8}}>
                  <FInput
                    dir="ltr"
                    placeholder="أو الصق رابط الفيديو هنا..."
                    value={form.video_url}
                    onChange={e=>setForm(f=>({...f,video_url:e.target.value}))}
                  />
                </div>
              </div>

              {/* مدة الظهور + تاريخ الانتهاء */}
              <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                <Field label="مدة الظهور (ثواني)">
                  <FInput
                    type="number" min="2" max="30"
                    value={form.duration_seconds}
                    onChange={e=>setForm(f=>({...f,duration_seconds:parseInt(e.target.value)||4}))}
                    style={{width:110}}
                  />
                </Field>
                <Field label="تاريخ الانتهاء (اختياري)">
                  <FInput
                    type="date" dir="ltr"
                    value={form.expires_at}
                    onChange={e=>setForm(f=>({...f,expires_at:e.target.value}))}
                    style={{width:170}}
                  />
                </Field>
              </div>
              {form.expires_at && (
                <div style={{fontSize:12,color:A.muted,marginTop:-10}}>
                  📅 الإعلان سيتوقف تلقائياً بعد {form.expires_at}
                </div>
              )}

              {/* حالة */}
              <div style={{display:"flex",alignItems:"center",gap:12}}>
                <Toggle on={form.is_active} onChange={v=>setForm(f=>({...f,is_active:v}))}/>
                <span style={{fontSize:13,color:A.muted}}>{form.is_active?"مفعّل — سيظهر في التطبيق":"موقف — لن يظهر"}</span>
              </div>

              {/* أزرار */}
              <div style={{display:"flex",gap:10,marginTop:4}}>
                <button onClick={()=>setShowForm(false)} className="mz-btn-ghost" style={{flex:1}}>إلغاء</button>
                <button onClick={save} style={{flex:2,background:`linear-gradient(135deg,${A.s},#C20899)`,color:"white",border:"none",borderRadius:12,padding:"13px",fontSize:14,fontWeight:800,cursor:"pointer"}}>
                  {editId?"حفظ التعديلات":"إضافة الإعلان"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminAccountsScreen(){
  const session=useAdminSession();
  const [accounts,setAccounts]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showForm,setShowForm]=useState(false);
  const [editTarget,setEditTarget]=useState(null);
  const [form,setForm]=useState({username:"",password:"",display_name:"",can_add_drivers:true,can_add_stores:true,can_add_categories:false,can_add_banners:false,can_add_offers:false,can_add_vip:false,can_add_scheduled:false});
  const [saving,setSaving]=useState(false);
  const [err,setErr]=useState("");
  const [toast,setToast]=useState("");
  const [confirmDel,setConfirmDel]=useState(null);
  const [showCreds,setShowCreds]=useState(false);
  const [credsForm,setCredsForm]=useState({old_password:"",new_username:"",new_password:""});
  const [credsSaving,setCredsSaving]=useState(false);
  const [credsErr,setCredsErr]=useState("");

  const showToast=(msg)=>{setToast(msg);setTimeout(()=>setToast(""),3500);};

  const load=async()=>{
    setLoading(true);
    const {data}=await supabase.rpc("admin_get_accounts");
    setAccounts(data||[]);
    setLoading(false);
  };
  useEffect(()=>{load();},[]);

  const openNew=()=>{setEditTarget(null);setForm({username:"",password:"",display_name:"",can_add_drivers:true,can_add_stores:true,can_add_categories:false,can_add_banners:false,can_add_offers:false,can_add_vip:false,can_add_scheduled:false});setErr("");setShowForm(true);};
  const openEdit=(a)=>{setEditTarget(a);setForm({username:a.username,password:"",display_name:a.display_name||"",can_add_drivers:a.can_add_drivers,can_add_stores:a.can_add_stores,can_add_categories:a.can_add_categories,can_add_banners:a.can_add_banners,can_add_offers:a.can_add_offers,can_add_vip:a.can_add_vip,can_add_scheduled:a.can_add_scheduled});setErr("");setShowForm(true);};

  const save=async()=>{
    if(!form.username.trim()){setErr("اسم المستخدم مطلوب");return;}
    if(!editTarget&&!form.password.trim()){setErr("كلمة المرور مطلوبة");return;}
    setSaving(true);setErr("");
    try{
      const hash=form.password?await hashPassword(form.password):"";
      const perms={can_add_drivers:form.can_add_drivers,can_add_stores:form.can_add_stores,can_add_categories:form.can_add_categories,can_add_banners:form.can_add_banners,can_add_offers:form.can_add_offers,can_add_vip:form.can_add_vip,can_add_scheduled:form.can_add_scheduled};
      if(editTarget){
        const {data,error}=await supabase.rpc("admin_update_account",{p_caller_id:session.id,p_target_id:editTarget.id,p_username:form.username,p_display_name:form.display_name,p_new_password_hash:hash,p_permissions:perms});
        if(error||data?.error)throw new Error(error?.message||data?.error);
      }else{
        const {data,error}=await supabase.rpc("admin_create_account",{p_caller_id:session.id,p_username:form.username,p_password_hash:hash,p_display_name:form.display_name||form.username,p_permissions:perms});
        if(error||data?.error)throw new Error(error?.message||data?.error);
      }
      setShowForm(false);load();showToast(editTarget?"تم التحديث ✓":"تم الإنشاء ✓");
    }catch(e){setErr(e.message);}
    finally{setSaving(false);}
  };

  const del=async(id)=>{
    const {error}=await supabase.rpc("admin_delete_account",{p_caller_id:session.id,p_target_id:id});
    if(!error){load();showToast("تم الحذف");} setConfirmDel(null);
  };

  const saveCreds=async()=>{
    if(!credsForm.old_password){setCredsErr("أدخل كلمة المرور الحالية");return;}
    setCredsSaving(true);setCredsErr("");
    try{
      const oldHash=await hashPassword(credsForm.old_password);
      const newHash=credsForm.new_password?await hashPassword(credsForm.new_password):"";
      const {data,error}=await supabase.rpc("admin_change_credentials",{p_admin_id:session.id,p_old_hash:oldHash,p_new_username:credsForm.new_username||"",p_new_password_hash:newHash});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      const updated={...session,username:credsForm.new_username||session.username};
      localStorage.setItem("mz_admin_session",JSON.stringify(updated));
      setShowCreds(false);showToast("تم تحديث بياناتك ✓");
    }catch(e){setCredsErr(e.message);}
    finally{setCredsSaving(false);}
  };

  const PERM_LABELS=[{k:"can_add_drivers",l:"إضافة سائقين"},{k:"can_add_stores",l:"إضافة متاجر"},{k:"can_add_categories",l:"إضافة أقسام/صور"},{k:"can_add_banners",l:"إضافة بانرات"},{k:"can_add_offers",l:"إضافة عروض"},{k:"can_add_vip",l:"إدارة VIP"},{k:"can_add_scheduled",l:"طلبات مؤجلة"}];
  const INP={width:"100%",border:`1.5px solid ${A.border}`,borderRadius:10,padding:"10px 14px",fontSize:13,color:A.p,background:"#FAFAFA",fontFamily:"'Cairo',sans-serif",outline:"none"};

  return(
    <div style={{padding:"0 0 80px"}}>
      <Toast msg={toast} color={A.success}/>
      <TopBar title="إدارة المسؤولين" extra={
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>{setCredsForm({old_password:"",new_username:"",new_password:""});setCredsErr("");setShowCreds(true);}} style={{background:"rgba(250,9,127,0.08)",color:A.s,border:`1px solid ${A.s}30`,borderRadius:10,padding:"8px 16px",fontSize:13,fontWeight:700,cursor:"pointer"}}>تغيير بياناتي</button>
          <button onClick={openNew} style={{background:`linear-gradient(135deg,${A.s},${A.a})`,color:"#fff",borderRadius:10,padding:"8px 18px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer",boxShadow:`0 4px 14px ${A.s}40`}}>+ مسؤول جديد</button>
        </div>
      }/>
      <div style={{padding:20}}>
        {loading?<Spinner/>:accounts.length===0?
          <div style={{textAlign:"center",padding:60,color:A.muted}}>لا يوجد مسؤولون آخرون بعد</div>:
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            {accounts.map(a=>(
              <div key={a.id} style={{background:A.card,borderRadius:16,padding:"16px 20px",border:`1px solid ${A.border}`,display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
                <div style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,${A.s}22,${A.a}22)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>👤</div>
                <div style={{flex:1,minWidth:120}}>
                  <div style={{fontWeight:700,color:A.p,fontSize:14}}>{a.display_name||a.username}</div>
                  <div style={{fontSize:12,color:A.muted,direction:"ltr"}}>@{a.username}</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:4,marginTop:6}}>
                    {PERM_LABELS.filter(p=>a[p.k]).map(p=>(
                      <span key={p.k} style={{background:`${A.success}15`,color:A.success,fontSize:10,fontWeight:700,borderRadius:6,padding:"2px 7px"}}>{p.l}</span>
                    ))}
                    {PERM_LABELS.filter(p=>a[p.k]).length===0&&<span style={{color:A.muted,fontSize:11}}>عرض فقط</span>}
                  </div>
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>openEdit(a)} style={{background:`${A.blue}15`,color:A.blue,borderRadius:9,padding:"7px 14px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer"}}>تعديل</button>
                  <button onClick={()=>setConfirmDel(a)} style={{background:`${A.red}15`,color:A.red,borderRadius:9,padding:"7px 14px",fontSize:12,fontWeight:700,border:"none",cursor:"pointer"}}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        }
      </div>

      {showForm&&(
        <div style={{position:"fixed",inset:0,background:"rgba(15,11,40,0.6)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:20}}>
          <div style={{background:A.card,borderRadius:22,width:"min(480px,96vw)",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 80px rgba(0,0,0,0.22)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontWeight:800,fontSize:16,color:A.p}}>{editTarget?"تعديل مسؤول":"مسؤول جديد"}</span>
              <button onClick={()=>setShowForm(false)} style={{background:A.border,borderRadius:8,padding:"6px 10px",fontSize:13,color:A.muted,border:"none",cursor:"pointer"}}>✕</button>
            </div>
            <div style={{padding:"20px 24px",display:"flex",flexDirection:"column",gap:14}}>
              {err&&<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:10,padding:"10px 14px",color:A.red,fontSize:13}}>{err}</div>}
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>اسم المستخدم *</label><input value={form.username} onChange={e=>setForm(p=>({...p,username:e.target.value}))} placeholder="hosam" style={{...INP,direction:"ltr"}}/></div>
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>الاسم المعروض</label><input value={form.display_name} onChange={e=>setForm(p=>({...p,display_name:e.target.value}))} placeholder="حسام" style={INP}/></div>
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>{editTarget?"كلمة مرور جديدة (اتركها فارغة للإبقاء)":"كلمة المرور *"}</label><input value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} type="password" placeholder="••••••••" style={{...INP,direction:"ltr"}}/></div>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:A.muted,marginBottom:10}}>الصلاحيات</div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {PERM_LABELS.map(p=>(
                    <div key={p.k} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 12px",background:A.bg,borderRadius:10}}>
                      <span style={{fontSize:13,color:A.p}}>{p.l}</span>
                      <Toggle on={form[p.k]} onChange={v=>setForm(prev=>({...prev,[p.k]:v}))}/>
                    </div>
                  ))}
                </div>
              </div>
              <button onClick={save} disabled={saving} style={{background:`linear-gradient(135deg,${A.s},${A.a})`,color:"#fff",borderRadius:12,padding:"13px",fontSize:14,fontWeight:800,border:"none",cursor:saving?"not-allowed":"pointer",opacity:saving?0.7:1,marginTop:4}}>
                {saving?"⏳ جاري الحفظ...":editTarget?"حفظ التعديلات":"إنشاء الحساب"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreds&&(
        <div style={{position:"fixed",inset:0,background:"rgba(15,11,40,0.6)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:2000,padding:20}}>
          <div style={{background:A.card,borderRadius:22,width:"min(420px,96vw)",boxShadow:"0 24px 80px rgba(0,0,0,0.22)"}}>
            <div style={{padding:"20px 24px",borderBottom:`1px solid ${A.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontWeight:800,fontSize:16,color:A.p}}>تغيير بياناتي</span>
              <button onClick={()=>setShowCreds(false)} style={{background:A.border,borderRadius:8,padding:"6px 10px",fontSize:13,color:A.muted,border:"none",cursor:"pointer"}}>✕</button>
            </div>
            <div style={{padding:"20px 24px",display:"flex",flexDirection:"column",gap:14}}>
              {credsErr&&<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:10,padding:"10px 14px",color:A.red,fontSize:13}}>{credsErr}</div>}
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>كلمة المرور الحالية *</label><input value={credsForm.old_password} onChange={e=>setCredsForm(p=>({...p,old_password:e.target.value}))} type="password" placeholder="••••••••" style={{...INP,direction:"ltr"}}/></div>
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>اسم المستخدم الجديد (اتركه فارغاً للإبقاء)</label><input value={credsForm.new_username} onChange={e=>setCredsForm(p=>({...p,new_username:e.target.value}))} placeholder={session?.username} style={{...INP,direction:"ltr"}}/></div>
              <div><label style={{fontSize:12,fontWeight:600,color:A.muted,display:"block",marginBottom:6}}>كلمة المرور الجديدة (اتركها فارغة للإبقاء)</label><input value={credsForm.new_password} onChange={e=>setCredsForm(p=>({...p,new_password:e.target.value}))} type="password" placeholder="••••••••" style={{...INP,direction:"ltr"}}/></div>
              <button onClick={saveCreds} disabled={credsSaving} style={{background:`linear-gradient(135deg,${A.s},${A.a})`,color:"#fff",borderRadius:12,padding:"13px",fontSize:14,fontWeight:800,border:"none",cursor:credsSaving?"not-allowed":"pointer",opacity:credsSaving?0.7:1}}>
                {credsSaving?"⏳ جاري الحفظ...":"حفظ التغييرات"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDel&&<ConfirmModal msg={`حذف حساب "${confirmDel.display_name||confirmDel.username}"؟`} onConfirm={()=>del(confirmDel.id)} onCancel={()=>setConfirmDel(null)}/>}
    </div>
  );
}

export default function AdminApp(){
  const isMobile=useIsMobile();
  const [adminSession,setAdminSession]=useState(()=>{try{const s=localStorage.getItem("mz_admin_session");return s?JSON.parse(s):null;}catch{return null;}});
  const [screen,setScreen]=useState("dashboard");
  const [stats,setStats]=useState(null);
  const [orders,setOrders]=useState([]);
  const [statsLoading,setStatsLoading]=useState(true);
  const [newOrders,setNewOrders]=useState([]);
  const go=s=>setScreen(s);

  useEffect(()=>{
    if(!adminSession)return;
    const load=async()=>{
      try{const [st,or]=await Promise.all([getAdminStats(),adminGetOrders()]);setStats(st);setOrders(or);}
      catch(e){console.error(e);}
      finally{setStatsLoading(false);}
    };
    load();
  },[adminSession]);

  useEffect(()=>{
    if(!adminSession)return;
    const unsub=subscribeToAllOrders(
      (payload)=>{setOrders(prev=>[payload.new,...prev]);setNewOrders(prev=>[payload.new,...prev]);setStats(prev=>prev?{...prev,todayOrders:(prev.todayOrders||0)+1,pendingOrders:(prev.pendingOrders||0)+1}:prev);},
      (payload)=>{setOrders(prev=>prev.map(o=>o.id===payload.new.id?{...o,...payload.new}:o));}
    );
    return()=>unsub();
  },[adminSession]);

  const handleUpdateStatus=async(orderId,status)=>{
    await updateOrderStatus(orderId,status);
    setOrders(prev=>prev.map(o=>o.id===orderId?{...o,status}:o));
  };

  const handleAssignDriver=async(orderId,driverId,earn)=>{
    await acceptDelivery(orderId,driverId,earn);
    setOrders(prev=>prev.map(o=>o.id===orderId?{...o,status:"on_the_way"}:o));
  };

  if(!adminSession)return <AdminLogin onLogin={(s)=>{setAdminSession(s);}}/>;

  const SCREENS={
    dashboard:<DashboardScreen stats={stats} loading={statsLoading} newOrders={newOrders}/>,
    orders:<OrdersScreen orders={orders} loading={statsLoading} onUpdateStatus={handleUpdateStatus} onAssignDriver={handleAssignDriver}/>,
    users:<UsersScreen loading={statsLoading}/>,
    stores:<StoresScreen/>,
    drivers:<DriversScreen/>,
    feedback:<FeedbackScreen/>,
    wallets:<WalletsScreen/>,
    banners:<BannersScreen/>,
    categories:<CategoryImagesScreen/>,
    splashads:<SplashAdsScreen/>,
    broadcast:<BroadcastScreen/>,
    complaints:<FeedbackScreen/>,
    scheduled:<ScheduledOrdersScreen/>,
    vip:<VipRewardsScreen/>,
    offers:<OffersScreen/>,
    reports:<ReportsScreen orders={orders} stats={stats}/>,
    adminaccounts:<AdminAccountsScreen/>,
  };

  return (
    <AdminSessionContext.Provider value={adminSession}>
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&display=swap');

/* ── Reset ── */
*{box-sizing:border-box;margin:0;padding:0}
button{cursor:pointer;border:none;background:none;font-family:'Cairo',sans-serif}
input,textarea,select,th,td{font-family:'Cairo',sans-serif}

/* ── Scrollbar ── */
::-webkit-scrollbar{width:6px;height:6px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#FA097F55,#C2089955);border-radius:6px}
::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#FA097F,#C20899)}

/* ── Variables ── */
:root{
  --mz-pink:#FA097F; --mz-cyan:#C20899;
  --mz-purple:#1B1A2E; --mz-dark:#0F0E18;
  --mz-shadow-sm:0 1px 4px rgba(26,11,46,.06);
  --mz-shadow-md:0 4px 18px rgba(26,11,46,.10);
  --mz-shadow-lg:0 12px 40px rgba(26,11,46,.16);
  --mz-radius:14px; --mz-radius-lg:20px;
}

/* ── Global ── */
*{box-sizing:border-box;}
*{transition:background-color .18s,border-color .18s,box-shadow .22s,opacity .18s,transform .15s;}
img{transition:transform .2s ease;}

/* ── Animations ── */
@keyframes mzSpin{to{transform:rotate(360deg)}}
@keyframes mzFade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes mzPop{0%{opacity:0;transform:scale(.92)}100%{opacity:1;transform:scale(1)}}
@keyframes mzGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes mzDash{from{stroke-dashoffset:var(--mz-len)}to{stroke-dashoffset:0}}
@keyframes mzSlideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}

/* ── TopBar ── */
.admin-topbar{animation:mzFade .35s ease both;box-shadow:0 1px 0 rgba(26,11,46,.06);}
.admin-topbar > span{
  background:linear-gradient(90deg,var(--mz-pink),var(--mz-cyan));
  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
  font-weight:800!important;
}

/* ── Buttons ── */
button{transition:all .17s ease;font-family:'Cairo',sans-serif;}
button:not(:disabled):hover{filter:brightness(1.06);transform:translateY(-1px);box-shadow:var(--mz-shadow-md);}
button:not(:disabled):active{transform:scale(.97) translateY(0);}
button:disabled{opacity:.5;cursor:not-allowed!important;}

.mz-btn-ghost{
  background:#F5F3FA;color:#4B4669;border-radius:12px;padding:11px 16px;
  font-size:13px;font-weight:600;border:1.5px solid #E8E2F4;cursor:pointer;
  font-family:'Cairo',sans-serif;letter-spacing:.1px;
}
.mz-btn-ghost:hover{background:#EDE8F7!important;border-color:#D5CCEA!important;}

/* ── Date inputs always LTR ── */
input[type="date"],input[type="datetime-local"],input[type="time"]{
  direction:ltr;text-align:left;unicode-bidi:isolate;
}

/* ── Inputs & selects ── */
input:focus,textarea:focus,select:focus{
  outline:none;
  border-color:var(--mz-pink)!important;
  box-shadow:0 0 0 3px rgba(250,9,127,.10)!important;
}
select{-webkit-appearance:none;appearance:none;}

/* ── Tables ── */
table{border-collapse:collapse;width:100%;}
table th{
  background:#F6F3FC;font-size:11.5px;font-weight:700;
  color:#8B82A7;padding:12px 16px;text-align:right;
  border-bottom:1.5px solid #EAE4F4;letter-spacing:.4px;white-space:nowrap;
}
table td{
  padding:13px 16px;font-size:13px;color:#1B1A2E;
  border-bottom:1px solid #F0EBF8;vertical-align:middle;
}
table tbody tr{transition:background .12s;}
table tbody tr:hover{background:#FAF7FF;}
table tbody tr:last-child td{border-bottom:none;}

/* ── Section card wrapper ── */
.mz-section{
  background:#fff;border-radius:18px;
  box-shadow:0 2px 12px rgba(26,11,46,.06);
  border:1px solid rgba(234,228,244,.8);
  overflow:hidden;
}
.mz-section-hd{
  padding:16px 20px;border-bottom:1px solid #EAE4F4;
  display:flex;align-items:center;justify-content:space-between;
  background:linear-gradient(135deg,#FDFCFF,#F8F4FE);
}
.mz-section-hd h3{margin:0;font-size:15px;font-weight:800;color:#1B1A2E;}

/* ── KPI stat cards ── */
.admin-stats-grid > div{
  animation:mzFade .5s ease both;will-change:transform,opacity;
  border:1px solid rgba(234,228,244,.8);
}
.admin-stats-grid > div:nth-child(1){animation-delay:.04s}
.admin-stats-grid > div:nth-child(2){animation-delay:.09s}
.admin-stats-grid > div:nth-child(3){animation-delay:.13s}
.admin-stats-grid > div:nth-child(4){animation-delay:.17s}
.admin-stats-grid > div:nth-child(5){animation-delay:.21s}
.admin-stats-grid > div:nth-child(6){animation-delay:.25s}
.admin-stats-grid > div:nth-child(7){animation-delay:.29s}
.admin-stats-grid > div:nth-child(8){animation-delay:.33s}
.admin-stats-grid > div:hover{
  transform:translateY(-4px);
  box-shadow:0 10px 32px rgba(26,11,46,.12)!important;
  border-color:rgba(250,9,127,.15)!important;
}

/* ── Modal ── */
.mz-modal-pop{animation:mzPop .28s cubic-bezier(.34,1.4,.64,1) both;}
.mz-slide-up{animation:mzSlideUp .3s ease both;}

/* ── Chart helpers ── */
.mz-bar{transform-origin:bottom center;animation:mzGrow .7s cubic-bezier(.2,.8,.2,1) both;}
.mz-donut-seg{animation:mzDash 1s ease both;}
.mz-card-in{animation:mzPop .45s ease both;}

/* ── Mobile nav ── */
.admin-mobile-nav{backdrop-filter:blur(12px);}
.admin-mobile-nav::-webkit-scrollbar{display:none}

/* ── Banner ── */
.banner-card-row{display:flex;align-items:stretch;flex-wrap:wrap;}

/* ── Scrollbar in page ── */
.admin-page-scroll::-webkit-scrollbar{width:4px;}
.admin-page-scroll::-webkit-scrollbar-thumb{background:#DDD6EE;border-radius:4px;}

/* ── Progress bar style ── */
.mz-progress-track{
  height:8px;border-radius:6px;background:#EDE8F7;overflow:hidden;
}
.mz-progress-fill{
  height:100%;border-radius:6px;
  background:linear-gradient(90deg,var(--mz-pink),var(--mz-cyan));
  transition:width .6s cubic-bezier(.4,0,.2,1);
}

/* ── 📱 Mobile ≤768px ── */
@media(max-width:768px){
  .admin-topbar{padding:13px 15px!important;background:rgba(247,244,251,.96)!important;}
  .admin-topbar > span{font-size:15px!important;}
  .admin-stats-grid{grid-template-columns:1fr 1fr!important;gap:10px!important;}
  .admin-stats-grid > div{padding:12px 13px!important;border-radius:14px!important;}
  table th{font-size:11px!important;padding:9px 11px!important;}
  table td{font-size:12px!important;padding:10px 11px!important;}
  input,textarea,select{font-size:14px!important;}
  button{font-size:13px!important;}
  .banner-card-row{flex-direction:column;}
  .banner-card-row>div:first-child{flex:none!important;}
}

/* ── Tiny ≤380px ── */
@media(max-width:380px){
  .admin-stats-grid{grid-template-columns:1fr!important;}
  .admin-mobile-nav button{min-width:60px!important;padding:8px 5px!important;}
  .admin-mobile-nav button span{font-size:9px!important;}
}
`}</style>
      <div style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",minHeight:"100vh",display:"flex",background:A.bg}}>
        {!isMobile&&<Sidebar screen={screen} go={go} stats={stats} isMobile={false}/>}
        <div style={{flex:1,overflowY:"auto",paddingBottom:isMobile?74:0,minWidth:0}}>{SCREENS[screen]||SCREENS.dashboard}</div>
        {isMobile&&<Sidebar screen={screen} go={go} stats={stats} isMobile={true}/>}
      </div>
    </>
    </AdminSessionContext.Provider>
  );
}