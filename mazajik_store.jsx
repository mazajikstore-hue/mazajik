import { useState, useEffect, useRef } from "react";
import { App as CapApp } from "@capacitor/app";
import { PushNotifications } from "@capacitor/push-notifications";
import {
  supabase,
  signInStore, signOut,
  getStoreByOwnerId, updateStore, toggleStoreOpen, getStoreStats,
  getStoreProducts, upsertProduct, toggleProductActive, updateProductStock,
  getActiveOffers, createOffer, toggleOffer,
  getMessages, sendMessage, subscribeToMessages,
  notifyMessageRecipient,
  // 🔔 نظام الإشعارات
  getMyNotifications, getUnreadNotificationCount,
  markNotificationAsRead, markAllNotificationsAsRead,
  deleteReadNotifications, subscribeToMyNotifications,
  useAuth,
} from "./mazajik_supabase";

const G = {
  p:"#1B1A2E", s:"#FA097F", a:"#C20899",
  bg:"#F4F3F7", card:"#FFFFFF", muted:"#9A98A6",
  border:"#EFEEF2", red:"#EF4444", blue:"#01A7F4",
  ok:"#10B981", dark:"#0F0E18",
};
const fp = p => p?.toLocaleString("ar-SY") + " ل.س";

const ICONS = {
  home:"M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75",
  sales:"M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  products:"M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  gift:"M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  back:"M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18",
  plus:"M12 4.5v15m7.5-7.5h-15",
  x:"M6 18L18 6M6 6l12 12",
  check:"M4.5 12.75l6 6 9-13.5",
  search:"M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z",
  user:"M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z",
  logout:"M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9",
  driver:"M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z",
  calendar:"M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5",
  bell:"M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
};
const Ic = ({n,size=20,color="currentColor"}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n]}/></svg>
);
const Spinner = () => (
  <div style={{display:"flex",justifyContent:"center",padding:40}}>
    <div style={{width:32,height:32,borderRadius:"50%",border:`3px solid ${G.border}`,borderTop:`3px solid ${G.s}`,animation:"spin 0.8s linear infinite"}}/>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>
);
const ErrMsg = ({msg}) => msg?(<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:12,padding:"12px 16px",color:"#991B1B",fontSize:13,margin:"8px 0"}}>⚠️ {msg}</div>):null;
const TopBar = ({title,back,go,extra}) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",background:G.card,borderBottom:`1px solid ${G.border}`}}>
    {back?<button onClick={()=>go(back)} style={{padding:8,borderRadius:12,background:G.bg}}><Ic n="back" size={18} color={G.p}/></button>:<div style={{width:36}}/>}
    <span style={{fontWeight:700,fontSize:17,color:G.p}}>{title}</span>
    {extra||<div style={{width:36}}/>}
  </div>
);
const Toggle = ({on,onChange}) => (
  <button onClick={()=>onChange(!on)} style={{width:44,height:24,borderRadius:12,background:on?G.s:"#D1D5DB",border:"none",cursor:"pointer",position:"relative",transition:"background 0.25s",padding:0,flexShrink:0}}>
    <div style={{position:"absolute",top:2,right:on?2:undefined,left:on?undefined:2,width:20,height:20,borderRadius:"50%",background:"white",boxShadow:"0 1px 4px rgba(0,0,0,0.2)",transition:"all 0.25s"}}/>
  </button>
);
const BottomNav = ({screen,go}) => (
  <div style={{display:"flex",background:G.card,borderTop:`1px solid ${G.border}`,padding:"8px 0 20px",flexShrink:0}}>
    {[
      {id:"dashboard",l:"الرئيسية",i:"home"},
      {id:"sales",l:"المبيعات",i:"sales"},
      {id:"products",l:"المنتجات",i:"products"},
      {id:"promos",l:"العروض",i:"gift"},
      {id:"profile",l:"حسابي",i:"user"},
    ].map(t=>{
      const act=screen===t.id;
      return (
        <button key={t.id} onClick={()=>go(t.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"4px 0"}}>
          <Ic n={t.i} size={22} color={act?G.s:G.muted}/>
          <span style={{fontSize:10,fontWeight:act?700:400,color:act?G.s:G.muted}}>{t.l}</span>
        </button>
      );
    })}
  </div>
);

// ── جلب سجل المبيعات مع بيانات السائق ─────────────────────────
const loadSalesLog = async (storeId) => {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      id, order_number, status, total, created_at, delivery_address,
      profiles(name, phone),
      order_items(product_name, product_emoji, quantity, subtotal),
      deliveries(
        id, driver_id, status, delivered_at,
        drivers(profiles(name, phone), vehicle_model, plate_number)
      )
    `)
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
};

// ──────────────────────────────────────────────────────────────
// SPLASH
// ──────────────────────────────────────────────────────────────

// ══════════════════════════════════════════════════════════════
//  🔔 NotificationDrawer — درج إشعارات المتجر
// ══════════════════════════════════════════════════════════════
function NotificationDrawer({ open, onClose, notifications, onMarkAllRead, onCleanup, onNotifClick, loading }) {
  if (!open) return null;
  const COLOR_MAP = { fuchsia:"#EC4899",indigo:"#9715AB",blue:G.blue,gold:G.a,success:G.s,red:G.red,muted:G.muted };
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
    <div onClick={onClose} style={{position:"absolute",inset:0,background:"rgba(10,61,46,0.55)",backdropFilter:"blur(6px)",zIndex:9990,animation:"fadeIn 0.25s ease"}}/>
    <div style={{position:"absolute",top:0,left:0,right:0,background:G.card,borderRadius:"0 0 24px 24px",zIndex:9991,maxHeight:"85%",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,0.25)",animation:"slideDownDrawer 0.35s cubic-bezier(0.34,1.4,0.64,1)",overflow:"hidden"}}>
      <div style={{padding:"16px 20px 14px",background:`linear-gradient(135deg, ${G.s}15, ${G.p}10)`,borderBottom:`1px solid ${G.border}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${G.s},${G.p})`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 4px 12px ${G.s}40`}}><span style={{fontSize:18}}>🔔</span></div>
            <div>
              <div style={{fontWeight:800,fontSize:15,color:G.p}}>الإشعارات</div>
              {unreadCount > 0 && (<div style={{fontSize:11,color:G.s,fontWeight:700}}>{unreadCount} جديدة</div>)}
            </div>
          </div>
          <button onClick={onClose} style={{width:34,height:34,borderRadius:11,background:G.bg,border:"none",cursor:"pointer",fontSize:16,color:G.muted}}>✕</button>
        </div>
        {notifications.length > 0 && (
          <div style={{display:"flex",gap:8,marginTop:6}}>
            {unreadCount > 0 && (<button onClick={onMarkAllRead} style={{flex:1,background:G.card,border:`1.5px solid ${G.s}40`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:G.s,cursor:"pointer"}}>✓ تعليم الكل كمقروء</button>)}
            {hasRead && (<button onClick={onCleanup} style={{flex:1,background:G.card,border:`1.5px solid ${G.muted}30`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:G.muted,cursor:"pointer"}}>🗑️ حذف القديم</button>)}
          </div>
        )}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"8px 14px 14px"}}>
        {loading ? (
          <div style={{textAlign:"center",padding:30,color:G.muted}}>جارٍ التحميل...</div>
        ) : notifications.length === 0 ? (
          <div style={{textAlign:"center",padding:"40px 20px",color:G.muted}}>
            <div style={{fontSize:48,marginBottom:10,opacity:0.4}}>🔕</div>
            <div style={{fontSize:14,fontWeight:700,color:G.p,marginBottom:4}}>لا توجد إشعارات</div>
            <div style={{fontSize:12}}>ستظهر هنا إشعارات الطلبات الجديدة</div>
          </div>
        ) : notifications.map(n => {
          const accent = COLOR_MAP[n.color] || G.s;
          return (
            <div key={n.id} onClick={() => onNotifClick(n)} style={{background:n.is_read?G.card:`${accent}08`,borderRadius:14,padding:"12px 14px",marginTop:8,cursor:"pointer",border:n.is_read?`1px solid ${G.border}`:`1.5px solid ${accent}30`,transition:"all 0.2s",position:"relative"}}>
              {!n.is_read && (<div style={{position:"absolute",top:12,right:12,width:8,height:8,borderRadius:"50%",background:accent,boxShadow:`0 0 8px ${accent}`}}/>)}
              <div style={{display:"flex",alignItems:"flex-start",gap:11}}>
                <div style={{width:42,height:42,borderRadius:12,background:`${accent}15`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>{n.icon || "🔔"}</div>
                <div style={{flex:1,minWidth:0,paddingLeft:16}}>
                  <div style={{fontWeight:n.is_read?600:800,fontSize:13.5,color:G.p,marginBottom:3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n.title}</div>
                  {n.body && (<div style={{fontSize:11.5,color:G.muted,lineHeight:1.6,marginBottom:4,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{n.body}</div>)}
                  <div style={{fontSize:10,color:G.muted,fontWeight:600,opacity:0.7}}>{relTime(n.created_at)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    <style>{`@keyframes slideDownDrawer{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes bellPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}`}</style>
  </>);
}

// ══════════════════════════════════════════════════════════════
//  🔔 NotificationToast — تنبيه فوري
// ══════════════════════════════════════════════════════════════
function NotificationToast({ notification, onClick, onClose }) {
  if (!notification) return null;
  const COLOR_MAP = { fuchsia:"#EC4899",indigo:"#9715AB",blue:G.blue,gold:G.a,success:G.s,red:G.red,muted:G.muted };
  const accent = COLOR_MAP[notification.color] || G.s;
  return (
    <div style={{position:"absolute",top:16,left:12,right:12,background:G.card,borderRadius:18,padding:"14px 14px",zIndex:9995,boxShadow:`0 16px 48px rgba(0,0,0,0.3), 0 0 0 1.5px ${accent}50`,cursor:"pointer",animation:"slideDownToast 0.4s cubic-bezier(0.34,1.4,0.64,1)",display:"flex",alignItems:"center",gap:12}} onClick={onClick}>
      <div style={{width:44,height:44,borderRadius:13,background:`linear-gradient(135deg, ${accent}, ${accent}cc)`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:22,boxShadow:`0 4px 14px ${accent}40`}}>{notification.icon || "🔔"}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontWeight:800,fontSize:13,color:G.p,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.title}</div>
        {notification.body && (<div style={{fontSize:11,color:G.muted,lineHeight:1.5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.body}</div>)}
      </div>
      <button onClick={(e) => { e.stopPropagation(); onClose(); }} style={{width:26,height:26,borderRadius:9,background:G.bg,border:"none",cursor:"pointer",fontSize:13,color:G.muted,flexShrink:0}}>✕</button>
      <style>{`@keyframes slideDownToast{from{transform:translateY(-100px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </div>
  );
}

function SplashScreen({go}) {
  useEffect(()=>{const t=setTimeout(()=>go("login"),2000);return()=>clearTimeout(t);},[]);
  return (
    <div style={{minHeight:844,background:`linear-gradient(160deg,${G.dark},#3E006A)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
      <div style={{fontSize:90,animation:"float 2s ease-in-out infinite"}}>🏪</div>
      <div style={{color:G.s,fontSize:46,fontWeight:900,letterSpacing:-1}}>مزاجيك</div>
      <div style={{color:"rgba(255,255,255,0.5)",fontSize:15}}>لوحة تحكم المتجر</div>
      <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}`}</style>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// DRIVER CHAT — المتجر يراسل السائق
// ──────────────────────────────────────────────────────────────
function DriverChatScreen({go,orderId,storeUserId}) {
  const [msgs,setMsgs]=useState([]);
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(true);
  const endRef=useRef(null);
  useEffect(()=>{
    if(!orderId)return;
    getMessages(orderId).then(setMsgs).catch(console.error).finally(()=>setLoading(false));
    const unsub=subscribeToMessages(orderId,(p)=>{ if(p.new) setMsgs(prev=>[...prev,p.new]); });
    return unsub;
  },[orderId]);
  useEffect(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),[msgs]);
  const send=async()=>{
    if(!msg.trim()||!orderId||!storeUserId)return;
    const t=msg; setMsg("");
    try{
      const newMsg=await sendMessage({orderId,senderId:storeUserId,senderRole:"store",text:t});
      setMsgs(prev=>[...prev,newMsg]);
      notifyMessageRecipient({orderId,senderRole:"store",text:t});
    }catch(e){ console.error(e); }
  };
  const faqs=["الطلب جاهز 📦","سأكون جاهزاً خلال 5 دقائق","نحن في انتظارك","شكراً 🙏"];
  return (
    <div style={{minHeight:844,background:G.bg,display:"flex",flexDirection:"column"}}>
      <div style={{background:`linear-gradient(135deg,${G.dark},#3E006A)`,padding:"20px 18px",display:"flex",alignItems:"center",gap:12}}>
        <button onClick={()=>go("dashboard")} style={{width:38,height:38,borderRadius:12,background:"rgba(255,255,255,0.12)",display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",fontSize:18,color:"white"}}>←</button>
        <div style={{flex:1,color:"white",fontWeight:800,fontSize:16}}>💬 تواصل مع السائق</div>
      </div>
      <div style={{background:G.card,padding:"8px 16px",borderBottom:`1px solid ${G.border}`,display:"flex",gap:8,overflowX:"auto",scrollbarWidth:"none"}}>
        {faqs.map(q=>(<button key={q} onClick={()=>setMsg(q)} style={{background:G.bg,border:`1.5px solid ${G.border}`,borderRadius:20,padding:"6px 12px",fontSize:11,color:G.p,fontWeight:500,flexShrink:0,whiteSpace:"nowrap",cursor:"pointer"}}>{q}</button>))}
      </div>
      {loading?<div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:32,height:32,borderRadius:"50%",border:`3px solid ${G.s}30`,borderTop:`3px solid ${G.s}`,animation:"spin 0.8s linear infinite"}}/></div>:(
        <div style={{flex:1,overflowY:"auto",padding:"16px 20px"}}>
          {msgs.length===0&&<div style={{textAlign:"center",color:G.muted,padding:40}}>لا توجد رسائل بعد</div>}
          {msgs.map((m,i)=>{
            const mine=m.sender_role==="store";
            return (<div key={i} style={{display:"flex",justifyContent:mine?"flex-end":"flex-start",marginBottom:12}}><div style={{maxWidth:"76%"}}><div style={{background:mine?G.s:G.card,color:mine?"white":G.p,borderRadius:mine?"18px 4px 18px 18px":"4px 18px 18px 18px",padding:"10px 14px",fontSize:13,lineHeight:1.6,border:mine?"none":`1px solid ${G.border}`}}>{m.text}<div style={{fontSize:10,opacity:0.65,marginTop:4}}>{new Date(m.created_at).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</div></div></div></div>);
          })}
          <div ref={endRef}/>
        </div>
      )}
      <div style={{padding:"12px 20px 28px",background:G.card,borderTop:`1px solid ${G.border}`,display:"flex",gap:10}}>
        <input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="اكتب رسالتك للسائق..." style={{flex:1,background:G.bg,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"12px 16px",fontSize:13,color:G.p,outline:"none"}}/>
        <button onClick={send} style={{background:G.s,borderRadius:14,width:46,height:46,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,border:"none",cursor:"pointer",fontSize:18,color:"white"}}>↑</button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────────────────────────
function LoginScreen({go,onLogin}) {
  const [phone,setPhone]=useState("");
  const [pass,setPass]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const login = async () => {
    if(!phone||!pass){setError("أدخل رقم الهاتف وكلمة المرور");return;}
    setLoading(true);setError("");
    try{
      const {user}=await signInStore({phone,password:pass});
      const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
      if(profile?.role!=="store"){
        await signOut();
        setError("بيانات الدخول غير صحيحة");
        setLoading(false);
        return;
      }
      onLogin(user);go("dashboard");
    }
    catch{setError("بيانات الدخول غير صحيحة");}
    finally{setLoading(false);}
  };
  return (
    <div style={{minHeight:844,background:G.bg,display:"flex",flexDirection:"column"}}>
      <div style={{background:`linear-gradient(160deg,${G.dark},#3E006A)`,padding:"60px 28px 40px"}}>
        <div style={{fontSize:48}}>🏪</div>
        <div style={{color:"white",fontSize:26,fontWeight:900,marginTop:8}}>مرحباً بك</div>
        <div style={{color:"rgba(255,255,255,0.5)",fontSize:14,marginTop:4}}>لوحة تحكم متجر مزاجيك</div>
      </div>
      <div style={{flex:1,padding:"28px 24px",display:"flex",flexDirection:"column",gap:16}}>
        <ErrMsg msg={error}/>
        {[{l:"البريد الإلكتروني",t:"email",v:phone,s:setPhone,p:"أدخل بريدك الإلكتروني"},{l:"كلمة المرور",t:"password",v:pass,s:setPass,p:"••••••••"}].map(f=>(
          <div key={f.l} style={{display:"flex",flexDirection:"column",gap:6}}>
            <label style={{fontSize:13,fontWeight:600,color:G.p}}>{f.l}</label>
            <input value={f.v} onChange={e=>f.s(e.target.value)} type={f.t} placeholder={f.p} style={{background:G.card,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"13px 16px",fontSize:14,color:G.p,outline:"none",direction:f.t==="email"?"ltr":"inherit"}}/>
          </div>
        ))}
        <button onClick={login} disabled={loading} style={{background:`linear-gradient(135deg,${G.s},${G.a})`,color:"white",borderRadius:16,padding:"15px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",opacity:loading?0.7:1}}>
          {loading?"جاري الدخول...":"دخول ←"}
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// DASHBOARD — بسيط: إحصائيات + آخر المبيعات + اختصارات
// ──────────────────────────────────────────────────────────────
function DashboardScreen({go,store,stats,recentSales,onToggleOpen,unreadCount,onBellClick,activePickups,onOpenChat}) {
  return (
    <div style={{background:G.bg,minHeight:844,paddingBottom:90}}>
      {/* Header */}
      <div style={{background:`linear-gradient(135deg,${G.dark},#3E006A)`,padding:"20px 20px 24px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{color:"rgba(255,255,255,0.5)",fontSize:12}}>لوحة التحكم</div>
            <div style={{color:"white",fontSize:18,fontWeight:800}}>{store?.name||"متجري"} 🏪</div>
            <div style={{color:"rgba(255,255,255,0.4)",fontSize:11,marginTop:2}}>{store?.location}</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{fontSize:11,color:store?.is_open?G.ok:"#FCA5A5",fontWeight:700}}>{store?.is_open?"مفتوح":"مغلق"}</div>
            <button onClick={onBellClick} style={{position:"relative",width:34,height:34,borderRadius:11,background:"rgba(255,255,255,0.1)",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Ic n="bell" size={16} color="white"/>
              {unreadCount > 0 && (
                <span style={{position:"absolute",top:-3,right:-3,minWidth:18,height:18,padding:"0 5px",borderRadius:9,background:G.a,color:"white",fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 0 0 2px ${G.p}, 0 2px 6px ${G.a}60`,animation:"bellPulse 2s ease-in-out infinite"}}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <Toggle on={store?.is_open||false} onChange={onToggleOpen}/>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[
            {val:fp(stats?.todayRevenue||0),lbl:"إيرادات اليوم",c:G.a},
            {val:stats?.todayOrders||0,lbl:"مبيعات اليوم",c:"white"},
            {val:fp(stats?.totalRevenue||0),lbl:"الإيرادات الكلية",c:"#93C5FD"},
            {val:stats?.lowStockCount||0,lbl:"مخزون منخفض",c:stats?.lowStockCount>0?"#FCA5A5":"rgba(255,255,255,0.4)"},
          ].map((s,i)=>(
            <div key={i} style={{background:"rgba(255,255,255,0.08)",borderRadius:16,padding:"14px 16px"}}>
              <div style={{fontSize:18,fontWeight:800,color:s.c}}>{s.val}</div>
              <div style={{fontSize:11,color:"rgba(255,255,255,0.45)",marginTop:2}}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{padding:"16px 20px"}}>
        {/* اختصارات سريعة */}
        <div style={{fontWeight:700,fontSize:14,color:G.p,marginBottom:10}}>⚡ اختصارات سريعة</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18}}>
          {[
            {id:"addproduct",icon:"➕",label:"إضافة منتج",bg:`${G.s}15`,border:G.s},
            {id:"promos",icon:"🎁",label:"إضافة عرض",bg:`${G.a}15`,border:G.a},
            {id:"products",icon:"📦",label:"إدارة المخزون",bg:`${G.blue}15`,border:G.blue},
            {id:"sales",icon:"📊",label:"سجل المبيعات",bg:`${G.p}15`,border:G.p},
          ].map(b=>(
            <button key={b.id} onClick={()=>go(b.id)} style={{background:b.bg,border:`1.5px solid ${b.border}40`,borderRadius:14,padding:"14px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:6}}>
              <span style={{fontSize:24}}>{b.icon}</span>
              <span style={{fontSize:12,fontWeight:700,color:G.p}}>{b.label}</span>
            </button>
          ))}
        </div>

        {/* طلبات نشطة مع السائق */}
        {activePickups?.length>0&&(
          <div style={{marginBottom:16}}>
            <div style={{fontWeight:700,fontSize:14,color:G.p,marginBottom:10}}>🛵 طلبات نشطة</div>
            {activePickups.map(d=>{
              const statusLabels={assigned:"تم التعيين 📋",heading_to_store:"في الطريق 🛵",picked_up:"استلم الطلب 📦",on_the_way:"في الطريق للعميل 🚀"};
              const statusColors={assigned:G.muted,heading_to_store:G.a,picked_up:G.s,on_the_way:"#10B981"};
              return (
                <div key={d.id} style={{background:G.card,borderRadius:14,padding:"12px 14px",marginBottom:8,border:`1.5px solid ${G.s}50`,boxShadow:`0 2px 8px ${G.s}15`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                    <span style={{fontWeight:700,fontSize:13,color:G.p}}>{d.orders?.order_number}</span>
                    <span style={{background:`${statusColors[d.status]||G.muted}20`,color:statusColors[d.status]||G.muted,fontSize:11,fontWeight:700,borderRadius:10,padding:"2px 8px"}}>{statusLabels[d.status]||d.status}</span>
                  </div>
                  <div style={{fontSize:12,color:G.muted,marginBottom:6}}>السائق: <span style={{color:G.p,fontWeight:600}}>{d.drivers?.profiles?.name||"—"}</span></div>
                  {(()=>{const cp=d.orders?.profiles?.phone;const cn=d.orders?.profiles?.name;const wa=cp?String(cp).replace(/\D/g,""):null;return cp?(
                    <div style={{marginBottom:8}}>
                      <div style={{fontSize:11,color:G.muted,marginBottom:5}}>العميل: <span style={{color:G.p,fontWeight:600}}>{cn||"—"}</span></div>
                      <div style={{display:"flex",gap:6}}>
                        <a href={`tel:${cp}`} style={{flex:1,height:36,borderRadius:10,background:"linear-gradient(135deg,#10B981,#059669)",display:"flex",alignItems:"center",justifyContent:"center",gap:4,textDecoration:"none"}}>
                          <span style={{fontSize:14}}>📞</span><span style={{color:"white",fontSize:11,fontWeight:700}}>اتصال</span>
                        </a>
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" style={{flex:1,height:36,borderRadius:10,background:"linear-gradient(135deg,#25D366,#128C7E)",display:"flex",alignItems:"center",justifyContent:"center",gap:4,textDecoration:"none"}}>
                          <span style={{fontSize:14}}>💬</span><span style={{color:"white",fontSize:11,fontWeight:700}}>واتساب</span>
                        </a>
                        <button onClick={()=>onOpenChat(d.order_id)} style={{flex:1,height:36,borderRadius:10,background:`linear-gradient(135deg,${G.dark},#3E006A)`,color:"white",fontSize:11,fontWeight:700,border:"none",cursor:"pointer"}}>✉️ شات</button>
                      </div>
                    </div>
                  ):null;})()}
                  <button onClick={()=>onOpenChat(d.order_id)} style={{width:"100%",background:`linear-gradient(135deg,${G.s},${G.a})`,color:"white",borderRadius:12,padding:"10px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer"}}>💬 راسل السائق</button>
                </div>
              );
            })}
          </div>
        )}

        {/* آخر المبيعات */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div style={{fontWeight:700,fontSize:14,color:G.p}}>📜 آخر المبيعات</div>
          {recentSales?.length>0&&<button onClick={()=>go("sales")} style={{fontSize:12,color:G.s,fontWeight:700,background:"none",border:"none",cursor:"pointer"}}>عرض الكل ←</button>}
        </div>
        {!recentSales||recentSales.length===0?(
          <div style={{textAlign:"center",padding:30,color:G.muted,background:G.card,borderRadius:16}}>
            <div style={{fontSize:40}}>📊</div>
            <div style={{marginTop:8,fontSize:13}}>لا توجد مبيعات بعد</div>
            <div style={{marginTop:4,fontSize:11}}>عند إتمام أول طلب توصيل، سيظهر هنا</div>
          </div>
        ):recentSales.slice(0,3).map(o=>{
          const driver = o.deliveries?.[0]?.drivers;
          const driverName = driver?.profiles?.name || "—";
          const deliveredAt = o.deliveries?.[0]?.delivered_at;
          return (
            <div key={o.id} style={{background:G.card,borderRadius:14,padding:"12px 14px",marginBottom:8,boxShadow:"0 2px 8px rgba(10,61,46,0.05)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <span style={{fontWeight:700,fontSize:13,color:G.p}}>{o.order_number}</span>
                <span style={{fontWeight:800,fontSize:14,color:G.s}}>{fp(o.total)}</span>
              </div>
              <div style={{fontSize:11,color:G.muted,marginBottom:4}}>
                🛵 السائق: <span style={{color:G.p,fontWeight:600}}>{driverName}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:6}}>
                <div style={{fontSize:11,color:G.muted}}>{deliveredAt?new Date(deliveredAt).toLocaleString("ar-SY"):new Date(o.created_at).toLocaleString("ar-SY")}</div>
                {o.deliveries?.[0]?.driver_id&&(
                  <button onClick={()=>onOpenChat(o.id)} style={{background:`${G.s}15`,border:`1px solid ${G.s}40`,borderRadius:10,padding:"5px 10px",fontSize:11,fontWeight:700,color:G.s,cursor:"pointer"}}>💬 شات</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// SALES LOG — سجل المبيعات الكامل
// ──────────────────────────────────────────────────────────────
function SalesLogScreen({go,sales,loading}) {
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");

  // فلترة الطلبات: المُسلَّمة فقط
  const delivered = sales.filter(o => o.status === "delivered" || o.deliveries?.[0]?.status === "delivered");

  // فلترة بالتاريخ
  const now = new Date();
  const todayStart = new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();
  const weekStart = todayStart - 7*86400000;
  const monthStart = new Date(now.getFullYear(),now.getMonth(),1).getTime();

  let filtered = delivered;
  if(filter==="today")  filtered = delivered.filter(o => new Date(o.created_at).getTime() >= todayStart);
  if(filter==="week")   filtered = delivered.filter(o => new Date(o.created_at).getTime() >= weekStart);
  if(filter==="month")  filtered = delivered.filter(o => new Date(o.created_at).getTime() >= monthStart);

  if(search.trim()) filtered = filtered.filter(o => o.order_number?.toLowerCase().includes(search.toLowerCase()));

  // إجمالي المبلغ في الفلتر الحالي
  const total = filtered.reduce((s,o)=>s+(o.total||0), 0);

  const tabs=[
    {v:"all",l:"الكل"},
    {v:"today",l:"اليوم"},
    {v:"week",l:"أسبوع"},
    {v:"month",l:"شهر"},
  ];

  return (
    <div style={{background:G.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="سجل المبيعات 📊" go={go}/>

      {/* Summary header */}
      <div style={{background:`linear-gradient(135deg,${G.dark},#3E006A)`,padding:"16px 20px"}}>
        <div style={{color:"rgba(255,255,255,0.5)",fontSize:12,marginBottom:4}}>إجمالي المبيعات ({tabs.find(t=>t.v===filter)?.l})</div>
        <div style={{color:G.a,fontSize:30,fontWeight:900,letterSpacing:-1}}>{fp(total)}</div>
        <div style={{color:"rgba(255,255,255,0.45)",fontSize:12,marginTop:4}}>{filtered.length} طلب مُسلَّم</div>
      </div>

      {/* Search */}
      <div style={{background:G.card,padding:"10px 16px",borderBottom:`1px solid ${G.border}`,display:"flex",alignItems:"center",gap:10}}>
        <Ic n="search" size={18} color={G.muted}/>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث برقم الطلب..." style={{flex:1,background:"transparent",border:"none",outline:"none",fontSize:13,color:G.p}}/>
        {search&&<button onClick={()=>setSearch("")} style={{padding:4,cursor:"pointer"}}><Ic n="x" size={14} color={G.muted}/></button>}
      </div>

      {/* Filter tabs */}
      <div style={{background:G.card,padding:"10px 16px",borderBottom:`1px solid ${G.border}`,display:"flex",gap:8,overflowX:"auto",scrollbarWidth:"none"}}>
        {tabs.map(t=>(
          <button key={t.v} onClick={()=>setFilter(t.v)} style={{background:filter===t.v?G.p:"transparent",color:filter===t.v?"white":G.muted,border:`1.5px solid ${filter===t.v?G.p:G.border}`,borderRadius:20,padding:"6px 14px",fontSize:12,fontWeight:600,flexShrink:0,cursor:"pointer"}}>
            {t.l}
          </button>
        ))}
      </div>

      {loading?<Spinner/>:(
        <div style={{padding:"16px 20px"}}>
          {filtered.length===0&&(
            <div style={{textAlign:"center",color:G.muted,padding:60}}>
              <div style={{fontSize:48}}>📭</div>
              <div style={{marginTop:8,fontSize:14}}>لا توجد مبيعات في هذه الفترة</div>
            </div>
          )}
          {filtered.map(o=>{
            const delivery = o.deliveries?.[0];
            const driver = delivery?.drivers;
            const driverName = driver?.profiles?.name || "غير محدد";
            const driverPhone = driver?.profiles?.phone;
            const deliveredAt = delivery?.delivered_at;
            const customerName = o.profiles?.name;

            return (
              <div key={o.id} style={{background:G.card,borderRadius:18,padding:16,marginBottom:12,boxShadow:"0 2px 8px rgba(10,61,46,0.05)",border:`1px solid ${G.border}`}}>
                {/* Top row: order# + amount */}
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,paddingBottom:10,borderBottom:`1px solid ${G.border}`}}>
                  <div>
                    <div style={{fontWeight:800,fontSize:15,color:G.p}}>{o.order_number}</div>
                    <div style={{fontSize:11,color:G.muted,marginTop:2,display:"flex",alignItems:"center",gap:5}}>
                      <Ic n="calendar" size={11} color={G.muted}/>
                      {deliveredAt?new Date(deliveredAt).toLocaleString("ar-SY"):new Date(o.created_at).toLocaleString("ar-SY")}
                    </div>
                  </div>
                  <div style={{textAlign:"left"}}>
                    <div style={{fontWeight:900,fontSize:16,color:G.s}}>{fp(o.total)}</div>
                    <div style={{background:`${G.s}20`,color:G.s,fontSize:10,fontWeight:700,borderRadius:10,padding:"2px 8px",marginTop:3,display:"inline-block"}}>
                      ✓ مُسلَّم
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div style={{marginBottom:10}}>
                  <div style={{fontSize:11,color:G.muted,marginBottom:4,fontWeight:600}}>📦 الأصناف:</div>
                  {o.order_items?.map((it,i)=>(
                    <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:G.p,padding:"3px 0"}}>
                      <span>{it.product_emoji||"🥤"} {it.product_name} × {it.quantity}</span>
                      <span style={{color:G.muted}}>{fp(it.subtotal)}</span>
                    </div>
                  ))}
                </div>

                {/* Driver info */}
                <div style={{background:G.bg,borderRadius:12,padding:"10px 12px",display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:"50%",background:`${G.s}20`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <Ic n="driver" size={16} color={G.s}/>
                  </div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:10,color:G.muted}}>السائق المُسلِّم</div>
                    <div style={{fontSize:13,fontWeight:700,color:G.p}}>{driverName}</div>
                    {driver?.vehicle_model&&(
                      <div style={{fontSize:10,color:G.muted,marginTop:1}}>🚗 {driver.vehicle_model} • {driver.plate_number||"—"}</div>
                    )}
                  </div>
                  {driverPhone&&(
                    <a href={`tel:${driverPhone}`} style={{fontSize:11,color:G.s,fontWeight:700,textDecoration:"none",direction:"ltr",background:`${G.s}10`,padding:"4px 10px",borderRadius:8}}>
                      {driverPhone}
                    </a>
                  )}
                </div>

                {/* Customer (subtle) */}
                {customerName&&(
                  <div style={{fontSize:10,color:G.muted,marginTop:8,textAlign:"center"}}>
                    العميل: <span style={{color:G.p,fontWeight:600}}>{customerName}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// PRODUCTS
// ──────────────────────────────────────────────────────────────
function ProductsScreen({go,storeId}) {
  const [products,setProducts]=useState([]);
  const [loading,setLoading]=useState(true);
  const load=async()=>{if(!storeId)return;try{setLoading(true);const d=await getStoreProducts(storeId);setProducts(d);}catch(e){console.error(e);}finally{setLoading(false);}};
  useEffect(()=>{load();},[storeId]);
  const toggleActive=async(id,cur)=>{await toggleProductActive(id,!cur);setProducts(prev=>prev.map(p=>p.id===id?{...p,is_active:!cur}:p));};
  const updateStock=async(id,val)=>{const n=parseInt(val);if(isNaN(n)||n<0)return;await updateProductStock(id,n);setProducts(prev=>prev.map(p=>p.id===id?{...p,stock:n}:p));};
  return (
    <div style={{background:G.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="إدارة المنتجات" go={go} extra={<button onClick={()=>go("addproduct")} style={{width:36,height:36,borderRadius:12,background:G.s,display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="plus" size={18} color="white"/></button>}/>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 20px"}}>
          {products.map(p=>(
            <div key={p.id} style={{background:G.card,borderRadius:18,padding:16,marginBottom:12,boxShadow:"0 2px 8px rgba(10,61,46,0.05)",opacity:p.is_active?1:0.6}}>
              <div style={{display:"flex",alignItems:"center",gap:12}}>
                <div style={{width:50,height:50,borderRadius:14,background:G.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>{p.emoji}</div>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:14,color:G.p}}>{p.name}</div>
                  <div style={{fontSize:12,color:G.muted}}>{p.categories?.name} • {fp(p.price)}</div>
                  <div style={{fontSize:11,color:p.stock<5?G.red:G.muted,marginTop:2}}>مخزون: {p.stock} {p.stock<5&&"⚠️"}</div>
                </div>
                <Toggle on={p.is_active} onChange={()=>toggleActive(p.id,p.is_active)}/>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8,marginTop:10,paddingTop:10,borderTop:`1px solid ${G.border}`}}>
                <span style={{fontSize:12,color:G.muted,flex:1}}>المخزون:</span>
                <button onClick={()=>updateStock(p.id,p.stock-1)} style={{width:28,height:28,borderRadius:8,background:G.bg,border:`1px solid ${G.border}`,cursor:"pointer"}}><Ic n="x" size={10} color={G.muted}/></button>
                <input type="number" value={p.stock} onChange={e=>setProducts(prev=>prev.map(pr=>pr.id===p.id?{...pr,stock:parseInt(e.target.value)||0}:pr))} onBlur={e=>updateStock(p.id,e.target.value)} style={{width:56,textAlign:"center",background:G.bg,border:`1px solid ${G.border}`,borderRadius:8,padding:"4px",fontSize:13,color:G.p}}/>
                <button onClick={()=>updateStock(p.id,p.stock+1)} style={{width:28,height:28,borderRadius:8,background:G.s,border:"none",cursor:"pointer"}}><Ic n="plus" size={10} color="white"/></button>
                <span style={{fontSize:11,color:G.muted}}>مباع: {p.sold_count}</span>
              </div>
            </div>
          ))}
          {products.length===0&&<div style={{textAlign:"center",color:G.muted,padding:40}}>لا توجد منتجات</div>}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ADD PRODUCT
// ──────────────────────────────────────────────────────────────
function AddProductScreen({go,storeId}) {
  const [form,setForm]=useState({name:"",description:"",price:"",size:"",emoji:"🥤",stock:"100",category_id:"1",badge:"",badge_color:""});
  const [imageFile,setImageFile]=useState(null);
  const [imagePreview,setImagePreview]=useState(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const set=k=>e=>setForm(prev=>({...prev,[k]:e.target.value}));

  const pickImage = e => {
    const f = e.target.files[0];
    if(!f) return;
    setImageFile(f);
    setImagePreview(URL.createObjectURL(f));
  };

  const save=async()=>{
    if(!form.name||!form.price){setError("الاسم والسعر مطلوبان");return;}
    setLoading(true);setError("");
    try{
      let image_url = null;
      if(imageFile){
        const ext=imageFile.name.split(".").pop();
        const name=`product_${storeId}_${Date.now()}.${ext}`;
        const {error:upErr}=await supabase.storage.from("avatars").upload(name,imageFile,{upsert:true});
        if(upErr) throw upErr;
        const {data}=supabase.storage.from("avatars").getPublicUrl(name);
        image_url=data.publicUrl;
      }
      await upsertProduct({
        store_id:storeId,name:form.name,description:form.description,
        price:parseInt(form.price),size:form.size,emoji:form.emoji,
        stock:parseInt(form.stock)||100,category_id:parseInt(form.category_id),
        badge:form.badge||null,badge_color:form.badge_color||null,
        image_url,
      });
      go("products");
    }catch(e){setError(e.message);}
    finally{setLoading(false);}
  };
  const CATS=[{v:1,l:"غازيات"},{v:2,l:"عصائر"},{v:3,l:"مياه"},{v:4,l:"طاقة"},{v:5,l:"سناكس"},{v:6,l:"مكسرات"},{v:7,l:"ساخنة"},{v:8,l:"صحية"},{v:9,l:"تبغ"}];
  return (
    <div style={{background:G.bg,minHeight:844}}>
      <TopBar title="إضافة منتج جديد" back="products" go={go}/>
      <div style={{padding:"16px 24px 80px",display:"flex",flexDirection:"column",gap:14}}>
        <ErrMsg msg={error}/>

        <div style={{background:G.card,borderRadius:18,padding:16}}>
          <div style={{fontWeight:700,fontSize:13,color:G.p,marginBottom:10}}>صورة المنتج (اختياري)</div>
          <label style={{display:"block",cursor:"pointer"}}>
            <div style={{height:140,borderRadius:14,border:`2px dashed ${imagePreview?G.s:G.border}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflow:"hidden",background:G.bg,position:"relative"}}>
              {imagePreview
                ?<><img src={imagePreview} style={{width:"100%",height:"100%",objectFit:"cover"}} alt="product"/><div style={{position:"absolute",bottom:8,right:8,background:"rgba(0,0,0,0.5)",borderRadius:8,padding:"4px 8px",fontSize:11,color:"white"}}>اضغط لتغيير</div></>
                :<><div style={{fontSize:36,marginBottom:8}}>🖼️</div><div style={{fontSize:12,color:G.muted}}>اضغط لرفع صورة المنتج</div><div style={{fontSize:11,color:G.muted,marginTop:4}}>PNG, JPG حتى 5MB</div></>
              }
            </div>
            <input type="file" accept="image/*" onChange={pickImage} style={{display:"none"}}/>
          </label>
        </div>

        <div style={{background:G.card,borderRadius:18,padding:16}}>
          <div style={{fontWeight:700,fontSize:13,color:G.p,marginBottom:10}}>أيقونة المنتج</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {["🥤","🍹","💧","⚡","🍿","🥜","☕","🍊","🫧","🥭","🌰","🐴","🍋","🌿","🚬","🫗","🧃","🍫"].map(e=>(<button key={e} onClick={()=>setForm(p=>({...p,emoji:e}))} style={{width:40,height:40,borderRadius:10,border:`2px solid ${form.emoji===e?G.s:G.border}`,background:form.emoji===e?`${G.s}15`:G.bg,fontSize:20,cursor:"pointer"}}>{e}</button>))}
          </div>
        </div>
        {[{k:"name",l:"اسم المنتج *",p:"مثال: كوكا كولا"},{k:"size",l:"الحجم",p:"مثال: 500 مل"},{k:"description",l:"الوصف",p:"وصف قصير"},{k:"badge",l:"شارة (اختياري)",p:"جديد، مشهور..."}].map(f=>(<div key={f.k} style={{display:"flex",flexDirection:"column",gap:6}}><label style={{fontSize:13,fontWeight:600,color:G.p}}>{f.l}</label><input value={form[f.k]} onChange={set(f.k)} placeholder={f.p} style={{background:G.card,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"12px 14px",fontSize:13,color:G.p,outline:"none"}}/></div>))}

        {form.badge&&(
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            <label style={{fontSize:13,fontWeight:600,color:G.p}}>لون الشارة</label>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {["#22C55E","#3B82F6","#EF4444","#F59E0B","#8B5CF6","#EC4899","#10B981","#F97316","#1A0F3C","#0A3D2E"].map(color=>(
                <button key={color} onClick={()=>setForm(p=>({...p,badge_color:color}))}
                  style={{width:34,height:34,borderRadius:10,background:color,border:form.badge_color===color?"3px solid #fff":"3px solid transparent",boxShadow:form.badge_color===color?`0 0 0 2px ${color}`:"none",cursor:"pointer",transition:"all 0.15s"}}/>
              ))}
              <label style={{width:34,height:34,borderRadius:10,border:`2px dashed ${G.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:16,background:G.bg,overflow:"hidden",position:"relative"}}>
                🎨
                <input type="color" value={form.badge_color||"#22C55E"} onChange={e=>setForm(p=>({...p,badge_color:e.target.value}))}
                  style={{position:"absolute",opacity:0,width:"100%",height:"100%",cursor:"pointer"}}/>
              </label>
            </div>
            {form.badge_color&&(
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{width:28,height:28,borderRadius:8,background:form.badge_color}}/>
                <span style={{background:form.badge_color,color:"white",fontSize:12,fontWeight:700,borderRadius:8,padding:"3px 10px"}}>{form.badge}</span>
                <span style={{fontSize:11,color:G.muted}}>{form.badge_color}</span>
              </div>
            )}
          </div>
        )}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
          <div style={{display:"flex",flexDirection:"column",gap:6}}><label style={{fontSize:13,fontWeight:600,color:G.p}}>السعر (ل.س) *</label><input value={form.price} onChange={set("price")} type="number" placeholder="1500" style={{background:G.card,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"12px 14px",fontSize:13,color:G.p,outline:"none"}}/></div>
          <div style={{display:"flex",flexDirection:"column",gap:6}}><label style={{fontSize:13,fontWeight:600,color:G.p}}>المخزون</label><input value={form.stock} onChange={set("stock")} type="number" placeholder="100" style={{background:G.card,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"12px 14px",fontSize:13,color:G.p,outline:"none"}}/></div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}><label style={{fontSize:13,fontWeight:600,color:G.p}}>الفئة</label><select value={form.category_id} onChange={set("category_id")} style={{background:G.card,border:`1.5px solid ${G.border}`,borderRadius:14,padding:"12px 14px",fontSize:13,color:G.p,outline:"none",appearance:"none"}}>{CATS.map(c=><option key={c.v} value={c.v}>{c.l}</option>)}</select></div>
        <button onClick={save} disabled={loading} style={{background:`linear-gradient(135deg,${G.s},${G.a})`,color:"white",borderRadius:16,padding:"15px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",opacity:loading?0.7:1}}>{loading?"جاري الحفظ...":"حفظ المنتج ✓"}</button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// PROMOS / OFFERS
// ──────────────────────────────────────────────────────────────
function PromosScreen({go,storeId}) {
  const [offers,setOffers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState({code:"",title:"",discount_type:"percent",discount_value:"",min_order:"0",max_uses:"100"});
  useEffect(()=>{getActiveOffers().then(setOffers).catch(console.error).finally(()=>setLoading(false));},[]);
  const toggle=async(id,cur)=>{await toggleOffer(id,!cur);setOffers(prev=>prev.map(o=>o.id===id?{...o,is_active:!cur}:o));};
  const addOffer=async()=>{
    try{const data=await createOffer({store_id:storeId,code:form.code.toUpperCase(),title:form.title,discount_type:form.discount_type,discount_value:parseInt(form.discount_value),min_order:parseInt(form.min_order)||0,max_uses:parseInt(form.max_uses)||100});setOffers(prev=>[data,...prev]);setShowAdd(false);}
    catch(e){alert(e.message);}
  };
  return (
    <div style={{background:G.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="العروض والأكواد 🎁" go={go} extra={<button onClick={()=>setShowAdd(!showAdd)} style={{width:36,height:36,borderRadius:12,background:G.s,display:"flex",alignItems:"center",justifyContent:"center"}}><Ic n="plus" size={18} color="white"/></button>}/>
      {showAdd&&(
        <div style={{background:G.card,margin:"12px 16px",borderRadius:18,padding:16,border:`1.5px solid ${G.s}`}}>
          <div style={{fontWeight:700,fontSize:14,color:G.p,marginBottom:12}}>إضافة عرض جديد</div>
          {[{k:"code",l:"كود الخصم",p:"MAZAJ15"},{k:"title",l:"الوصف",p:"خصم 15%..."},{k:"discount_value",l:"قيمة الخصم",p:"15"},{k:"min_order",l:"الحد الأدنى",p:"0"},{k:"max_uses",l:"عدد الاستخدامات",p:"100"}].map(f=>(<div key={f.k} style={{marginBottom:10}}><label style={{fontSize:12,fontWeight:600,color:G.p,display:"block",marginBottom:4}}>{f.l}</label><input value={form[f.k]} onChange={e=>setForm(p=>({...p,[f.k]:e.target.value}))} placeholder={f.p} style={{width:"100%",background:G.bg,border:`1px solid ${G.border}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:G.p,outline:"none"}}/></div>))}
          <div style={{marginBottom:12}}><label style={{fontSize:12,fontWeight:600,color:G.p,display:"block",marginBottom:4}}>نوع الخصم</label><select value={form.discount_type} onChange={e=>setForm(p=>({...p,discount_type:e.target.value}))} style={{width:"100%",background:G.bg,border:`1px solid ${G.border}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:G.p,outline:"none"}}><option value="percent">نسبة مئوية (%)</option><option value="fixed">مبلغ ثابت (ل.س)</option><option value="free_delivery">توصيل مجاني</option></select></div>
          <button onClick={addOffer} style={{width:"100%",background:G.s,color:"white",borderRadius:12,padding:"11px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>حفظ العرض ✓</button>
        </div>
      )}
      {loading?<Spinner/>:(
        <div style={{padding:"16px 20px"}}>
          {offers.map(o=>(<div key={o.id} style={{background:G.card,borderRadius:18,padding:16,marginBottom:12,border:`2px dashed ${o.is_active?G.s:G.border}`,opacity:o.is_active?1:0.6}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}><div style={{fontWeight:900,fontSize:18,color:G.p,letterSpacing:2}}>{o.code}</div><Toggle on={o.is_active} onChange={()=>toggle(o.id,o.is_active)}/></div><div style={{fontSize:13,color:G.muted,marginBottom:8}}>{o.title}</div><div style={{display:"flex",gap:8}}><span style={{background:`${G.s}15`,color:G.s,fontSize:11,fontWeight:700,borderRadius:8,padding:"3px 10px"}}>{o.discount_type==="percent"?`${o.discount_value}% خصم`:o.discount_type==="fixed"?fp(o.discount_value):"توصيل مجاني"}</span><span style={{background:`${G.a}15`,color:G.a,fontSize:11,fontWeight:700,borderRadius:8,padding:"3px 10px"}}>{o.used_count}/{o.max_uses} استخدام</span></div></div>))}
          {offers.length===0&&<div style={{textAlign:"center",color:G.muted,padding:40}}>لا توجد عروض</div>}
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// PROFILE
// ──────────────────────────────────────────────────────────────
function StoreProfileScreen({go,store,user,onLogout,onUpdate}) {
  const [name,setName]=useState(store?.name||"");
  const [location,setLocation]=useState(store?.location||"");
  const [phone,setPhone]=useState(store?.phone||"");
  const [hours,setHours]=useState(store?.working_hours||"9:00 ص – 12:00 م");
  const [saving,setSaving]=useState(false);
  const [toast,setToast]=useState("");
  const [showPwForm,setShowPwForm]=useState(false);
  const [newPw,setNewPw]=useState("");
  const [confirmPw,setConfirmPw]=useState("");
  const [pwMsg,setPwMsg]=useState("");
  const [pwLoading,setPwLoading]=useState(false);

  const changePw=async()=>{
    if(!newPw||newPw.length<6){setPwMsg("كلمة المرور يجب أن تكون 6 أحرف على الأقل");return;}
    if(newPw!==confirmPw){setPwMsg("كلمتا المرور غير متطابقتين");return;}
    setPwLoading(true);setPwMsg("");
    const{error}=await supabase.auth.updateUser({password:newPw});
    setPwLoading(false);
    if(error){setPwMsg("فشل تغيير كلمة المرور");}
    else{setPwMsg("✓ تم تغيير كلمة المرور");setNewPw("");setConfirmPw("");setTimeout(()=>{setShowPwForm(false);setPwMsg("");},1500);}
  };

  const save=async()=>{
    setSaving(true);
    try{
      await onUpdate({name,location,phone,working_hours:hours});
      setToast("✅ تم حفظ التغييرات");
      setTimeout(()=>setToast(""),3000);
    }catch(e){setToast("⚠️ "+e.message);}
    finally{setSaving(false);}
  };

  return (
    <div style={{background:G.bg,minHeight:844,paddingBottom:90}}>
      {toast&&<div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",background:G.card,border:`2px solid ${G.s}`,borderRadius:14,padding:"10px 20px",fontSize:13,fontWeight:700,color:G.p,zIndex:9999,whiteSpace:"nowrap",boxShadow:"0 4px 20px rgba(0,0,0,0.1)"}}>{toast}</div>}

      <div style={{background:`linear-gradient(135deg,${G.dark},#3E006A)`,padding:"32px 20px 28px",textAlign:"center"}}>
        <div style={{width:80,height:80,borderRadius:22,background:`linear-gradient(135deg,${G.s},${G.a})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:40,margin:"0 auto 14px",boxShadow:`0 8px 28px ${G.s}50`}}>🏪</div>
        <div style={{color:"white",fontSize:20,fontWeight:800}}>{store?.name||"متجري"}</div>
        <div style={{color:"rgba(255,255,255,0.5)",fontSize:13,marginTop:4}}>{user?.email}</div>
        <div style={{display:"inline-flex",alignItems:"center",gap:6,marginTop:10,background:"rgba(255,255,255,0.1)",borderRadius:20,padding:"4px 14px"}}>
          <div style={{width:8,height:8,borderRadius:"50%",background:store?.is_open?G.ok:G.red}}/>
          <span style={{color:"white",fontSize:12,fontWeight:600}}>{store?.is_open?"المتجر مفتوح":"المتجر مغلق"}</span>
        </div>
      </div>

      <div style={{padding:"16px 20px",display:"flex",flexDirection:"column",gap:14}}>
        <div style={{background:G.card,borderRadius:20,padding:18}}>
          <div style={{fontWeight:700,fontSize:14,color:G.p,marginBottom:14}}>🏪 بيانات المتجر</div>
          {[
            {l:"اسم المتجر",v:name,s:setName,p:"اسم متجرك"},
            {l:"العنوان والموقع",v:location,s:setLocation,p:"المنطقة، الشارع"},
            {l:"رقم الهاتف",v:phone,s:setPhone,p:"011 XXX XXXX"},
            {l:"ساعات العمل",v:hours,s:setHours,p:"9:00 ص – 12:00 م"},
          ].map((f,i)=>(
            <div key={i} style={{marginBottom:12}}>
              <label style={{fontSize:12,fontWeight:600,color:G.p,display:"block",marginBottom:4}}>{f.l}</label>
              <input value={f.v} onChange={e=>f.s(e.target.value)} placeholder={f.p}
                style={{width:"100%",background:G.bg,border:`1px solid ${G.border}`,borderRadius:12,padding:"10px 14px",fontSize:13,color:G.p,outline:"none"}}/>
            </div>
          ))}
          <button onClick={save} disabled={saving}
            style={{width:"100%",background:G.s,color:"white",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",opacity:saving?0.7:1}}>
            {saving?"جاري الحفظ...":"حفظ التغييرات ✓"}
          </button>
        </div>

        <div style={{background:G.card,borderRadius:20,padding:18}}>
          <div style={{fontWeight:700,fontSize:14,color:G.p,marginBottom:14}}>👤 معلومات الحساب</div>
          {[
            {l:"البريد الإلكتروني",v:user?.email||"—"},
            {l:"رقم المتجر",v:store?.id?.slice(0,8)+"..."},
            {l:"المدينة",v:store?.city||"—"},
          ].map((r,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${G.border}`}}>
              <span style={{fontSize:13,color:G.muted}}>{r.l}</span>
              <span style={{fontSize:13,fontWeight:600,color:G.p}}>{r.v}</span>
            </div>
          ))}
          {/* تغيير كلمة المرور */}
          <div style={{paddingTop:14,marginTop:2}}>
            <div onClick={()=>{setShowPwForm(!showPwForm);setPwMsg("");}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer"}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:34,height:34,borderRadius:10,background:`${G.s}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🔑</div>
                <div style={{fontWeight:600,fontSize:13,color:G.p}}>تغيير كلمة المرور</div>
              </div>
              <span style={{fontSize:18,color:G.muted,transform:showPwForm?"rotate(90deg)":"rotate(0deg)",transition:"transform 0.2s",display:"inline-block"}}>›</span>
            </div>
            {showPwForm&&(
              <div style={{marginTop:12,display:"flex",flexDirection:"column",gap:10}}>
                {pwMsg&&<div style={{background:pwMsg.startsWith("✓")?`${G.ok}15`:"#FEE2E2",border:`1px solid ${pwMsg.startsWith("✓")?G.ok:"#FCA5A5"}`,borderRadius:10,padding:"10px 12px",fontSize:12,color:pwMsg.startsWith("✓")?G.ok:"#991B1B"}}>{pwMsg}</div>}
                <input value={newPw} onChange={e=>setNewPw(e.target.value)} type="password" placeholder="كلمة المرور الجديدة" style={{background:G.bg,border:`1.5px solid ${G.border}`,borderRadius:12,padding:"12px 14px",fontSize:13,color:G.p,outline:"none"}}/>
                <input value={confirmPw} onChange={e=>setConfirmPw(e.target.value)} type="password" placeholder="تأكيد كلمة المرور" style={{background:G.bg,border:`1.5px solid ${G.border}`,borderRadius:12,padding:"12px 14px",fontSize:13,color:G.p,outline:"none"}}/>
                <button onClick={changePw} disabled={pwLoading} style={{background:`linear-gradient(135deg,${G.s},${G.a})`,color:"white",borderRadius:12,padding:"11px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer",opacity:pwLoading?0.7:1}}>{pwLoading?"جارٍ الحفظ...":"حفظ كلمة المرور"}</button>
              </div>
            )}
          </div>
        </div>

        <button onClick={onLogout}
          style={{width:"100%",background:"#FEE2E2",color:"#EF4444",borderRadius:18,padding:14,fontSize:15,fontWeight:700,border:"1.5px solid #FECACA",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <Ic n="logout" size={18} color="#EF4444"/>
          تسجيل الخروج
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// MAIN
// ──────────────────────────────────────────────────────────────
export default function StoreApp() {
  const {user,loading:authLoading}=useAuth();
  const [screen,setScreen]=useState("splash");
  const screenRef = useRef("splash");
  const [store,setStore]=useState(null);
  const [activePickups,setActivePickups]=useState([]);
  const [chatOrderId,setChatOrderId]=useState(null);
  const [stats,setStats]=useState(null);
  const [sales,setSales]=useState([]);
  const [salesLoading,setSalesLoading]=useState(true);

  // 🔐 لو المستخدم مسجّل دخوله بالفعل، روح للوحة التحكم مباشرة
  useEffect(()=>{
    if(user && (screen==="splash" || screen==="login")) {
      setScreen("dashboard");
    }
  },[user, authLoading]);

  // مزامنة screenRef
  useEffect(()=>{ screenRef.current = screen; },[screen]);

  // معالج زر الرجوع — مسجّل مرة واحدة فقط
  useEffect(()=>{
    if(!window.Capacitor?.isNativePlatform?.()) return;
    const BACK_MAP = {
      login:'splash', sales:'dashboard', products:'dashboard',
      addproduct:'products', promos:'dashboard', profile:'dashboard',
      notifications:'dashboard', chat_driver:'dashboard',
    };
    let handle=null; let mounted=true;
    CapApp.addListener('backButton',()=>{
      const s=screenRef.current;
      const prev=BACK_MAP[s];
      if(prev){ setScreen(prev); }
      else { CapApp.minimizeApp(); }
    }).then(h=>{ if(mounted) handle=h; else h.remove(); }).catch(()=>{});
    return ()=>{ mounted=false; handle?.remove?.(); };
  },[]);

  // جلب الطلبات التي السائق في طريقه لاستلامها من المتجر
  useEffect(()=>{
    if(!store?.id) return;
    const load=async()=>{
      try{
        // اجلب order_ids لهذا المتجر أولاً ثم فلتر منها
        const {data:ords}=await supabase
          .from('orders').select('id').eq('store_id',store.id);
        const ids=(ords??[]).map(o=>o.id);
        if(!ids.length){setActivePickups([]);return;}
        const {data}=await supabase
          .from('deliveries')
          .select('id,order_id,status,orders(order_number,profiles(name,phone),total),drivers(profiles(name,phone))')
          .in('status',['assigned','heading_to_store','picked_up','on_the_way'])
          .in('order_id',ids);
        setActivePickups(data??[]);
      }catch(e){}
    };
    load();
    const ch=supabase.channel(`store-pickups-${store.id}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'deliveries'},(p)=>load())
      .subscribe();
    return ()=>supabase.removeChannel(ch);
  },[store?.id]);

  // 🔔 تسجيل Push Notifications (FCM) - فقط على Android Native
  useEffect(() => {
    if (!user?.id) return;
    if (typeof window === "undefined") return;
    const Capacitor = window.Capacitor;
    if (!Capacitor?.isNativePlatform?.()) return;

    const setupPush = async () => {
      try {
        const PushModule = PushNotifications || Capacitor.Plugins?.PushNotifications;
        if (!PushModule) {
          console.log("[PUSH] Plugin غير متاح");
          return;
        }
        let perm = await PushModule.checkPermissions();
        if (perm.receive !== "granted") {
          perm = await PushModule.requestPermissions();
        }
        if (perm.receive !== "granted") {
          console.log("[PUSH] permission مرفوض");
          return;
        }

        PushModule.addListener("registration", async (info) => {
          const token = info.value;
          console.log("[PUSH] ✅ Token:", token.slice(0, 20) + "...");
          try {
            await supabase.from("profiles").update({
              fcm_token: token,
              fcm_updated_at: new Date().toISOString(),
            }).eq("id", user.id);
            console.log("[PUSH] ✅ Token محفوظ في DB");
          } catch (e) {
            console.error("[PUSH] فشل حفظ token:", e);
          }
        });

        PushModule.addListener("registrationError", (err) => {
          console.error("[PUSH] خطأ التسجيل:", err);
        });

        PushModule.addListener("pushNotificationReceived", (notification) => {
          console.log("[PUSH] 📬 جاء إشعار:", notification.title);
        });

        PushModule.addListener("pushNotificationActionPerformed", (action) => {
          console.log("[PUSH] 👆 ضُغط:", action.notification);
        });

        // تسجيل بعد إضافة كل المستمعين → يضمن وصول التوكن وحفظه في كل تشغيل
        await PushModule.register();
      } catch (e) {
        console.error("[PUSH] setup failed:", e);
      }
    };
    setupPush();
  }, [user?.id]);

  // 🔔 نظام الإشعارات
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [notifToast, setNotifToast] = useState(null);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const go=s=>setScreen(s);

  // تحميل البيانات الأولية
  useEffect(()=>{
    if(!user)return;
    const load=async()=>{
      try{
        const s=await getStoreByOwnerId(user.id);
        setStore(s);
        if(s?.id){
          const [st, salesData] = await Promise.all([
            getStoreStats(s.id),
            loadSalesLog(s.id),
          ]);
          setStats(st);
          setSales(salesData);
        }
      }catch(e){console.error(e);}
      finally{setSalesLoading(false);}
    };
    load();
  },[user]);

  // تحديث سجل المبيعات بالخلفية كل ما تتغير الـ orders/deliveries (بدون إشعارات)
  useEffect(()=>{
    if(!store?.id) return;

    const channel = supabase.channel(`store-sales-${store.id}`)
      .on("postgres_changes",
        {event:"*", schema:"public", table:"orders", filter:`store_id=eq.${store.id}`},
        async () => {
          try {
            const fresh = await loadSalesLog(store.id);
            setSales(fresh);
            const newStats = await getStoreStats(store.id);
            setStats(newStats);
          } catch(e) { console.error(e); }
        }
      )
      .on("postgres_changes",
        {event:"*", schema:"public", table:"deliveries"},
        async () => {
          try {
            const fresh = await loadSalesLog(store.id);
            setSales(fresh);
          } catch(e) { console.error(e); }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  },[store?.id]);

  const handleToggleOpen=async(val)=>{if(!store)return;const updated=await toggleStoreOpen(store.id,val);setStore(updated);};
  const handleUpdateStore=async(updates)=>{const updated=await updateStore(store.id,updates);setStore(updated);};
  const handleLogout=async()=>{await signOut();go("login");};

  // المبيعات الحديثة (للداشبورد) — المُسلَّمة فقط
  const recentSales = sales.filter(o => o.status === "delivered" || o.deliveries?.[0]?.status === "delivered");

  // 🔔 تحميل + Realtime — لازم قبل أي return شرطي (React rules of hooks)
  useEffect(() => {
    if (!user?.id) return;
    let toastTimer = null;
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
      console.log("[NOTIF-RT] store new:", newNotif?.title);
      setNotifications(prev => [newNotif, ...prev].slice(0, 100));
      setUnreadCount(prev => prev + 1);
      if (toastTimer) clearTimeout(toastTimer);
      setNotifToast(newNotif);
      toastTimer = setTimeout(() => setNotifToast(null), 5000);
    });
    return () => { unsub(); if (toastTimer) clearTimeout(toastTimer); };
  }, [user?.id]);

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
    if (notif.link_type === "order") {
      go("sales");
    } else if (notif.type === "store_new_order") {
      go("sales");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) { console.error(e); alert("⚠️ فشل: " + e.message); }
  };

  const handleCleanupNotifs = async () => {
    try {
      await deleteReadNotifications();
      setNotifications(prev => prev.filter(n => !n.is_read));
    } catch (e) { console.error(e); }
  };

  const showNav=["dashboard","sales","products","promos","profile"].includes(screen);

  if(authLoading) return <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"100vh"}}><Spinner/></div>;

  const SCREENS={
    splash:<SplashScreen go={go}/>,
    login:<LoginScreen go={go} onLogin={()=>go("dashboard")}/>,
    dashboard:<DashboardScreen go={go} store={store} stats={stats} recentSales={sales} onToggleOpen={handleToggleOpen} unreadCount={unreadCount} onBellClick={()=>setShowNotifDrawer(true)} activePickups={activePickups} onOpenChat={(oid)=>{setChatOrderId(oid);go("chat_driver");}}/>,
    sales:<SalesLogScreen go={go} sales={sales} loading={salesLoading}/>,
    products:<ProductsScreen go={go} storeId={store?.id}/>,
    addproduct:<AddProductScreen go={go} storeId={store?.id}/>,
    promos:<PromosScreen go={go} storeId={store?.id}/>,
    profile:<StoreProfileScreen go={go} store={store} user={user} onLogout={handleLogout} onUpdate={handleUpdateStore}/>,
    chat_driver:<DriverChatScreen go={go} orderId={chatOrderId} storeUserId={user?.id}/>,
  };

  const isNative = typeof window !== "undefined" && (window.Capacitor?.isNativePlatform?.() || !!window.Capacitor);

  return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;900&display=swap');*{box-sizing:border-box;margin:0;padding:0}button{cursor:pointer;border:none;background:none;font-family:'Cairo',sans-serif}input,textarea,select{font-family:'Cairo',sans-serif}::-webkit-scrollbar{display:none}html,body,#root{margin:0;padding:0;width:100%;height:100%;overflow:hidden}`}</style>
      {isNative ? (
        <div style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",background:G.bg,width:"100vw",height:"100vh",display:"flex",flexDirection:"column",position:"relative",overflow:"hidden"}}>
          <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>{SCREENS[screen]||SCREENS.dashboard}</div>
          {showNav&&<BottomNav screen={screen} go={go}/>}

          {/* 🔔 Notification Drawer */}
          <NotificationDrawer
            open={showNotifDrawer}
            onClose={() => setShowNotifDrawer(false)}
            notifications={notifications}
            onMarkAllRead={handleMarkAllRead}
            onCleanup={handleCleanupNotifs}
            onNotifClick={handleNotifClick}
            loading={loadingNotifs}
          />

          {/* 🔔 Notification Toast */}
          <NotificationToast
            notification={notifToast}
            onClick={() => { if (notifToast) handleNotifClick(notifToast); }}
            onClose={() => setNotifToast(null)}
          />
        </div>
      ) : (
        <div style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",background:"#BBEAD8",minHeight:"100vh",display:"flex",justifyContent:"center",alignItems:"flex-start",padding:"20px 0"}}>
          <div style={{width:390,background:G.bg,borderRadius:46,overflow:"hidden",boxShadow:"0 40px 100px rgba(10,61,46,0.35),0 0 0 8px rgba(255,255,255,0.5)",minHeight:844,display:"flex",flexDirection:"column",position:"relative"}}>
            <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>{SCREENS[screen]||SCREENS.dashboard}</div>
            {showNav&&<BottomNav screen={screen} go={go}/>}

            {/* 🔔 Notification Drawer */}
            <NotificationDrawer
              open={showNotifDrawer}
              onClose={() => setShowNotifDrawer(false)}
              notifications={notifications}
              onMarkAllRead={handleMarkAllRead}
              onCleanup={handleCleanupNotifs}
              onNotifClick={handleNotifClick}
              loading={loadingNotifs}
            />

            {/* 🔔 Notification Toast */}
            <NotificationToast
              notification={notifToast}
              onClick={() => { if (notifToast) handleNotifClick(notifToast); }}
              onClose={() => setNotifToast(null)}
            />
          </div>
        </div>
      )}
    </>
  );
}