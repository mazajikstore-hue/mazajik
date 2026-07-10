import { useState, useEffect, useRef } from "react";
import { App as CapApp } from "@capacitor/app";
import { PushNotifications } from "@capacitor/push-notifications";
import {
  supabase,
  signInDriver, signOut,
  getDriverRecord, setDriverAvailable, updateDriverLocation,
  getDriverActiveDelivery, getPendingDeliveries, acceptDelivery,
  updateDeliveryStatus, getDriverEarnings, getDriverHistory,
  getMessages, sendMessage,
  subscribeToNewDeliveries, subscribeToMessages,
  getDriverAssignedOrders, driverAcceptOrder, driverRejectOrder,
  // 🆕 منطق السائق المشغول
  submitDriverWaitEstimate, driverRejectBusyRequest,
  subscribeToBusyDriverRequests, getDriverPendingEstimateRequest,
  subscribeToDriverDeliveryUpdates,
  getMyDriverWallet, getMyWalletHistory, checkDriverCanAcceptOrder,
  // 🔔 نظام الإشعارات
  getMyNotifications, getUnreadNotificationCount,
  markNotificationAsRead, markAllNotificationsAsRead,
  deleteReadNotifications, subscribeToMyNotifications,
  notifyMessageRecipient,
  useAuth,
} from "./mazajik_supabase";

const D = {
  p:"#1B1A2E", s:"#FA097F", a:"#C20899",
  bg:"#F4F3F7", card:"#FFFFFF", muted:"#9A98A6",
  border:"#EFEEF2", success:"#10B981", red:"#EF4444", blue:"#01A7F4", dark:"#0F0E18",
};
const fp = p => p?.toLocaleString("ar-SY") + " ل.س";

const ICONS = {
  home:"M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75",
  map:"M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z",
  money:"M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z",
  history:"M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z",
  user:"M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z",
  back:"M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18",
  check:"M4.5 12.75l6 6 9-13.5",
  x:"M6 18L18 6M6 6l12 12",
  phone:"M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 6.75z",
  location:"M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z",
  star:"M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  send:"M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5",
  chat:"M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z",
  nav:"M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z",
  logout:"M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9",
  pencil:"M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125",
  bell:"M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
  shield:"M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
  refresh:"M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99",
  clock:"M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z",
  wallet:"M21 12a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3",
  arrow:"M8.25 4.5l7.5 7.5-7.5 7.5",
  plus:"M12 4.5v15m7.5-7.5h-15",
  minus:"M5 12h14",
};
const Ic = ({n,size=20,color="currentColor"}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n]}/></svg>
);

const Spinner = () => (<div style={{display:"flex",justifyContent:"center",padding:40}}><div style={{width:32,height:32,borderRadius:"50%",border:`3px solid ${D.border}`,borderTop:`3px solid ${D.s}`,animation:"spin 0.8s linear infinite"}}/><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>);
const ErrMsg = ({msg}) => msg?(<div style={{background:"#FEE2E2",border:"1px solid #FCA5A5",borderRadius:12,padding:"12px 16px",color:"#991B1B",fontSize:13,margin:"8px 0"}}>⚠️ {msg}</div>):null;
const TopBar = ({title,back,go,extra}) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"16px 20px",background:D.card,borderBottom:`1px solid ${D.border}`}}>
    {back?<button onClick={()=>go(back)} style={{padding:8,borderRadius:12,background:D.bg}}><Ic n="back" size={18} color={D.p}/></button>:<div style={{width:36}}/>}
    <span style={{fontWeight:700,fontSize:17,color:D.p}}>{title}</span>
    {extra||<div style={{width:36}}/>}
  </div>
);
const Toggle = ({on,onChange}) => (
  <button onClick={()=>onChange(!on)} style={{width:48,height:26,borderRadius:13,background:on?D.success:"#D1D5DB",border:"none",cursor:"pointer",position:"relative",transition:"background 0.25s",padding:0,flexShrink:0}}>
    <div style={{position:"absolute",top:3,right:on?3:undefined,left:on?undefined:3,width:20,height:20,borderRadius:"50%",background:"white",boxShadow:"0 1px 4px rgba(0,0,0,0.2)",transition:"all 0.25s"}}/>
  </button>
);
const BottomNav = ({screen,go}) => (
  <div style={{display:"flex",background:D.card,borderTop:`1px solid ${D.border}`,padding:"8px 0 20px",flexShrink:0}}>
    {[{id:"dashboard",l:"الرئيسية",i:"home"},{id:"delivery",l:"توصيل",i:"map"},{id:"earnings",l:"أرباحي",i:"money"},{id:"history",l:"السجل",i:"history"},{id:"profile",l:"حسابي",i:"user"}].map(t=>{
      const act=screen===t.id;
      return (<button key={t.id} onClick={()=>go(t.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"4px 0"}}><Ic n={t.i} size={22} color={act?D.s:D.muted}/><span style={{fontSize:10,fontWeight:act?700:400,color:act?D.s:D.muted}}>{t.l}</span></button>);
    })}
  </div>
);

// ══════════════════════════════════════════════════════════════
// 🆕 BUSY DRIVER REQUEST MODAL — مودال السائق المشغول
// ══════════════════════════════════════════════════════════════
function BusyDriverRequestModal({request, onSubmit, onReject, busyTimer, submitting}) {
  const [minutes, setMinutes] = useState(null);
  const [customMin, setCustomMin] = useState("");
  const [error, setError] = useState("");

  const QUICK_OPTIONS = [5, 10, 15, 20, 30];

  const handleSubmit = () => {
    setError("");
    const finalMin = customMin ? parseInt(customMin) : minutes;
    if (!finalMin || finalMin < 1) {
      setError("يرجى اختيار وقت أو إدخال رقم");
      return;
    }
    if (finalMin > 120) {
      setError("الحد الأقصى 120 دقيقة");
      return;
    }
    onSubmit(finalMin);
  };

  if (!request) return null;
  const order = request.orders;
  const customer = order?.profiles;
  const store = order?.stores;
  const isUrgent = busyTimer < 15;

  return (
    <div style={{
      position:"absolute",inset:0,zIndex:10000,
      background:"rgba(15,25,35,0.85)",
      backdropFilter:"blur(8px)",
      display:"flex",alignItems:"flex-end",justifyContent:"center",
      animation:"fadeIn 0.3s ease",
    }}>
      <div style={{
        background:D.card,
        borderRadius:"32px 32px 0 0",
        width:"100%",
        maxHeight:"96%",
        overflowY:"auto",
        boxShadow:"0 -20px 80px rgba(0,0,0,0.4)",
        animation:"slideUp 0.4s cubic-bezier(0.34,1.4,0.64,1)",
      }}>
        {/* Drag handle */}
        <div style={{display:"flex",justifyContent:"center",padding:"10px 0 4px"}}>
          <div style={{width:40,height:4,borderRadius:2,background:D.border}}/>
        </div>

        {/* Timer pill */}
        <div style={{padding:"6px 20px",display:"flex",justifyContent:"center"}}>
          <div style={{
            display:"inline-flex",alignItems:"center",gap:8,
            background: isUrgent ? `${D.red}15` : `${D.s}15`,
            border:`1.5px solid ${isUrgent ? D.red : D.s}40`,
            borderRadius:30,padding:"6px 16px",
            animation: isUrgent ? "pulseUrgent 1s ease-in-out infinite" : "none",
          }}>
            <Ic n="clock" size={14} color={isUrgent ? D.red : D.s}/>
            <span style={{fontSize:12,fontWeight:800,color: isUrgent ? D.red : D.s}}>
              بقي {busyTimer} ثانية للرد
            </span>
          </div>
        </div>

        {/* Header */}
        <div style={{padding:"10px 24px 0",textAlign:"center"}}>
          <div style={{
            display:"inline-flex",alignItems:"center",gap:6,
            background:`${D.s}15`,border:`1px solid ${D.s}30`,
            borderRadius:30,padding:"4px 12px",marginBottom:10,
          }}>
            <span style={{fontSize:13}}>🆕</span>
            <span style={{fontSize:11,fontWeight:700,color:D.s}}>طلب جديد بانتظارك</span>
          </div>
          <div style={{fontWeight:900,fontSize:20,color:D.p,marginBottom:4}}>
            بعد إنهاء طلبك الحالي
          </div>
          <div style={{fontSize:12,color:D.muted}}>
            كم دقيقة تحتاج لاستلام هذا الطلب؟
          </div>
        </div>

        {/* Order info card */}
        <div style={{padding:"16px 20px 0"}}>
          <div style={{
            background:`linear-gradient(135deg,${D.dark},#3E006A)`,
            borderRadius:18,
            padding:"14px 16px",
            color:"white",
          }}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontWeight:700,fontSize:13,color:"rgba(255,255,255,0.85)"}}>
                {order?.order_number || "—"}
              </div>
              <div style={{fontWeight:800,fontSize:15,color:D.s}}>
                {fp(order?.total)}
              </div>
            </div>
            <div style={{fontSize:12,lineHeight:2,color:"rgba(255,255,255,0.7)"}}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span>🏪</span>
                <span>الاستلام:</span>
                <span style={{color:"white",fontWeight:600}}>{store?.name || "—"}</span>
              </div>
              <div style={{display:"flex",alignItems:"flex-start",gap:6}}>
                <span>🏠</span>
                <span>التوصيل:</span>
                <span style={{color:"white",fontWeight:600,flex:1}}>
                  {(order?.delivery_address || "—").split("،").slice(0,2).join("،")}
                </span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span>👤</span>
                <span>العميل:</span>
                <span style={{color:"white",fontWeight:600}}>{customer?.name || "—"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick options */}
        <div style={{padding:"18px 20px 0"}}>
          <div style={{fontSize:13,fontWeight:700,color:D.p,marginBottom:10}}>
            ⏱ الوقت المتوقع للاستلام:
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginBottom:14}}>
            {QUICK_OPTIONS.map(m => {
              const isActive = minutes === m && !customMin;
              return (
                <button key={m} onClick={() => {setMinutes(m); setCustomMin(""); setError("");}}
                  style={{
                    background: isActive ? D.s : D.bg,
                    color: isActive ? D.p : D.muted,
                    border: `2px solid ${isActive ? D.s : D.border}`,
                    borderRadius:14,
                    padding:"14px 0",
                    fontSize:15,
                    fontWeight:800,
                    cursor:"pointer",
                    transition:"all 0.2s",
                    boxShadow: isActive ? `0 4px 12px ${D.s}40` : "none",
                  }}>
                  {m}
                  <div style={{fontSize:9,fontWeight:600,opacity:0.7,marginTop:2}}>دقيقة</div>
                </button>
              );
            })}
          </div>

          <div style={{fontSize:11,color:D.muted,textAlign:"center",marginBottom:8}}>
            ━━━ أو أدخل وقتاً مخصصاً ━━━
          </div>
          <div style={{position:"relative"}}>
            <input
              type="number"
              value={customMin}
              onChange={e => {setCustomMin(e.target.value); setMinutes(null); setError("");}}
              placeholder="مثلاً: 25"
              min="1"
              max="120"
              style={{
                width:"100%",
                background: customMin ? `${D.s}10` : D.bg,
                border: `2px solid ${customMin ? D.s : D.border}`,
                borderRadius:14,
                padding:"14px 16px",
                fontSize:15,
                color:D.p,
                outline:"none",
                textAlign:"center",
                fontWeight:700,
                fontFamily:"inherit",
              }}/>
            {customMin && (
              <div style={{
                position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",
                fontSize:11,color:D.muted,fontWeight:600,
              }}>
                دقيقة
              </div>
            )}
          </div>
          {error && (
            <div style={{fontSize:12,color:D.red,marginTop:10,textAlign:"center",fontWeight:600}}>
              ⚠️ {error}
            </div>
          )}
        </div>

        {/* Info box */}
        <div style={{padding:"14px 20px 0"}}>
          <div style={{
            background:`${D.blue}10`,
            border:`1px solid ${D.blue}25`,
            borderRadius:12,
            padding:"10px 12px",
            fontSize:11,
            color:D.blue,
            lineHeight:1.7,
          }}>
            💡 <span style={{fontWeight:700}}>ملاحظة:</span> سيتم عرض الوقت اللي تحدده على العميل، ولو وافق على الانتظار يظل الطلب عندك.
          </div>
        </div>

        {/* Actions */}
        <div style={{padding:"16px 20px 28px",display:"flex",flexDirection:"column",gap:10}}>
          <button onClick={handleSubmit} disabled={submitting}
            style={{
              width:"100%",
              background: submitting ? "#94A3B8" : D.s,
              color: D.p,
              borderRadius:18,
              padding:"16px",
              fontSize:16,
              fontWeight:800,
              border:"none",
              cursor: submitting ? "not-allowed" : "pointer",
              boxShadow: submitting ? "none" : `0 8px 24px ${D.s}50`,
              display:"flex",
              alignItems:"center",
              justifyContent:"center",
              gap:8,
              transition:"all 0.2s",
            }}>
            {submitting ? (
              <><div style={{width:18,height:18,borderRadius:"50%",border:"2.5px solid rgba(15,25,35,0.3)",borderTopColor:D.p,animation:"spin 0.7s linear infinite"}}/>جارٍ الإرسال...</>
            ) : (
              <>📤 إرسال التقدير للعميل</>
            )}
          </button>
          <button onClick={onReject} disabled={submitting}
            style={{
              width:"100%",
              background:"transparent",
              color: D.red,
              borderRadius:14,
              padding:"10px",
              fontSize:13,
              fontWeight:700,
              border:`1.5px solid ${D.red}30`,
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.4 : 1,
            }}>
            ❌ رفض الطلب
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes slideUp { from{transform:translateY(100%);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes pulseUrgent { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }
        @keyframes spin{to{transform:rotate(360deg)}}
      `}</style>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════
//  🔔 NotificationDrawer — درج إشعارات السائق
// ══════════════════════════════════════════════════════════════
function NotificationDrawer({ open, onClose, notifications, onMarkAllRead, onCleanup, onNotifClick, loading }) {
  if (!open) return null;
  const COLOR_MAP = { fuchsia:"#EC4899",indigo:"#9715AB",blue:D.blue,gold:D.s,success:D.success,red:D.red,muted:D.muted };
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
    <div onClick={onClose} style={{position:"absolute",inset:0,background:"rgba(15,25,35,0.65)",backdropFilter:"blur(6px)",zIndex:9990,animation:"fadeIn 0.25s ease"}}/>
    <div style={{position:"absolute",top:0,left:0,right:0,background:D.card,borderRadius:"0 0 24px 24px",zIndex:9991,maxHeight:"85%",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px rgba(0,0,0,0.25)",animation:"slideDownDrawer 0.35s cubic-bezier(0.34,1.4,0.64,1)",overflow:"hidden"}}>
      <div style={{padding:"16px 20px 14px",background:`linear-gradient(135deg, ${D.s}15, ${D.p}10)`,borderBottom:`1px solid ${D.border}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:11,background:`linear-gradient(135deg,${D.s},#D97706)`,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 4px 12px ${D.s}40`}}><span style={{fontSize:18}}>🔔</span></div>
            <div>
              <div style={{fontWeight:800,fontSize:15,color:D.p}}>الإشعارات</div>
              {unreadCount > 0 && (<div style={{fontSize:11,color:D.s,fontWeight:700}}>{unreadCount} جديدة</div>)}
            </div>
          </div>
          <button onClick={onClose} style={{width:34,height:34,borderRadius:11,background:D.bg,border:"none",cursor:"pointer",fontSize:16,color:D.muted}}>✕</button>
        </div>
        {notifications.length > 0 && (
          <div style={{display:"flex",gap:8,marginTop:6}}>
            {unreadCount > 0 && (<button onClick={onMarkAllRead} style={{flex:1,background:D.card,border:`1.5px solid ${D.s}40`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:D.s,cursor:"pointer"}}>✓ تعليم الكل كمقروء</button>)}
            {hasRead && (<button onClick={onCleanup} style={{flex:1,background:D.card,border:`1.5px solid ${D.muted}30`,borderRadius:10,padding:"7px 10px",fontSize:11,fontWeight:700,color:D.muted,cursor:"pointer"}}>🗑️ حذف القديم</button>)}
          </div>
        )}
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"8px 14px 14px"}}>
        {loading ? (
          <div style={{textAlign:"center",padding:30,color:D.muted}}>جارٍ التحميل...</div>
        ) : notifications.length === 0 ? (
          <div style={{textAlign:"center",padding:"40px 20px",color:D.muted}}>
            <div style={{fontSize:48,marginBottom:10,opacity:0.4}}>🔕</div>
            <div style={{fontSize:14,fontWeight:700,color:D.p,marginBottom:4}}>لا توجد إشعارات</div>
            <div style={{fontSize:12}}>ستظهر هنا إشعارات الطلبات والرصيد</div>
          </div>
        ) : notifications.map(n => {
          const accent = COLOR_MAP[n.color] || D.s;
          return (
            <div key={n.id} onClick={() => onNotifClick(n)} style={{background:n.is_read?D.card:`${accent}08`,borderRadius:14,padding:"12px 14px",marginTop:8,cursor:"pointer",border:n.is_read?`1px solid ${D.border}`:`1.5px solid ${accent}30`,transition:"all 0.2s",position:"relative"}}>
              {!n.is_read && (<div style={{position:"absolute",top:12,right:12,width:8,height:8,borderRadius:"50%",background:accent,boxShadow:`0 0 8px ${accent}`}}/>)}
              <div style={{display:"flex",alignItems:"flex-start",gap:11}}>
                <div style={{width:42,height:42,borderRadius:12,background:`${accent}15`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>{n.icon || "🔔"}</div>
                <div style={{flex:1,minWidth:0,paddingLeft:16}}>
                  <div style={{fontWeight:n.is_read?600:800,fontSize:13.5,color:D.p,marginBottom:3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{n.title}</div>
                  {n.body && (<div style={{fontSize:11.5,color:D.muted,lineHeight:1.6,marginBottom:4,display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{n.body}</div>)}
                  <div style={{fontSize:10,color:D.muted,fontWeight:600,opacity:0.7}}>{relTime(n.created_at)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
    <style>{`@keyframes slideDownDrawer{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}@keyframes fadeIn{from{opacity:0}to{opacity:1}}`}</style>
  </>);
}

// ══════════════════════════════════════════════════════════════
//  🔔 NotificationToast — تنبيه فوري
// ══════════════════════════════════════════════════════════════
function NotificationToast({ notification, onClick, onClose }) {
  if (!notification) return null;
  const COLOR_MAP = { fuchsia:"#EC4899",indigo:"#9715AB",blue:D.blue,gold:D.s,success:D.success,red:D.red,muted:D.muted };
  const accent = COLOR_MAP[notification.color] || D.s;
  return (
    <div style={{position:"absolute",top:16,left:12,right:12,background:D.card,borderRadius:18,padding:"14px 14px",zIndex:9995,boxShadow:`0 16px 48px rgba(0,0,0,0.3), 0 0 0 1.5px ${accent}50`,cursor:"pointer",animation:"slideDownToast 0.4s cubic-bezier(0.34,1.4,0.64,1)",display:"flex",alignItems:"center",gap:12}} onClick={onClick}>
      <div style={{width:44,height:44,borderRadius:13,background:`linear-gradient(135deg, ${accent}, ${accent}cc)`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:22,boxShadow:`0 4px 14px ${accent}40`}}>{notification.icon || "🔔"}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontWeight:800,fontSize:13,color:D.p,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.title}</div>
        {notification.body && (<div style={{fontSize:11,color:D.muted,lineHeight:1.5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notification.body}</div>)}
      </div>
      <button onClick={(e) => { e.stopPropagation(); onClose(); }} style={{width:26,height:26,borderRadius:9,background:D.bg,border:"none",cursor:"pointer",fontSize:13,color:D.muted,flexShrink:0}}>✕</button>
      <style>{`@keyframes slideDownToast{from{transform:translateY(-100px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </div>
  );
}

// ── GPS BLOCK SCREEN ────────────────────────────────────────────
function GPSBlockScreen({onRetry, status, errorMsg, isChecking}) {
  const messages = {
    checking: { title: "جاري التحقق من الموقع...", desc: "نتأكد من تفعيل خدمة GPS", icon: "🛰️" },
    denied:   { title: "الموقع مطلوب", desc: "رفضت السماح بالوصول للموقع. لا يمكنك استخدام تطبيق السائق بدون تفعيل GPS — هذا أساسي لاستلام الطلبات وتحديد أقرب متجر.", icon: "📍" },
    unavailable: { title: "GPS غير متوفر", desc: "متصفحك لا يدعم تحديد الموقع. يرجى استخدام متصفح حديث (Chrome / Firefox / Safari).", icon: "❌" },
    timeout:  { title: "تعذّر الحصول على الموقع", desc: "استغرق تحديد موقعك وقتاً طويلاً. تأكد من تفعيل GPS في إعدادات الجهاز.", icon: "⏱️" },
  };
  const m = messages[status] || messages.denied;
  return (
    <div style={{minHeight:844, background:`linear-gradient(160deg,${D.dark},#3E006A)`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"32px 24px", gap:18}}>
      <div style={{fontSize:80, animation: isChecking ? "spin 2s linear infinite" : "pulse 2s ease-in-out infinite"}}>{m.icon}</div>
      <div style={{color:"white", fontSize:22, fontWeight:900, textAlign:"center"}}>{m.title}</div>
      <div style={{color:"rgba(255,255,255,0.7)", fontSize:13, textAlign:"center", lineHeight:1.8, maxWidth:340}}>
        {m.desc}
      </div>
      {errorMsg && !isChecking && (
        <div style={{background:"rgba(239,68,68,0.15)", border:`1px solid ${D.red}50`, borderRadius:12, padding:"10px 14px", color:"#FCA5A5", fontSize:11, maxWidth:340, textAlign:"center"}}>
          ⚠️ {errorMsg}
        </div>
      )}
      {!isChecking && status !== "unavailable" && (
        <div style={{background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:16, padding:"14px 18px", maxWidth:340}}>
          <div style={{color:D.s, fontSize:12, fontWeight:700, marginBottom:8}}>📋 خطوات تفعيل الموقع:</div>
          <div style={{color:"rgba(255,255,255,0.75)", fontSize:11, lineHeight:1.9}}>
            <div>١. اضغط أيقونة 🔒 بجانب رابط الموقع</div>
            <div>٢. اختر <span style={{color:D.s,fontWeight:700}}>"السماح"</span> لخدمة الموقع</div>
            <div>٣. اضغط الزر أدناه للمحاولة مرة أخرى</div>
          </div>
        </div>
      )}
      {!isChecking && (
        <button onClick={onRetry} style={{background:D.s, color:D.p, borderRadius:16, padding:"14px 36px", fontSize:15, fontWeight:800, border:"none", cursor:"pointer", marginTop:6, boxShadow:`0 6px 24px ${D.s}50`, display:"flex", alignItems:"center", gap:8}}>
          <Ic n="refresh" size={18} color={D.p}/>
          محاولة مرة أخرى
        </button>
      )}
      <style>{`@keyframes pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.1);opacity:0.85}}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

// SPLASH
function SplashScreen({go}) {
  useEffect(()=>{const t=setTimeout(()=>go("login"),2000);return()=>clearTimeout(t);},[]);
  return (<div style={{minHeight:844,background:`linear-gradient(160deg,${D.dark},#3E006A)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}><div style={{fontSize:90,animation:"float 2s ease-in-out infinite"}}>🛵</div><div style={{color:D.s,fontSize:46,fontWeight:900,letterSpacing:-1}}>مزاجيك</div><div style={{color:"rgba(255,255,255,0.6)",fontSize:15}}>تطبيق السائق</div><style>{`@keyframes float{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-14px) rotate(3deg)}}`}</style></div>);
}

// LOGIN
function LoginScreen({go,onLogin}) {
  const [phone,setPhone]=useState("");
  const [pass,setPass]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const login=async()=>{
    if(!phone||!pass){setError("أدخل رقم الهاتف وكلمة المرور");return;}
    setLoading(true);setError("");
    try{const {user}=await signInDriver({phone,password:pass});onLogin(user);go("dashboard");}
    catch{setError("بيانات الدخول غير صحيحة");}
    finally{setLoading(false);}
  };
  return (
    <div style={{minHeight:844,background:D.dark,display:"flex",flexDirection:"column"}}>
      <div style={{background:`linear-gradient(160deg,#3E006A,${D.dark})`,padding:"64px 28px 48px",display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
        <div style={{width:80,height:80,borderRadius:24,background:`linear-gradient(135deg,${D.s},${D.a})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:38,boxShadow:`0 12px 32px ${D.s}50`}}>🛵</div>
        <div style={{color:"white",fontSize:26,fontWeight:900,letterSpacing:-0.5,marginTop:4}}>مرحباً بك</div>
        <div style={{color:"rgba(255,255,255,0.45)",fontSize:13}}>سجّل دخولك لبدء التوصيل</div>
      </div>
      <div style={{flex:1,background:D.bg,borderRadius:"28px 28px 0 0",marginTop:-20,padding:"30px 22px",display:"flex",flexDirection:"column",gap:14}}>
        <ErrMsg msg={error}/>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          <label style={{fontSize:12,fontWeight:700,color:D.muted,letterSpacing:0.5,paddingRight:4}}>البريد الإلكتروني</label>
          <input value={phone} onChange={e=>setPhone(e.target.value)} type="email" placeholder="أدخل بريدك الإلكتروني" style={{background:D.card,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"14px 16px",fontSize:14,color:D.p,outline:"none",direction:"ltr"}}/>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          <label style={{fontSize:12,fontWeight:700,color:D.muted,letterSpacing:0.5,paddingRight:4}}>كلمة المرور</label>
          <input value={pass} onChange={e=>setPass(e.target.value)} type="password" placeholder="••••••••" style={{background:D.card,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"14px 16px",fontSize:14,color:D.p,outline:"none"}}/>
        </div>
        <button onClick={login} disabled={loading} style={{background:`linear-gradient(135deg,${D.s},${D.a})`,color:"white",borderRadius:16,padding:"15px",fontSize:16,fontWeight:800,border:"none",cursor:"pointer",marginTop:4,boxShadow:loading?"none":`0 8px 24px ${D.s}45`,opacity:loading?0.7:1}}>{loading?"جارٍ الدخول...":"دخول ←"}</button>
        <div style={{background:`${D.blue}12`,border:`1px solid ${D.blue}30`,borderRadius:14,padding:"12px 14px",display:"flex",gap:8,alignItems:"flex-start"}}>
          <span style={{fontSize:16,flexShrink:0}}>📍</span>
          <div style={{fontSize:12,color:D.p,lineHeight:1.75}}><span style={{fontWeight:700,color:D.blue}}>تنبيه: </span>يتطلب التطبيق تفعيل خدمة الموقع GPS. حسابك يُمنح من الإدارة فقط.</div>
        </div>
      </div>
    </div>
  );
}

// DASHBOARD
function DashboardScreen({go,driver,available,setAvailable,todayStats,activeDelivery,pendingOrders,onAccept,onReject,timer,newOrderId,wallet,nearbyStores,unreadCount,onBellClick,onUpdateStatus}) {
  const [showDashStoreRoute,setShowDashStoreRoute]=useState(false);
  const [showDashCustomerRoute,setShowDashCustomerRoute]=useState(false);
  return (
    <div style={{background:D.bg,minHeight:844,paddingBottom:90}}>
      <div style={{background:`linear-gradient(160deg,${D.dark},#3E006A)`,padding:"20px 20px 24px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div><div style={{color:"white",fontSize:18,fontWeight:700}}>مرحباً، {driver?.profiles?.name?.split(" ")[0]||"سائق"} 👋</div><div style={{color:"rgba(255,255,255,0.5)",fontSize:12,marginTop:2}}>{new Date().toLocaleDateString("ar-SY",{weekday:"long",day:"numeric",month:"long"})}</div></div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:D.success,background:`${D.success}20`,padding:"3px 8px",borderRadius:10,fontWeight:700}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:D.success,animation:"pulse 1.5s infinite"}}/>
              GPS
            </div>
            <button onClick={onBellClick} style={{position:"relative",width:34,height:34,borderRadius:11,background:"rgba(255,255,255,0.1)",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Ic n="bell" size={16} color="white"/>
              {unreadCount > 0 && (
                <span style={{position:"absolute",top:-3,right:-3,minWidth:18,height:18,padding:"0 5px",borderRadius:9,background:D.s,color:"white",fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 0 0 2px ${D.p}, 0 2px 6px ${D.s}60`,animation:"bellPulse 2s ease-in-out infinite"}}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
            <div style={{fontSize:11,fontWeight:700,color:available?D.success:D.red}}>{available?"متاح":"غير متاح"}</div>
            <Toggle on={available} onChange={setAvailable}/>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[{val:todayStats?.todayOrders||0,lbl:"طلب اليوم",c:"white"},{val:fp(todayStats?.todayEarnings||0),lbl:"أرباح اليوم",c:D.s},{val:driver?.rating||"5.0",lbl:"تقييمك ⭐",c:D.a},{val:`${driver?.total_orders||0}`,lbl:"إجمالي الطلبات",c:D.success}].map((s,i)=>(<div key={i} style={{background:"rgba(255,255,255,0.08)",borderRadius:16,padding:"14px 16px"}}><div style={{fontSize:20,fontWeight:800,color:s.c}}>{s.val}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.45)",marginTop:2}}>{s.lbl}</div></div>))}
        </div>
      </div>
      <div style={{padding:"16px 20px"}}>
        {(parseFloat(wallet?.balance)||0)<=0&&<div onClick={()=>go("wallet")} style={{background:`linear-gradient(135deg,${D.red}10,${D.red}05)`,border:`2px solid ${D.red}`,borderRadius:16,padding:"14px 16px",marginBottom:14,cursor:"pointer",boxShadow:`0 4px 16px ${D.red}25`}}><div style={{display:"flex",alignItems:"center",gap:12}}><div style={{fontSize:30}}>🚫</div><div style={{flex:1}}><div style={{fontWeight:800,fontSize:14,color:D.red}}>رصيد نقاطك انتهى!</div><div style={{fontSize:11,color:D.muted,marginTop:3,lineHeight:1.6}}>لا يمكنك استقبال طلبات جديدة حتى يقوم الأدمن بشحن رصيدك. تواصل مع الإدارة.</div></div><Ic n="arrow" size={14} color={D.red}/></div></div>}
        {(parseFloat(wallet?.balance)||0)>0&&(parseFloat(wallet?.balance)||0)<1000&&<div onClick={()=>go("wallet")} style={{background:`${D.a}15`,border:`1.5px solid ${D.a}`,borderRadius:14,padding:"10px 14px",marginBottom:12,cursor:"pointer",display:"flex",alignItems:"center",gap:10}}><div style={{fontSize:22}}>⚠️</div><div style={{flex:1}}><div style={{fontWeight:700,fontSize:12,color:"#92400E"}}>رصيد نقاطك منخفض</div><div style={{fontSize:11,color:D.muted,marginTop:2}}>{(parseFloat(wallet?.balance)||0).toLocaleString("ar-SY")} نقطة فقط متبقية</div></div></div>}
        {!available&&<div style={{background:`${D.red}15`,border:`1.5px solid ${D.red}40`,borderRadius:14,padding:"12px 16px",marginBottom:14,fontSize:13,color:D.red,fontWeight:600,textAlign:"center"}}>⛔ أنت غير متاح — فعّل الوضع المتاح لاستقبال الطلبات</div>}
        {/* New order card */}
        {newOrderId&&available&&pendingOrders.length>0&&(()=>{const o=pendingOrders.find(x=>x.id===newOrderId)||pendingOrders[0];return(
          <div style={{background:D.card,border:`2px solid ${D.s}`,borderRadius:20,padding:16,marginBottom:16,boxShadow:`0 4px 20px ${D.s}25`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><div style={{fontSize:15,fontWeight:800,color:D.p}}>🔔 طلب جديد!</div><div style={{background:D.s,color:D.p,fontSize:13,fontWeight:800,borderRadius:20,padding:"4px 12px"}}>{timer}ث</div></div>
            <div style={{background:D.bg,borderRadius:14,padding:"12px 14px",marginBottom:12,fontSize:12,color:D.muted,lineHeight:1.8}}><div style={{color:D.p,fontWeight:700,fontSize:13,marginBottom:4}}>{o.order_number}</div><div>📍 الاستلام: {o.stores?.name} ({o.stores?.location})</div><div>🏠 التوصيل: {o.delivery_address}</div></div>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><span style={{fontSize:12,color:D.muted}}>المجموع: {fp(o.total)}</span><span style={{fontSize:15,fontWeight:800,color:D.s}}>أرباحك: {fp(Math.floor(o.total*0.15))}</span></div>
            <div style={{display:"flex",gap:10}}><button onClick={()=>onAccept(o)} style={{flex:1,background:D.success,color:"white",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>✓ قبول</button><button onClick={()=>onReject(o.id)} style={{flex:1,background:"white",color:D.red,borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:`1.5px solid ${D.red}`,cursor:"pointer"}}>✗ رفض</button></div>
          </div>
        );})()}
        {/* Active delivery */}
        {showDashStoreRoute&&activeDelivery?.orders&&(
          <div style={{position:"fixed",inset:0,zIndex:999}}>
            <RouteToStoreMap order={activeDelivery.orders} onClose={()=>setShowDashStoreRoute(false)}/>
          </div>
        )}
        {showDashCustomerRoute&&activeDelivery?.orders&&(
          <div style={{position:"fixed",inset:0,zIndex:999}}>
            <RouteToCustomerMap order={activeDelivery.orders} onClose={()=>setShowDashCustomerRoute(false)}/>
          </div>
        )}
        {activeDelivery&&(
          <div style={{background:D.card,borderRadius:20,padding:16,marginBottom:16,border:`1.5px solid ${D.success}50`,boxShadow:"0 2px 12px rgba(0,0,0,0.06)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontWeight:700,fontSize:15,color:D.p}}>{activeDelivery.orders?.order_number}</div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{background:`${D.success}20`,color:D.success,fontSize:11,fontWeight:700,borderRadius:20,padding:"3px 10px"}}>جارٍ التوصيل 🛵</span>
                <button onClick={()=>go("delivery")} style={{background:`${D.s}18`,border:`1px solid ${D.s}50`,borderRadius:10,padding:"3px 10px",fontSize:11,fontWeight:700,color:D.s,cursor:"pointer"}}>تفاصيل ←</button>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:D.muted,marginBottom:10,background:D.bg,borderRadius:12,padding:"9px 12px"}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:D.s,flexShrink:0}}/>
              <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{activeDelivery.orders?.stores?.name}</span>
              <div style={{width:16,height:1,background:D.border,flexShrink:0}}/>
              <div style={{width:8,height:8,borderRadius:"50%",background:D.success,flexShrink:0}}/>
              <span style={{flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{activeDelivery.orders?.delivery_address?.split("،")[0]}</span>
              <span style={{fontSize:14,fontWeight:800,color:D.s,flexShrink:0,marginRight:4}}>{fp(activeDelivery.driver_earn)}</span>
            </div>
            {activeDelivery.status==="heading_to_store"&&(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>go("chat")} style={{flex:1,background:D.card,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"12px 8px",fontSize:13,fontWeight:600,color:D.p,cursor:"pointer"}}>💬 تواصل</button>
                </div>
                {activeDelivery.orders?.stores?.lat&&activeDelivery.orders?.stores?.lng&&(
                  <button onClick={()=>setShowDashStoreRoute(true)} style={{width:"100%",background:`linear-gradient(135deg,#F59E0B,#D97706)`,color:"#fff",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
                    <span style={{fontSize:16}}>🏪</span> الذهاب إلى المتجر
                  </button>
                )}
                <button onClick={()=>onUpdateStatus(activeDelivery.id,"picked_up")} style={{width:"100%",background:D.s,color:D.p,borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>✅ استلمت الطلب من المتجر</button>
              </div>
            )}
            {activeDelivery.status==="picked_up"&&(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <button onClick={()=>go("chat")} style={{width:"100%",background:D.card,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"11px",fontSize:13,fontWeight:600,color:D.p,cursor:"pointer"}}>💬 تواصل مع العميل</button>
                <button onClick={()=>onUpdateStatus(activeDelivery.id,"on_the_way")} style={{width:"100%",background:D.blue,color:"white",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>🛵 أنا في الطريق للعميل</button>
              </div>
            )}
            {activeDelivery.status==="on_the_way"&&(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>go("chat")} style={{flex:1,background:D.card,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"11px 8px",fontSize:13,fontWeight:600,color:D.p,cursor:"pointer"}}>💬 تواصل</button>
                </div>
                <button onClick={()=>setShowDashCustomerRoute(true)} style={{width:"100%",background:`linear-gradient(135deg,${D.blue},#0284C7)`,color:"#fff",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
                  <span style={{fontSize:16}}>🧭</span> الذهاب إلى العميل
                </button>
                <button onClick={()=>onUpdateStatus(activeDelivery.id,"delivered")} style={{width:"100%",background:D.success,color:"white",borderRadius:14,padding:"12px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>🎉 تم تسليم الطلب</button>
              </div>
            )}
          </div>
        )}
        {!activeDelivery&&!newOrderId&&(
          <div>
            {/* عنوان القسم */}
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12,marginTop:8}}>
              <div style={{flex:1,height:1,background:D.border}}/>
              <div style={{fontSize:13,fontWeight:800,color:D.p,padding:"0 4px"}}>🏪 المتاجر القريبة</div>
              <div style={{flex:1,height:1,background:D.border}}/>
            </div>

            {/* قائمة المتاجر */}
            {(!nearbyStores||nearbyStores.length===0)?(
              <div style={{textAlign:"center",padding:30,color:D.muted}}>
                <div style={{fontSize:36,marginBottom:6}}>🛵</div>
                <div style={{fontSize:13,fontWeight:600}}>في انتظار الطلبات...</div>
                <div style={{fontSize:11,color:D.muted,marginTop:4}}>جارٍ تحميل المتاجر القريبة</div>
              </div>
            ):(
              <>
                {nearbyStores.slice(0,5).map((s,idx)=>{
                  const letters=["🅰","🅱","🅲","🅳","🅴"];
                  const letter=idx<letters.length?letters[idx]:`${idx+1}`;
                  return (
                    <div key={s.id} onClick={()=>s.lat&&s.lng&&window.open(`geo:${s.lat},${s.lng}?q=${s.lat},${s.lng}`,"_blank")}
                      style={{background:D.card,borderRadius:14,padding:"10px 12px",marginBottom:8,boxShadow:"0 2px 8px rgba(0,0,0,0.05)",cursor:"pointer",display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:44,height:44,borderRadius:12,background:`linear-gradient(135deg,${D.s},#D97706)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0,boxShadow:`0 3px 8px ${D.s}40`}}>{letter}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:2,flexWrap:"wrap"}}>
                          <span style={{fontWeight:800,fontSize:13,color:D.p}}>{s.name}</span>
                          {s.rank&&<span style={{background:`${D.s}15`,color:D.s,fontSize:9,fontWeight:800,borderRadius:6,padding:"1px 5px"}}>⭐{s.rank}</span>}
                        </div>
                        <div style={{display:"flex",gap:8,fontSize:11,flexWrap:"wrap"}}>
                          {s.dist!=null&&<span style={{color:D.s,fontWeight:800}}>📏 {s.dist.toFixed(1)} كم</span>}
                          <span style={{color:D.success,fontWeight:700}}>🟢 مفتوح</span>
                        </div>
                      </div>
                      <span style={{fontSize:14,opacity:0.6}}>🗺</span>
                    </div>
                  );
                })}
                <div style={{textAlign:"center",fontSize:11,color:D.muted,marginTop:10,fontStyle:"italic"}}>
                  💡 اضغط على متجر لفتح الملاحة
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}@keyframes bellPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}`}</style>
    </div>
  );
}

// DELIVERY
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "";

// 🗺️ شاشة الطريق إلى المتجر
function RouteToStoreMap({ order, onClose }) {
  const mapBox = useRef(null);
  const mapRef = useRef(null);
  const routeGeoRef = useRef(null);
  const driverPosRef = useRef(null);
  const [driverPos, setDriverPos] = useState(null);
  const [err, setErr] = useState(null);
  const [viewMode, setViewMode] = useState("satellite");
  const storeLat = order?.stores?.lat, storeLng = order?.stores?.lng;
  const phone = order?.stores?.phone;
  const wa = phone ? String(phone).replace(/\D/g, "") : "";
  const MAP_STYLES = { streets:"mapbox://styles/mapbox/streets-v12", satellite:"mapbox://styles/mapbox/satellite-streets-v12", d3:"mapbox://styles/mapbox/satellite-streets-v12" };

  const reAddRouteLayer = (map) => {
    if (!routeGeoRef.current) return;
    if (map.getLayer("route")) map.removeLayer("route");
    if (map.getSource("route")) map.removeSource("route");
    map.addSource("route", { type:"geojson", data:{type:"Feature",geometry:routeGeoRef.current} });
    map.addLayer({ id:"route", type:"line", source:"route", layout:{"line-join":"round","line-cap":"round"}, paint:{"line-color":"#F59E0B","line-width":5,"line-opacity":0.85} });
  };

  const changeView = (mode) => {
    setViewMode(mode);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(MAP_STYLES[mode]);
    map.once("style.load", () => {
      reAddRouteLayer(map);
      if (mode === "d3") { map.easeTo({ pitch:60, bearing:30, duration:600 }); }
      else { map.easeTo({ pitch:0, bearing:0, duration:400 }); }
    });
  };

  useEffect(() => {
    if (!navigator.geolocation) { setErr("خدمة الموقع غير متاحة على هذا الجهاز"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setDriverPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setErr("تعذّر تحديد موقعك — تأكّد أن GPS مفعّل"),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }, []);

  useEffect(() => {
    if (window.mapboxgl) return;
    if (!document.getElementById('mapbox-css')) {
      const link = document.createElement('link'); link.id = 'mapbox-css'; link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(link);
    }
    if (!document.getElementById('mapbox-js')) {
      const s = document.createElement('script'); s.id = 'mapbox-js';
      s.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js'; document.body.appendChild(s);
    }
  }, []);

  useEffect(() => {
    if (!driverPos || storeLat == null || storeLng == null) return;
    let tries = 0;
    const init = () => {
      if (!window.mapboxgl) { if (tries++ < 100) setTimeout(init, 200); return; }
      if (mapRef.current || !mapBox.current) return;
      window.mapboxgl.accessToken = MAPBOX_TOKEN;
      if (window.mapboxgl.getRTLTextPluginStatus && window.mapboxgl.getRTLTextPluginStatus() === "unavailable") {
        window.mapboxgl.setRTLTextPlugin('https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js', null, true);
      }
      driverPosRef.current = driverPos;
      const map = new window.mapboxgl.Map({ container: mapBox.current, style: MAP_STYLES.satellite, center: [driverPos.lng, driverPos.lat], zoom: 13, language: "ar" });
      mapRef.current = map;
      map.addControl(new window.mapboxgl.NavigationControl({ showCompass: false }), "top-left");
      const de = document.createElement("div");
      de.style.cssText = "width:24px;height:24px;border-radius:50%;background:#01A7F4;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);";
      new window.mapboxgl.Marker({ element: de }).setLngLat([driverPos.lng, driverPos.lat]).addTo(map);
      const se = document.createElement("div");
      se.style.cssText = "width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#F59E0B,#D97706);border:3px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:18px;";
      se.textContent = "🏪";
      new window.mapboxgl.Marker({ element: se, anchor: "center" }).setLngLat([storeLng, storeLat]).addTo(map);
      map.on("load", async () => {
        try {
          const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${driverPos.lng},${driverPos.lat};${storeLng},${storeLat}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`;
          const r = await fetch(url); const j = await r.json();
          const geo = j?.routes?.[0]?.geometry;
          if (geo) {
            routeGeoRef.current = geo;
            map.addSource("route", { type: "geojson", data: { type: "Feature", geometry: geo } });
            map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#F59E0B", "line-width": 5, "line-opacity": 0.85 } });
          }
        } catch (e) { console.log("[ROUTE-STORE]", e); }
        const b = new window.mapboxgl.LngLatBounds();
        b.extend([driverPos.lng, driverPos.lat]); b.extend([storeLng, storeLat]);
        map.fitBounds(b, { padding: 60, maxZoom: 15 });
      });
    };
    init();
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, [driverPos, storeLat, storeLng]);

  const viewBtns = [{k:"streets",l:"🗺 عادي"},{k:"satellite",l:"🛸 قمر صناعي"},{k:"d3",l:"🏔 ثلاثي الأبعاد"}];

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 10000, background: D.bg, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, background: D.card, borderBottom: `1px solid ${D.border}` }}>
        <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 12, background: D.bg, border: `1px solid ${D.border}`, cursor: "pointer", display:"flex",alignItems:"center",justifyContent:"center" }}><Ic n="back" size={18} color={D.p}/></button>
        <div style={{ fontWeight: 800, fontSize: 15, color: D.p, flex:1 }}>🏪 الطريق إلى المتجر</div>
      </div>
      {/* أزرار عرض الخريطة */}
      <div style={{ display:"flex", gap:6, padding:"8px 14px", background:D.card, borderBottom:`1px solid ${D.border}` }}>
        {viewBtns.map(b=>(
          <button key={b.k} onClick={()=>changeView(b.k)} style={{ flex:1, padding:"7px 4px", borderRadius:10, fontSize:11, fontWeight:700, border:"none", cursor:"pointer", background:viewMode===b.k?`linear-gradient(135deg,${D.s},${D.a})`:D.bg, color:viewMode===b.k?"white":D.muted }}>
            {b.l}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, position: "relative" }}>
        {(storeLat == null || storeLng == null)
          ? <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: D.muted, fontSize: 13, padding: 20, textAlign: "center" }}>لا يوجد إحداثيات لموقع المتجر</div>
          : err
            ? <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: D.muted, fontSize: 13, padding: 20, textAlign: "center" }}>{err}</div>
            : <div ref={mapBox} style={{ position: "absolute", inset: 0 }} />}
      </div>
      <div style={{ padding: "14px 16px", background: D.card, borderTop: `1px solid ${D.border}` }}>
        <div style={{ fontSize: 12, color: D.muted, marginBottom: 9 }}>المتجر: <span style={{ color: D.p, fontWeight: 700 }}>{order?.stores?.name || "—"}</span>{phone && <span style={{ color: D.s, fontWeight: 700, direction: "ltr" }}> 📱 {phone}</span>}</div>
        {phone && (
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <a href={`tel:${phone}`} style={{ flex: 1, height: 46, borderRadius: 14, background: "linear-gradient(135deg,#10B981,#059669)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none" }}><span style={{ fontSize: 17 }}>📞</span><span style={{ color: "#fff", fontSize: 14, fontWeight: 700 }}>اتصال بالمتجر</span></a>
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" style={{ flex: 1, height: 46, borderRadius: 14, background: "linear-gradient(135deg,#25D366,#128C7E)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none" }}><svg width="19" height="19" viewBox="0 0 24 24" fill="#fff"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.738-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" /></svg><span style={{ color: "#fff", fontSize: 14, fontWeight: 700 }}>واتساب المتجر</span></a>
          </div>
        )}
      </div>
    </div>
  );
}

// 🗺️ شاشة الطريق إلى العميل (خريطة داخلية + تواصل العميل حصراً)
function RouteToCustomerMap({ order, onClose }) {
  const mapBox = useRef(null);
  const mapRef = useRef(null);
  const routeGeoRef = useRef(null);
  const [driverPos, setDriverPos] = useState(null);
  const [err, setErr] = useState(null);
  const [viewMode, setViewMode] = useState("satellite");
  const custLat = order?.delivery_lat, custLng = order?.delivery_lng;
  const phone = order?.profiles?.phone;
  const wa = phone ? String(phone).replace(/\D/g, "") : "";
  const MAP_STYLES = { streets:"mapbox://styles/mapbox/streets-v12", satellite:"mapbox://styles/mapbox/satellite-streets-v12", d3:"mapbox://styles/mapbox/satellite-streets-v12" };

  const reAddRouteLayerC = (map) => {
    if (!routeGeoRef.current) return;
    if (map.getLayer("route")) map.removeLayer("route");
    if (map.getSource("route")) map.removeSource("route");
    map.addSource("route", { type:"geojson", data:{type:"Feature",geometry:routeGeoRef.current} });
    map.addLayer({ id:"route", type:"line", source:"route", layout:{"line-join":"round","line-cap":"round"}, paint:{"line-color":"#01A7F4","line-width":5,"line-opacity":0.85} });
  };

  const changeViewC = (mode) => {
    setViewMode(mode);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(MAP_STYLES[mode]);
    map.once("style.load", () => {
      reAddRouteLayerC(map);
      if (mode === "d3") { map.easeTo({ pitch:60, bearing:30, duration:600 }); }
      else { map.easeTo({ pitch:0, bearing:0, duration:400 }); }
    });
  };

  useEffect(() => {
    if (!navigator.geolocation) { setErr("خدمة الموقع غير متاحة على هذا الجهاز"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => setDriverPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setErr("تعذّر تحديد موقعك — تأكّد أن GPS مفعّل"),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }, []);

  useEffect(() => {
    if (window.mapboxgl) return;
    if (!document.getElementById('mapbox-css')) {
      const link = document.createElement('link'); link.id = 'mapbox-css'; link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.css'; document.head.appendChild(link);
    }
    if (!document.getElementById('mapbox-js')) {
      const s = document.createElement('script'); s.id = 'mapbox-js';
      s.src = 'https://api.mapbox.com/mapbox-gl-js/v3.7.0/mapbox-gl.js'; document.body.appendChild(s);
    }
  }, []);

  useEffect(() => {
    if (!driverPos || custLat == null || custLng == null) return;
    let tries = 0;
    const init = () => {
      if (!window.mapboxgl) { if (tries++ < 100) setTimeout(init, 200); return; }
      if (mapRef.current || !mapBox.current) return;
      window.mapboxgl.accessToken = MAPBOX_TOKEN;
      if (window.mapboxgl.getRTLTextPluginStatus && window.mapboxgl.getRTLTextPluginStatus() === "unavailable") {
        window.mapboxgl.setRTLTextPlugin('https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js', null, true);
      }
      const map = new window.mapboxgl.Map({ container: mapBox.current, style: MAP_STYLES.satellite, center: [driverPos.lng, driverPos.lat], zoom: 13, language: "ar" });
      mapRef.current = map;
      map.addControl(new window.mapboxgl.NavigationControl({ showCompass: false }), "top-left");

      const de = document.createElement("div");
      de.style.cssText = "width:24px;height:24px;border-radius:50%;background:#01A7F4;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);";
      new window.mapboxgl.Marker({ element: de }).setLngLat([driverPos.lng, driverPos.lat]).addTo(map);

      const ce = document.createElement("div");
      ce.style.cssText = "width:30px;height:30px;border-radius:50% 50% 50% 0;background:linear-gradient(135deg,#FA097F,#FE01AC);transform:rotate(-45deg);box-shadow:0 3px 10px rgba(0,0,0,0.35);border:3px solid white;";
      new window.mapboxgl.Marker({ element: ce, anchor: "bottom" }).setLngLat([custLng, custLat]).addTo(map);

      map.on("load", async () => {
        try {
          const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${driverPos.lng},${driverPos.lat};${custLng},${custLat}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`;
          const r = await fetch(url); const j = await r.json();
          const geo = j?.routes?.[0]?.geometry;
          if (geo) {
            routeGeoRef.current = geo;
            map.addSource("route", { type: "geojson", data: { type: "Feature", geometry: geo } });
            map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#01A7F4", "line-width": 5, "line-opacity": 0.85 } });
          }
        } catch (e) { console.log("[ROUTE]", e); }
        const b = new window.mapboxgl.LngLatBounds();
        b.extend([driverPos.lng, driverPos.lat]); b.extend([custLng, custLat]);
        map.fitBounds(b, { padding: 60, maxZoom: 15 });
      });
    };
    init();
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, [driverPos, custLat, custLng]);

  const viewBtnsC = [{k:"streets",l:"🗺 عادي"},{k:"satellite",l:"🛸 قمر صناعي"},{k:"d3",l:"🏔 ثلاثي الأبعاد"}];

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 10000, background: D.bg, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, background: D.card, borderBottom: `1px solid ${D.border}` }}>
        <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 12, background: D.bg, border: `1px solid ${D.border}`, cursor: "pointer", display:"flex",alignItems:"center",justifyContent:"center" }}><Ic n="back" size={18} color={D.p}/></button>
        <div style={{ fontWeight: 800, fontSize: 15, color: D.p, flex:1 }}>🧭 الطريق إلى العميل</div>
      </div>
      <div style={{ display:"flex", gap:6, padding:"8px 14px", background:D.card, borderBottom:`1px solid ${D.border}` }}>
        {viewBtnsC.map(b=>(
          <button key={b.k} onClick={()=>changeViewC(b.k)} style={{ flex:1, padding:"7px 4px", borderRadius:10, fontSize:11, fontWeight:700, border:"none", cursor:"pointer", background:viewMode===b.k?`linear-gradient(135deg,${D.s},${D.a})`:D.bg, color:viewMode===b.k?"white":D.muted }}>
            {b.l}
          </button>
        ))}
      </div>
      <div style={{ flex: 1, position: "relative" }}>
        {(custLat == null || custLng == null)
          ? <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: D.muted, fontSize: 13, padding: 20, textAlign: "center" }}>لا يوجد إحداثيات لموقع العميل</div>
          : err
            ? <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: D.muted, fontSize: 13, padding: 20, textAlign: "center" }}>{err}</div>
            : <div ref={mapBox} style={{ position: "absolute", inset: 0 }} />}
      </div>
      <div style={{ padding: "14px 16px", background: D.card, borderTop: `1px solid ${D.border}` }}>
        <div style={{ fontSize: 12, color: D.muted, marginBottom: 9 }}>العميل: <span style={{ color: D.p, fontWeight: 700 }}>{order?.profiles?.name || "—"}</span>{phone && <span style={{ color: D.s, fontWeight: 700, direction: "ltr" }}> 📱 {phone}</span>}</div>
        {phone && (
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <a href={`tel:${phone}`} style={{ flex: 1, height: 46, borderRadius: 14, background: "linear-gradient(135deg,#10B981,#059669)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none", boxShadow: "0 4px 12px rgba(16,185,129,0.3)" }}><span style={{ fontSize: 17 }}>📞</span><span style={{ color: "#fff", fontSize: 14, fontWeight: 700 }}>اتصال بالعميل</span></a>
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" style={{ flex: 1, height: 46, borderRadius: 14, background: "linear-gradient(135deg,#25D366,#128C7E)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, textDecoration: "none", boxShadow: "0 4px 12px rgba(37,211,102,0.3)" }}><svg width="19" height="19" viewBox="0 0 24 24" fill="#fff"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.738-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" /></svg><span style={{ color: "#fff", fontSize: 14, fontWeight: 700 }}>واتساب العميل</span></a>
          </div>
        )}
      </div>
    </div>
  );
}

function DeliveryScreen({go,delivery,onUpdateStatus,chatUnread}) {
  const [confirming,setConfirming]=useState(false);
  const [showRoute,setShowRoute]=useState(false);
  const [showStoreRoute,setShowStoreRoute]=useState(false);

  if(!delivery) return (
    <div style={{background:D.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="التوصيل" go={go}/>
      <div style={{textAlign:"center",padding:60,color:D.muted}}>
        <div style={{fontSize:48}}>🛵</div>
        <div style={{marginTop:8}}>لا يوجد طلب نشط</div>
        <button onClick={()=>go("dashboard")} style={{marginTop:16,background:D.s,color:D.p,borderRadius:14,padding:"12px 24px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>العودة للرئيسية</button>
      </div>
    </div>
  );

  const order=delivery.orders;
  const steps=["heading_to_store","picked_up","on_the_way","delivered"];
  const curIdx=Math.max(0,steps.indexOf(delivery.status));

  const STAGES=[
    {status:"heading_to_store",icon:"🏪",title:"في الطريق للمتجر",desc:"توجّه إلى المتجر لاستلام الطلب",btn:"✅ استلمت الطلب من المتجر",btnColor:D.s,btnTextColor:D.p,next:"picked_up"},
    {status:"picked_up",icon:"📦",title:"استلمت الطلب",desc:"الطلب معك — توجّه الآن للعميل",btn:"🛵 أنا في الطريق للعميل",btnColor:D.blue,btnTextColor:"white",next:"on_the_way"},
    {status:"on_the_way",icon:"🛵",title:"في الطريق للعميل",desc:"سلّم الطلب للعميل واضغط تأكيد",btn:"🎉 تم تسليم الطلب",btnColor:D.success,btnTextColor:"white",next:"delivered"},
    {status:"delivered",icon:"✅",title:"تم التوصيل",desc:"أحسنت! تم تسليم الطلب بنجاح",btn:null,next:null},
  ];

  const stage=STAGES[curIdx]||STAGES[0];
  const isDelivered=delivery.status==="delivered";

  const handleUpdate=async()=>{
    if(!stage.next)return;
    setConfirming(true);
    try{ await onUpdateStatus(delivery.id,stage.next); }
    catch(e){ console.error(e); }
    finally{ setConfirming(false); }
  };

  return (
    <div style={{background:D.bg,minHeight:844,display:"flex",flexDirection:"column",paddingBottom:90}}>
      <TopBar title={`طلب ${order?.order_number||""}`}
        extra={<span style={{background:isDelivered?`${D.success}20`:`${D.s}20`,color:isDelivered?D.success:D.s,fontSize:11,fontWeight:700,borderRadius:20,padding:"3px 10px"}}>{isDelivered?"مكتمل ✓":"جارٍ 🛵"}</span>}
        go={go}/>

      <div style={{background:D.card,padding:"14px 20px",borderBottom:`1px solid ${D.border}`}}>
        <div style={{display:"flex",alignItems:"center"}}>
          {["المتجر","الاستلام","الطريق","التسليم"].map((lbl,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",flex:i<3?1:0}}>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:i<curIdx?D.success:i===curIdx?D.s:D.border,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.3s",fontSize:13}}>
                  {i<curIdx?<Ic n="check" size={14} color="white"/>:<span style={{fontWeight:700,color:i===curIdx?D.p:D.muted}}>{i+1}</span>}
                </div>
                <span style={{fontSize:9,color:i<curIdx?D.success:i===curIdx?D.s:D.muted,fontWeight:i===curIdx?700:400,whiteSpace:"nowrap"}}>{lbl}</span>
              </div>
              {i<3&&<div style={{flex:1,height:3,background:i<curIdx?D.success:D.border,margin:"0 3px",marginBottom:16,borderRadius:2,transition:"background 0.4s"}}/>}
            </div>
          ))}
        </div>
      </div>

      <div style={{background:isDelivered?`linear-gradient(135deg,${D.success},#059669)`:`linear-gradient(135deg,${D.dark},#3E006A)`,padding:"20px 20px 24px",textAlign:"center"}}>
        <div style={{fontSize:52,marginBottom:8}}>{stage.icon}</div>
        <div style={{color:"white",fontSize:18,fontWeight:800}}>{stage.title}</div>
        <div style={{color:"rgba(255,255,255,0.55)",fontSize:13,marginTop:6}}>{stage.desc}</div>
      </div>

      <div style={{flex:1,overflowY:"auto",padding:"14px 20px"}}>
        <div style={{background:D.card,borderRadius:16,padding:16,marginBottom:10}}>
          <div style={{fontWeight:700,fontSize:13,color:D.p,marginBottom:10}}>تفاصيل التوصيل</div>
          {[
            {dot:D.s,icon:"🏪",label:"الاستلام من",name:order?.stores?.name,sub:order?.stores?.location,phone:order?.stores?.phone,contact:false},
            {dot:D.success,icon:"🏠",label:"التوصيل إلى",name:order?.profiles?.name,sub:order?.delivery_address,phone:order?.profiles?.phone,contact:true},
          ].map((item,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:i<1?`1px solid ${D.border}`:"none"}}>
              <div style={{width:36,height:36,borderRadius:"50%",background:`${item.dot}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>{item.icon}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:10,color:D.muted,marginBottom:2}}>{item.label}</div>
                <div style={{fontWeight:700,fontSize:13,color:D.p}}>{item.name||"—"}</div>
                <div style={{fontSize:11,color:D.muted,marginTop:1}}>{item.sub||"—"}</div>
              </div>
              {item.contact&&item.phone&&(<div style={{display:"flex",gap:6}}>
                <a href={`tel:${item.phone}`} style={{width:34,height:34,borderRadius:"50%",background:`${D.s}15`,display:"flex",alignItems:"center",justifyContent:"center",textDecoration:"none"}}>
                  <Ic n="phone" size={15} color={D.s}/>
                </a>
                <a href={`https://wa.me/${String(item.phone).replace(/\D/g,"")}`} target="_blank" rel="noreferrer" style={{width:34,height:34,borderRadius:"50%",background:"#25D36622",display:"flex",alignItems:"center",justifyContent:"center",textDecoration:"none"}}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="#25D366"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.738-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/></svg>
                </a>
              </div>)}
            </div>
          ))}
        </div>

        {order?.notes&&(
          <div style={{background:`${D.a}12`,border:`1.5px solid ${D.a}30`,borderRadius:14,padding:"12px 14px",marginBottom:10,display:"flex",gap:10,alignItems:"flex-start"}}>
            <div style={{fontSize:20,flexShrink:0}}>📝</div>
            <div>
              <div style={{fontSize:11,fontWeight:700,color:D.a,marginBottom:3}}>📝 ملاحظات العنوان:</div>
              <div style={{fontSize:13,color:D.p,lineHeight:1.7}}>{order.notes}</div>
            </div>
          </div>
        )}
        <div style={{background:D.card,borderRadius:16,padding:"12px 16px",marginBottom:10}}>
          <div style={{fontWeight:700,fontSize:13,color:D.p,marginBottom:10}}>📦 محتويات الطلب</div>
          {order?.order_items?.map((item,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:D.muted,padding:"5px 0",borderBottom:i<order.order_items.length-1?`1px solid ${D.border}`:"none"}}>
              <span>{item.product_emoji||"🥤"} {item.product_name} × {item.quantity}</span>
              <span style={{color:D.p,fontWeight:600}}>{fp(item.subtotal)}</span>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",fontSize:14,fontWeight:800,color:D.p,paddingTop:8,marginTop:4,borderTop:`1px solid ${D.border}`}}>
            <span>الإجمالي</span>
            <span style={{color:D.s}}>{fp(order?.total)}</span>
          </div>
          <div style={{marginTop:8,background:D.bg,borderRadius:10,padding:"7px 12px",fontSize:12,color:D.muted,display:"flex",justifyContent:"space-between"}}>
            <span>طريقة الدفع</span>
            <span style={{fontWeight:600,color:D.p}}>{order?.payment_method==="cash"?"💵 نقداً":order?.payment_method==="card"?"💳 بطاقة":"👛 محفظة"}</span>
          </div>
        </div>

        {!isDelivered&&stage.btn&&(
          <button onClick={handleUpdate} disabled={confirming}
            style={{width:"100%",background:confirming?"#94A3B8":stage.btnColor,color:stage.btnTextColor,borderRadius:18,padding:"16px",fontSize:15,fontWeight:800,border:"none",cursor:confirming?"not-allowed":"pointer",marginBottom:10,boxShadow:`0 6px 20px ${stage.btnColor}40`,transition:"all 0.2s"}}>
            {confirming?"جاري التحديث...":stage.btn}
          </button>
        )}

        {curIdx===0&&!isDelivered&&order?.stores?.lat&&order?.stores?.lng&&(
          <button onClick={()=>setShowStoreRoute(true)}
            style={{width:"100%",background:`linear-gradient(135deg,#F59E0B,#D97706)`,color:"#fff",borderRadius:18,padding:"15px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",marginBottom:10,boxShadow:"0 6px 18px rgba(245,158,11,0.4)",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            <span style={{fontSize:18}}>🏪</span> الذهاب إلى المتجر
          </button>
        )}
        {curIdx>=1&&!isDelivered&&(
          <button onClick={()=>setShowRoute(true)}
            style={{width:"100%",background:`linear-gradient(135deg,${D.blue},#0284C7)`,color:"#fff",borderRadius:18,padding:"15px",fontSize:15,fontWeight:800,border:"none",cursor:"pointer",marginBottom:10,boxShadow:`0 6px 18px ${D.blue}55`,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            <span style={{fontSize:18}}>🧭</span> الذهاب إلى العميل
          </button>
        )}

        {isDelivered&&(
          <div style={{background:`${D.success}15`,border:`1.5px solid ${D.success}`,borderRadius:18,padding:"16px",textAlign:"center",marginBottom:10}}>
            <div style={{fontSize:28,marginBottom:6}}>🎉</div>
            <div style={{fontWeight:800,fontSize:15,color:D.success}}>تم التوصيل بنجاح!</div>
            <div style={{fontSize:12,color:D.muted,marginTop:4}}>أرباحك: {fp(delivery.driver_earn)}</div>
            <button onClick={()=>go("dashboard")} style={{marginTop:12,background:D.success,color:"white",borderRadius:14,padding:"10px 24px",fontSize:14,fontWeight:700,border:"none",cursor:"pointer"}}>العودة للرئيسية ←</button>
          </div>
        )}

        <div style={{display:"flex",gap:10}}>
          <button onClick={()=>go("chat")}
            style={{width:"100%",background:chatUnread>0?D.s:D.card,border:`1.5px solid ${chatUnread>0?D.s:D.border}`,borderRadius:14,padding:"12px",fontSize:13,fontWeight:600,color:D.p,cursor:"pointer",position:"relative",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            💬 تواصل مع العميل
            {chatUnread>0&&<span style={{position:"absolute",top:-6,right:-6,minWidth:20,height:20,borderRadius:10,background:"#EF4444",color:"white",fontSize:11,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px",boxShadow:"0 0 0 2px "+D.bg}}>{chatUnread}</span>}
          </button>
        </div>
      </div>
      {showStoreRoute && <RouteToStoreMap order={order} onClose={()=>setShowStoreRoute(false)} />}
      {showRoute && <RouteToCustomerMap order={order} onClose={()=>setShowRoute(false)} />}
    </div>
  );
}

// CHAT
function ChatScreen({go,orderId,driverId}) {
  const [msgs,setMsgs]=useState([]);
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(true);
  const [sendErr,setSendErr]=useState(null);
  const endRef=useRef(null);
  useEffect(()=>{
    if(!orderId)return;
    getMessages(orderId).then(setMsgs).catch(console.error).finally(()=>setLoading(false));
    const unsub=subscribeToMessages(orderId,(payload)=>{
      if(payload.new&&payload.new.sender_id!==driverId)setMsgs(prev=>[...prev,payload.new]);
    });
    return()=>unsub();
  },[orderId,driverId]);
  useEffect(()=>endRef.current?.scrollIntoView({behavior:"smooth"}),[msgs]);
  const send=async()=>{
    if(!msg.trim()||!orderId||!driverId)return;
    const text=msg; setMsg(""); setSendErr(null);
    const tempId=`t-${Date.now()}`;
    const tempMsg={id:tempId,order_id:orderId,sender_id:driverId,sender_role:"driver",text,created_at:new Date().toISOString()};
    setMsgs(prev=>[...prev,tempMsg]);
    try{
      const newMsg=await sendMessage({orderId,senderId:driverId,senderRole:"driver",text});
      setMsgs(prev=>prev.map(m=>m.id===tempId?newMsg:m));
      notifyMessageRecipient({orderId,senderRole:"driver",text});
    }catch(e){
      console.error(e);
      setMsgs(prev=>prev.filter(m=>m.id!==tempId));
      setMsg(text);
      setSendErr("فشل الإرسال: "+(e?.message||"خطأ غير معروف"));
    }
  };
  const faqs=["في الطريق 🛵","وصلت للمتجر","سأصل خلال 5 دقائق","هل الدفع نقداً؟"];
  return (
    <div style={{minHeight:844,background:D.bg,display:"flex",flexDirection:"column"}}>
      <TopBar title="محادثة العميل" back="delivery" go={go} extra={<button style={{padding:8,borderRadius:12,background:`${D.success}15`}}><Ic n="phone" size={18} color={D.success}/></button>}/>
      <div style={{background:D.card,padding:"8px 16px",borderBottom:`1px solid ${D.border}`,display:"flex",gap:8,overflowX:"auto",scrollbarWidth:"none"}}>
        {faqs.map(q=>(<button key={q} onClick={()=>setMsg(q)} style={{background:D.bg,border:`1.5px solid ${D.border}`,borderRadius:20,padding:"6px 12px",fontSize:11,color:D.p,fontWeight:500,flexShrink:0,whiteSpace:"nowrap",cursor:"pointer"}}>{q}</button>))}
      </div>
      {loading?<Spinner/>:(
        <div style={{flex:1,overflowY:"auto",padding:"16px 20px"}}>
          {msgs.length===0&&<div style={{textAlign:"center",color:D.muted,padding:40}}>لا توجد رسائل بعد</div>}
          {msgs.map((m,i)=>{
            const isDriver=m.sender_id===driverId;
            return (<div key={i} style={{display:"flex",justifyContent:isDriver?"flex-end":"flex-start",marginBottom:12}}><div style={{maxWidth:"76%"}}><div style={{background:isDriver?D.s:D.card,color:isDriver?D.p:D.p,borderRadius:isDriver?"18px 4px 18px 18px":"4px 18px 18px 18px",padding:"10px 14px",fontSize:13,lineHeight:1.6,border:isDriver?"none":`1px solid ${D.border}`,fontWeight:isDriver?600:400}}>{m.text}</div><div style={{fontSize:10,color:D.muted,marginTop:4,textAlign:isDriver?"left":"right"}}>{new Date(m.created_at).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</div></div></div>);
          })}
          <div ref={endRef}/>
        </div>
      )}
      {sendErr&&<div style={{padding:"8px 16px",background:"#FEE2E2",color:"#DC2626",fontSize:12,textAlign:"center"}}>{sendErr}</div>}
      <div style={{padding:"12px 20px 28px",background:D.card,borderTop:`1px solid ${D.border}`,display:"flex",gap:10}}>
        <input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="اكتب رسالتك..." style={{flex:1,background:D.bg,border:`1.5px solid ${D.border}`,borderRadius:14,padding:"12px 16px",fontSize:13,color:D.p,outline:"none"}}/>
        <button onClick={send} style={{background:D.s,borderRadius:14,width:46,height:46,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,border:"none",cursor:"pointer"}}><Ic n="send" size={18} color={D.p}/></button>
      </div>
    </div>
  );
}

// EARNINGS
function EarningsScreen({go,earnings}) {
  const weekDays=earnings?.weekByDay||{};
  const maxVal=Math.max(...Object.values(weekDays).map(d=>d.amount),1);
  return (
    <div style={{background:D.bg,minHeight:844,paddingBottom:90}}>
      <div style={{background:`linear-gradient(160deg,${D.dark},#3E006A)`,padding:"20px 20px 28px"}}>
        <div style={{color:"rgba(255,255,255,0.5)",fontSize:13,marginBottom:4}}>إجمالي هذا الأسبوع</div>
        <div style={{color:D.s,fontSize:38,fontWeight:900,letterSpacing:-1}}>{fp(earnings?.weekTotal||0)}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginTop:18}}>
          {[{val:earnings?.todayOrders||0,lbl:"طلب اليوم"},{val:fp(earnings?.todayEarnings||0),lbl:"أرباح اليوم"},{val:`${Object.keys(weekDays).length} أيام`,lbl:"أيام العمل"}].map((s,i)=>(<div key={i} style={{background:"rgba(255,255,255,0.08)",borderRadius:14,padding:"10px 12px",textAlign:"center"}}><div style={{color:"white",fontSize:13,fontWeight:800}}>{s.val}</div><div style={{color:"rgba(255,255,255,0.45)",fontSize:10,marginTop:2}}>{s.lbl}</div></div>))}
        </div>
      </div>
      <div style={{padding:"16px 20px"}}>
        {Object.keys(weekDays).length>0&&(
          <div style={{background:D.card,borderRadius:20,padding:16,marginBottom:16}}>
            <div style={{fontWeight:700,fontSize:14,color:D.p,marginBottom:14}}>أرباح الأسبوع</div>
            {Object.entries(weekDays).map(([day,data])=>(<div key={day} style={{marginBottom:10}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:D.muted,marginBottom:5}}><span>{day} ({data.count} طلب)</span><span style={{fontWeight:700,color:D.s}}>{fp(data.amount)}</span></div><div style={{height:7,background:D.bg,borderRadius:4}}><div style={{height:"100%",width:`${(data.amount/maxVal)*100}%`,background:D.s,borderRadius:4,transition:"width 0.5s"}}/></div></div>))}
          </div>
        )}
        <div style={{fontWeight:700,fontSize:14,color:D.p,marginBottom:10}}>تفاصيل التوصيلات</div>
        {(earnings?.weekDeliveries||[]).slice(0,8).map((d,i)=>(
          <div key={i} style={{background:D.card,borderRadius:16,padding:"12px 16px",marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}><div><div style={{fontWeight:600,fontSize:13,color:D.p}}>{d.orders?.order_number}</div><div style={{fontSize:11,color:D.muted,marginTop:2}}>{d.orders?.stores?.name} ← {d.orders?.delivery_address?.split("،")[0]}</div><div style={{fontSize:11,color:D.muted}}>{new Date(d.delivered_at).toLocaleString("ar-SY")}</div></div><div style={{textAlign:"left"}}><div style={{fontSize:14,fontWeight:800,color:D.p}}>{fp(d.driver_earn)}</div>{d.tip>0&&<div style={{fontSize:11,color:D.success}}>+{fp(d.tip)} 🎁</div>}</div></div>
          </div>
        ))}
        {(!earnings?.weekDeliveries||earnings.weekDeliveries.length===0)&&<div style={{textAlign:"center",color:D.muted,padding:40}}>لا توجد بيانات بعد</div>}
      </div>
    </div>
  );
}

// HISTORY
function HistoryScreen({go,driverId}) {
  const [hist,setHist]=useState([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{if(!driverId)return;getDriverHistory(driverId).then(setHist).catch(console.error).finally(()=>setLoading(false));},[driverId]);
  const grouped=hist.reduce((g,d)=>{const date=new Date(d.delivered_at).toLocaleDateString("ar-SY",{day:"numeric",month:"long"});(g[date]=g[date]||[]).push(d);return g;},{});
  return (
    <div style={{background:D.bg,minHeight:844,paddingBottom:90}}>
      <TopBar title="سجل الطلبات 📋" go={go}/>
      {loading?<Spinner/>:(
        <div style={{padding:"16px 20px"}}>
          {Object.entries(grouped).map(([date,items])=>(<div key={date} style={{marginBottom:16}}><div style={{fontWeight:700,fontSize:13,color:D.muted,marginBottom:8}}>{date}</div>{items.map((d,i)=>(<div key={i} style={{background:D.card,borderRadius:16,padding:"12px 16px",marginBottom:8}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}><div><div style={{fontWeight:700,fontSize:13,color:D.p}}>{d.orders?.order_number}</div><div style={{fontSize:11,color:D.muted,marginTop:3}}>{d.orders?.stores?.name} ← {d.orders?.delivery_address?.split("،")[0]}</div><div style={{fontSize:11,color:D.muted,marginTop:1}}>{new Date(d.delivered_at).toLocaleTimeString("ar",{hour:"2-digit",minute:"2-digit"})}</div></div><div style={{textAlign:"left"}}><div style={{fontSize:14,fontWeight:800,color:D.p}}>{fp(d.driver_earn)}</div>{d.tip>0&&<div style={{fontSize:11,color:D.success}}>+{fp(d.tip)} 🎁</div>}<span style={{background:`${D.success}20`,color:D.success,fontSize:10,fontWeight:700,borderRadius:10,padding:"2px 8px"}}>مكتمل ✓</span></div></div></div>))}</div>))}
          {hist.length===0&&<div style={{textAlign:"center",color:D.muted,padding:40}}><div style={{fontSize:48}}>📋</div><div style={{marginTop:8}}>لا توجد طلبات مكتملة بعد</div></div>}
        </div>
      )}
    </div>
  );
}

// PROFILE
// 💎 WALLET SCREEN — صفحة المحفظة الكاملة
function WalletScreen({go, driverId}) {
  const [wallet, setWallet] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!driverId) return;
    setLoading(true);
    Promise.all([
      getMyDriverWallet(driverId),
      getMyWalletHistory(driverId, 50),
    ]).then(([w, h]) => {
      setWallet(w);
      setHistory(h || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [driverId]);

  const balance = parseFloat(wallet?.balance) || 0;
  const isNeg = balance < 0;
  const totalCharged = parseFloat(wallet?.total_charged) || 0;
  const totalDeducted = parseFloat(wallet?.total_deducted) || 0;
  const rate = wallet?.commission_rate ?? 5;

  const typeMeta = {
    charge: { label: "شحن من الإدارة", color: D.success, icon: "💰" },
    deduct: { label: "خصم يدوي", color: D.red, icon: "➖" },
    reset: { label: "تصفير", color: D.muted, icon: "🔄" },
    order_commission: { label: "عمولة طلب", color: D.s, icon: "📦" },
    manual_adjust: { label: "تعديل", color: D.blue, icon: "⚙️" },
  };

  // تنسيق الوقت النسبي
  const relTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "الآن";
    if (diff < 3600) return `منذ ${Math.floor(diff/60)} د`;
    if (diff < 86400) return `منذ ${Math.floor(diff/3600)} س`;
    if (diff < 604800) return `منذ ${Math.floor(diff/86400)} يوم`;
    return d.toLocaleDateString("ar-SY", { day: "numeric", month: "short" });
  };

  return (
    <div style={{background:D.bg, minHeight:844, paddingBottom:90}}>
      <TopBar title="💎 محفظتي" back="profile" go={go}/>

      {loading ? <Spinner/> : (
        <>
          {/* بطاقة الرصيد الضخمة */}
          <div style={{padding:"16px 20px 0"}}>
            <div style={{
              background: isNeg
                ? `linear-gradient(135deg,${D.red},#B91C1C)`
                : `linear-gradient(135deg,${D.dark},#3E006A)`,
              borderRadius:24, padding:"22px 24px", color:"white",
              position:"relative", overflow:"hidden",
              boxShadow: isNeg ? `0 12px 40px ${D.red}40` : `0 12px 40px ${D.p}50`,
            }}>
              {/* دوائر زخرفية */}
              <div style={{position:"absolute",top:-40,right:-30,width:150,height:150,borderRadius:"50%",background:"rgba(255,255,255,0.06)"}}/>
              <div style={{position:"absolute",bottom:-30,left:-20,width:100,height:100,borderRadius:"50%",background:"rgba(255,255,255,0.04)"}}/>

              <div style={{position:"relative"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.65)",fontWeight:600}}>
                    {isNeg ? "⚠️ رصيدك بالسالب" : "💎 رصيدك الحالي"}
                  </div>
                  <div style={{background:isNeg?`${D.s}30`:"rgba(255,255,255,0.15)",borderRadius:20,padding:"4px 10px",fontSize:11,fontWeight:700,color:isNeg?D.a:"white"}}>
                    نسبتي: {rate}%
                  </div>
                </div>
                <div style={{fontSize:42,fontWeight:900,letterSpacing:-1.5,marginTop:6}}>
                  {balance.toLocaleString("ar-SY")}
                  <span style={{fontSize:16,opacity:0.7,fontWeight:600,marginRight:6}}>نقطة</span>
                </div>

                {/* خط فاصل */}
                <div style={{height:1,background:"rgba(255,255,255,0.12)",margin:"14px 0 12px"}}/>

                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                  <div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.55)",marginBottom:2}}>📥 مشحون</div>
                    <div style={{fontSize:15,fontWeight:800,color:D.success}}>+{totalCharged.toLocaleString("ar-SY")}</div>
                  </div>
                  <div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.55)",marginBottom:2}}>📤 مخصوم</div>
                    <div style={{fontSize:15,fontWeight:800,color:D.a}}>-{totalDeducted.toLocaleString("ar-SY")}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* تفسير العمل */}
          <div style={{padding:"14px 20px 0"}}>
            <div style={{
              background:`${D.blue}10`,
              border:`1px solid ${D.blue}25`,
              borderRadius:14,
              padding:"10px 14px",
              fontSize:11,
              color:D.blue,
              lineHeight:1.7,
            }}>
              💡 <span style={{fontWeight:700}}>كيف يعمل النظام:</span> عند إنهاء كل طلب توصيل، يُخصم {rate}% من قيمة الطلب من رصيدك كعمولة للمنصة. الإدارة تشحن رصيدك دورياً.
            </div>
          </div>

          {/* سجل العمليات */}
          <div style={{padding:"16px 20px 0"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontWeight:700,fontSize:14,color:D.p}}>📋 سجل العمليات</div>
              {history.length > 0 && (
                <span style={{fontSize:11,color:D.muted,fontWeight:600}}>{history.length} عملية</span>
              )}
            </div>

            {history.length === 0 ? (
              <div style={{
                background:D.card,
                borderRadius:18,
                padding:"40px 20px",
                textAlign:"center",
                border:`1px dashed ${D.border}`,
              }}>
                <div style={{fontSize:42,marginBottom:8,opacity:0.5}}>📭</div>
                <div style={{fontSize:14,fontWeight:700,color:D.p,marginBottom:4}}>لا توجد عمليات بعد</div>
                <div style={{fontSize:12,color:D.muted}}>ستظهر هنا جميع عمليات الشحن والخصم</div>
              </div>
            ) : (
              <div style={{display:"flex",flexDirection:"column",gap:9}}>
                {history.map(tx => {
                  const amt = parseFloat(tx.amount) || 0;
                  const meta = typeMeta[tx.type] || { label: tx.type, color: D.muted, icon: "•" };
                  const positive = amt > 0;
                  return (
                    <div key={tx.id} style={{
                      background:D.card,
                      borderRadius:14,
                      padding:"12px 14px",
                      borderRight:`4px solid ${meta.color}`,
                      boxShadow:"0 2px 8px rgba(0,0,0,0.04)",
                    }}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
                        <div style={{display:"flex",alignItems:"center",gap:10,flex:1,minWidth:0}}>
                          <div style={{
                            width:38,height:38,borderRadius:12,
                            background:`${meta.color}15`,
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontSize:18,flexShrink:0,
                          }}>{meta.icon}</div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2,flexWrap:"wrap"}}>
                              <span style={{fontWeight:700,fontSize:13,color:D.p}}>{meta.label}</span>
                              {tx.order_number && (
                                <span style={{fontSize:10,fontWeight:600,color:D.muted,background:D.bg,borderRadius:6,padding:"1px 6px"}}>
                                  {tx.order_number}
                                </span>
                              )}
                            </div>
                            {tx.commission_rate && tx.order_total && (
                              <div style={{fontSize:11,color:D.muted,marginTop:2}}>
                                {(parseFloat(tx.order_total)||0).toLocaleString("ar-SY")} × {tx.commission_rate}%
                              </div>
                            )}
                            {tx.note && !tx.order_id && (
                              <div style={{fontSize:11,color:D.muted,marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                                {tx.note}
                              </div>
                            )}
                            <div style={{fontSize:10,color:D.muted,marginTop:3,fontWeight:500}}>
                              {relTime(tx.created_at)}
                            </div>
                          </div>
                        </div>
                        <div style={{textAlign:"left",flexShrink:0}}>
                          <div style={{
                            fontSize:15,
                            fontWeight:800,
                            color: positive ? D.success : amt < 0 ? D.red : D.muted,
                            whiteSpace:"nowrap",
                          }}>
                            {positive ? "+" : ""}{amt.toLocaleString("ar-SY")}
                          </div>
                          <div style={{fontSize:10,color:D.muted,marginTop:3,whiteSpace:"nowrap"}}>
                            الرصيد: {(parseFloat(tx.balance_after)||0).toLocaleString("ar-SY")}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{height:20}}/>
        </>
      )}
    </div>
  );
}

function ProfileScreen({go,driver,onLogout,wallet}) {
  const [notify,setNotify]=useState(true);
  const [sound,setSound]=useState(true);
  const [autoNav,setAutoNav]=useState(false);
  const [showPwForm,setShowPwForm]=useState(false);
  const [newPw,setNewPw]=useState("");
  const [confirmPw,setConfirmPw]=useState("");
  const [pwMsg,setPwMsg]=useState("");
  const [pwLoading,setPwLoading]=useState(false);
  const p=driver||{};

  const changePw = async () => {
    if (!newPw || newPw.length < 6) { setPwMsg("كلمة المرور يجب أن تكون 6 أحرف على الأقل"); return; }
    if (newPw !== confirmPw) { setPwMsg("كلمتا المرور غير متطابقتين"); return; }
    setPwLoading(true); setPwMsg("");
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setPwLoading(false);
    if (error) { setPwMsg("فشل تغيير كلمة المرور"); }
    else { setPwMsg("✓ تم تغيير كلمة المرور بنجاح"); setNewPw(""); setConfirmPw(""); setTimeout(()=>{setShowPwForm(false);setPwMsg("");},1500); }
  };

  return (
    <div style={{background:D.bg,minHeight:844,paddingBottom:90}}>
      <div style={{background:`linear-gradient(160deg,${D.dark},#3E006A)`,padding:"30px 20px 28px",display:"flex",flexDirection:"column",alignItems:"center",gap:10}}>
        {p.profiles?.avatar_url
          ? <img src={p.profiles.avatar_url} style={{width:80,height:80,borderRadius:"50%",objectFit:"cover",border:`3px solid ${D.s}`,boxShadow:`0 4px 20px ${D.s}60`}} alt=""/>
          : <div style={{width:80,height:80,borderRadius:"50%",background:D.s,display:"flex",alignItems:"center",justifyContent:"center",fontSize:32,fontWeight:900,color:"white",boxShadow:`0 4px 20px ${D.s}60`}}>{(p.profiles?.name||"م")[0]}</div>
        }
        <div style={{color:"white",fontSize:20,fontWeight:800}}>{p.profiles?.name||"السائق"}</div>
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          {[0,1,2,3,4].map(i=><Ic key={i} n="star" size={13} color={D.s}/>)}<span style={{fontSize:13,color:D.a,fontWeight:700}}>{p.rating||"5.0"}</span>
        </div>
        <div style={{display:"flex",gap:8}}><div style={{background:`${D.s}25`,border:`1px solid ${D.s}50`,borderRadius:20,padding:"3px 12px",fontSize:11,color:D.a}}>🏆 سائق نشط</div><div style={{background:`${D.success}20`,border:`1px solid ${D.success}40`,borderRadius:20,padding:"3px 12px",fontSize:11,color:D.success}}>✓ موثق</div></div>
        <div style={{display:"flex",gap:28,marginTop:6}}>
          {[
            {val:(parseFloat(wallet?.balance)||0).toLocaleString("ar-SY"),lbl:"💎 نقاطي",c:(parseFloat(wallet?.balance)||0)<=0?D.red:D.s},
            {val:p.total_orders||0,lbl:"طلب كلي",c:D.s},
            {val:`${p.accept_rate||100}%`,lbl:"معدل القبول",c:D.s},
          ].map((s,i)=>(<div key={i} style={{textAlign:"center"}}><div style={{color:s.c,fontSize:18,fontWeight:800}}>{s.val}</div><div style={{color:"rgba(255,255,255,0.4)",fontSize:10,marginTop:1}}>{s.lbl}</div></div>))}
        </div>
      </div>
      <div style={{padding:"16px 20px"}}>
        <div style={{background:D.card,borderRadius:20,padding:16,marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:14,color:D.p,marginBottom:12}}>معلومات المركبة</div>
          {[{l:"نوع المركبة",v:p.vehicle_type||"—"},{l:"الموديل",v:p.vehicle_model||"—"},{l:"رقم اللوحة",v:p.plate_number||"—"},{l:"رقم الهاتف",v:p.profiles?.phone||"—"},{l:"منطقة التوصيل",v:p.zone||"دمشق"}].map((f,i)=>(<div key={i} style={{display:"flex",justifyContent:"space-between",padding:"9px 0",borderBottom:i<4?`1px solid ${D.border}`:"none"}}><span style={{fontSize:13,color:D.muted}}>{f.l}</span><span style={{fontSize:13,fontWeight:600,color:D.p}}>{f.v}</span></div>))}
        </div>
        <div style={{background:D.card,borderRadius:20,padding:16,marginBottom:14}}>
          <div style={{fontWeight:700,fontSize:14,color:D.p,marginBottom:14}}>الإعدادات</div>

          {/* 📋 رابط سجل نقاطي */}
          <div onClick={()=>go("wallet")} style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingBottom:14,marginBottom:14,borderBottom:`1px solid ${D.border}`,cursor:"pointer"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:38,height:38,borderRadius:12,background:`${D.s}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>📋</div>
              <div>
                <div style={{fontWeight:600,fontSize:13,color:D.p}}>عرض سجل نقاطي</div>
                <div style={{fontSize:11,color:D.muted,marginTop:2}}>الرصيد + كل عمليات الشحن والخصم</div>
              </div>
            </div>
            <div style={{width:28,height:28,borderRadius:9,background:D.bg,display:"flex",alignItems:"center",justifyContent:"center",transform:"rotate(180deg)"}}>
              <Ic n="arrow" size={13} color={D.muted}/>
            </div>
          </div>

          {[{l:"إشعارات الطلبات",s:"عند وصول طلب جديد",on:notify,fn:setNotify},{l:"صوت التنبيه",s:"تشغيل صوت للطلبات",on:sound,fn:setSound},{l:"الملاحة التلقائية",s:"فتح الملاحة تلقائياً",on:autoNav,fn:setAutoNav}].map((item,i)=>(<div key={i} style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingBottom:14,marginBottom:14,borderBottom:`1px solid ${D.border}`}}><div><div style={{fontWeight:600,fontSize:13,color:D.p}}>{item.l}</div><div style={{fontSize:11,color:D.muted,marginTop:2}}>{item.s}</div></div><Toggle on={item.on} onChange={item.fn}/></div>))}
          {/* تغيير كلمة المرور */}
          <div onClick={()=>{setShowPwForm(!showPwForm);setPwMsg("");}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:38,height:38,borderRadius:12,background:`${D.s}15`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🔑</div>
              <div><div style={{fontWeight:600,fontSize:13,color:D.p}}>تغيير كلمة المرور</div><div style={{fontSize:11,color:D.muted,marginTop:2}}>تعديل كلمة مرور حسابك</div></div>
            </div>
            <div style={{width:28,height:28,borderRadius:9,background:D.bg,display:"flex",alignItems:"center",justifyContent:"center",transform:showPwForm?"rotate(270deg)":"rotate(90deg)",transition:"transform 0.2s"}}>
              <Ic n="arrow" size={13} color={D.muted}/>
            </div>
          </div>
          {showPwForm&&(
            <div style={{marginTop:14,display:"flex",flexDirection:"column",gap:10,paddingTop:14,borderTop:`1px solid ${D.border}`}}>
              {pwMsg&&<div style={{background:pwMsg.startsWith("✓")?`${D.success}15`:"#FEE2E2",border:`1px solid ${pwMsg.startsWith("✓")?D.success:"#FCA5A5"}`,borderRadius:10,padding:"10px 12px",fontSize:12,color:pwMsg.startsWith("✓")?D.success:"#991B1B"}}>{pwMsg}</div>}
              <input value={newPw} onChange={e=>setNewPw(e.target.value)} type="password" placeholder="كلمة المرور الجديدة" style={{background:D.bg,border:`1.5px solid ${D.border}`,borderRadius:12,padding:"12px 14px",fontSize:13,color:D.p,outline:"none"}}/>
              <input value={confirmPw} onChange={e=>setConfirmPw(e.target.value)} type="password" placeholder="تأكيد كلمة المرور" style={{background:D.bg,border:`1.5px solid ${D.border}`,borderRadius:12,padding:"12px 14px",fontSize:13,color:D.p,outline:"none"}}/>
              <button onClick={changePw} disabled={pwLoading} style={{background:`linear-gradient(135deg,${D.s},${D.a})`,color:"white",borderRadius:12,padding:"12px",fontSize:13,fontWeight:700,border:"none",cursor:"pointer",opacity:pwLoading?0.7:1}}>{pwLoading?"جارٍ الحفظ...":"حفظ كلمة المرور"}</button>
            </div>
          )}
        </div>
        <button onClick={onLogout} style={{width:"100%",background:"#FEE2E2",color:D.red,borderRadius:18,padding:14,fontSize:15,fontWeight:700,border:"none",cursor:"pointer",marginTop:4}}>🚪 تسجيل الخروج</button>
      </div>
    </div>
  );
}

// MAIN
export default function DriverApp() {
  const {user,loading:authLoading}=useAuth();
  const [screen,setScreen]=useState("splash");
  const screenRef = useRef("splash");
  const [driver,setDriver]=useState(null);
  const [available,setAvailableState]=useState(false);
  const [activeDelivery,setActiveDelivery]=useState(null);
  const [wallet,setWallet]=useState(null);
  const [nearbyStores,setNearbyStores]=useState([]);
  const [earnings,setEarnings]=useState(null);
  const [pendingOrders,setPendingOrders]=useState([]);
  const [newOrderId,setNewOrderId]=useState(null);
  const [chatUnread,setChatUnread]=useState(0);
  const [showExitConfirm,setShowExitConfirm]=useState(false);

  // رسائل جديدة من العميل — badge على زر الشات
  useEffect(()=>{
    if(!activeDelivery?.order_id) return;
    if(screen==="chat"){ setChatUnread(0); return; }
    const unsub=subscribeToMessages(activeDelivery.order_id,(payload)=>{
      if(payload.new?.sender_role==="customer") setChatUnread(prev=>prev+1);
    });
    return unsub;
  },[activeDelivery?.order_id,screen]);

  // 🔐 لو المستخدم مسجّل دخوله بالفعل، روح للوحة التحكم مباشرة
  useEffect(()=>{
    if(user && (screen==="splash" || screen==="login")) {
      setScreen("dashboard");
    }
  },[user, authLoading]);

  // 📍 طلب صلاحية الموقع (GPS) عند فتح التطبيق - فقط على Android
  useEffect(() => {
    if (typeof window === "undefined") return;
    const Capacitor = window.Capacitor;
    if (!Capacitor?.isNativePlatform?.()) return;

    const requestLocation = async () => {
      try {
        const Geo = Capacitor.Plugins?.Geolocation;
        if (!Geo) {
          console.log("[GEO] Plugin غير متاح");
          return;
        }
        let perm = await Geo.checkPermissions();
        if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
          perm = await Geo.requestPermissions({ permissions: ["location", "coarseLocation"] });
        }
        if (perm.location === "granted" || perm.coarseLocation === "granted") {
          console.log("[GEO] ✅ صلاحية الموقع ممنوحة");
        } else {
          console.log("[GEO] ⚠️ صلاحية الموقع مرفوضة");
        }
      } catch (e) {
        console.error("[GEO] setup failed:", e);
      }
    };
    requestLocation();
  }, []);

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
  const [timer,setTimer]=useState(25);
  const timerRef=useRef(null);

  // 🆕 Busy Driver Request State
  const [busyRequest, setBusyRequest] = useState(null);
  const [busyTimer, setBusyTimer] = useState(60);
  const [submittingEstimate, setSubmittingEstimate] = useState(false);
  const busyTimerRef = useRef(null);

  // 🆕 Toast notification state (للموافقات + تفعيل الطلبات المعلقة)
  const [driverToast, setDriverToast] = useState(null);
  const driverToastTimerRef = useRef(null);

  // 🔔 نظام الإشعارات الموحّد
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [notifToast, setNotifToast] = useState(null);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const notifToastTimerRef = useRef(null);

  // 📍 GPS State
  const [gpsStatus,setGpsStatus]=useState("checking");
  const [gpsError,setGpsError]=useState("");
  const watchIdRef=useRef(null);

  const navHistory = useRef([]);
  const AUTH_SCREENS = ["splash", "login"];
  const go = s => {
    if (AUTH_SCREENS.includes(s)) {
      navHistory.current = [];
    } else if (screenRef.current && !AUTH_SCREENS.includes(screenRef.current) && screenRef.current !== s) {
      navHistory.current = [...navHistory.current, screenRef.current].slice(-20);
    }
    screenRef.current = s;
    setScreen(s);
  };

  // مزامنة screenRef
  useEffect(() => { screenRef.current = screen; }, [screen]);

  // معالج زر الرجوع في Android — مسجّل مرة واحدة فقط
  useEffect(() => {
    if (!window.Capacitor?.isNativePlatform?.()) return;
    let handle = null;
    let mounted = true;
    CapApp.addListener('backButton', () => {
      if (navHistory.current.length > 0) {
        const prev = navHistory.current.pop();
        screenRef.current = prev;
        setScreen(prev);
      } else {
        setShowExitConfirm(true);
      }
    }).then(h => { if (mounted) handle = h; else h.remove(); }).catch(() => {});
    return () => { mounted = false; handle?.remove?.(); };
  }, []);

  // ── فحص GPS ──
  const checkGPS = async () => {
    if (!navigator.geolocation) { setGpsStatus("unavailable"); return; }
    setGpsStatus("checking"); setGpsError("");

    // 📍 على Android: استخدم Capacitor Geolocation لطلب الإذن أولاً
    try {
      const Capacitor = typeof window !== "undefined" ? window.Capacitor : null;
      if (Capacitor?.isNativePlatform?.()) {
        const Geo = Capacitor.Plugins?.Geolocation;
        if (Geo) {
          let perm = await Geo.checkPermissions();
          if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
            perm = await Geo.requestPermissions({ permissions: ["location", "coarseLocation"] });
          }
          if (perm.location !== "granted" && perm.coarseLocation !== "granted") {
            setGpsStatus("denied");
            setGpsError("تم رفض الإذن — اضغط على 🔒 بجانب رابط الموقع وفعّل خدمة الموقع");
            return;
          }
          // أحياناً getCurrentPosition من Capacitor أكثر موثوقية على Android
          try {
            const pos = await Geo.getCurrentPosition({ enableHighAccuracy: true, timeout: 12000 });
            setGpsStatus("granted"); setGpsError("");
            if (user) updateDriverLocation(user.id, pos.coords.latitude, pos.coords.longitude).catch(console.error);
            return;
          } catch (e) {
            console.log("[GEO] Capacitor getCurrentPosition failed, falling back to navigator:", e);
          }
        }
      }
    } catch (e) {
      console.log("[GEO] permission flow failed, falling back to navigator:", e);
    }

    // المتصفح أو fallback
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus("granted"); setGpsError("");
        if (user) updateDriverLocation(user.id, pos.coords.latitude, pos.coords.longitude).catch(console.error);
      },
      (err) => {
        if (err.code === 1) { setGpsStatus("denied"); setGpsError("تم رفض الإذن — اضغط على 🔒 بجانب رابط الموقع وفعّل خدمة الموقع"); }
        else if (err.code === 2) { setGpsStatus("denied"); setGpsError("تعذّر تحديد موقعك — تأكد من تفعيل GPS في إعدادات الجهاز"); }
        else if (err.code === 3) { setGpsStatus("timeout"); setGpsError("انتهت مهلة تحديد الموقع — حاول من مكان مفتوح"); }
        else { setGpsStatus("denied"); setGpsError(err.message || "خطأ غير معروف"); }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (user && screen !== "splash" && screen !== "login") {
      if (gpsStatus === "checking" || gpsStatus === "granted") {
        if (gpsStatus !== "granted") checkGPS();
      }
    }
  }, [user, screen]);

  useEffect(() => {
    if (!user || gpsStatus !== "granted") return;
    if (!navigator.geolocation) return;
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);

    console.log('[DRV-GPS] 🟢 Starting watchPosition for driver:', user.id);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        console.log('[DRV-GPS] 📍 Position received:', pos.coords.latitude, pos.coords.longitude);
        updateDriverLocation(user.id, pos.coords.latitude, pos.coords.longitude)
          .then(() => console.log('[DRV-GPS] ✅ DB updated'))
          .catch((e) => console.error('[DRV-GPS] ❌ DB update failed:', e));
      },
      (err) => {
        console.error('[DRV-GPS] ❌ GPS error:', err.code, err.message);
        if (err.code === 1) { setGpsStatus("denied"); setGpsError("تم إيقاف خدمة الموقع. لا يمكن متابعة العمل بدونها."); }
        else if (err.code === 2) { setGpsStatus("denied"); setGpsError("فُقد إشارة GPS. تأكد من تفعيلها."); }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [user, gpsStatus]);

  useEffect(()=>{
    if(!user)return;
    const load=async()=>{
      try{
        const [d,active,earn,w]=await Promise.all([getDriverRecord(user.id),getDriverActiveDelivery(user.id),getDriverEarnings(user.id),getMyDriverWallet(user.id)]);
        setDriver(d); setActiveDelivery(active); setEarnings(earn); setWallet(w);
        setAvailableState(d?.is_available||false);
      }catch(e){console.error(e);}
    };
    load();
  },[user]);

  // الاستماع للطلبات المُعيّنة (الفاضي)
  useEffect(()=>{
    if(!user||!available||gpsStatus!=="granted")return;

    const loadAssigned=async()=>{
      try{
        const orders=await getDriverAssignedOrders(user.id);
        const newOnes=orders.filter(o=>o.status==="confirmed");
        setPendingOrders(newOnes);
        if(newOnes.length>0&&!activeDelivery){
          setNewOrderId(newOnes[0].id);
          setTimer(120);
        }
      }catch(e){console.error(e);}
    };
    loadAssigned();

    const channel=supabase.channel(`driver-orders-${user.id}`)
      .on("postgres_changes",{event:"UPDATE",schema:"public",table:"orders",filter:`assigned_driver_id=eq.${user.id}`},async(payload)=>{
        if(payload.new.status==="confirmed"&&!activeDelivery){
          await loadAssigned();
        }
      })
      .subscribe();

    return()=>supabase.removeChannel(channel);
  },[user,available,activeDelivery,gpsStatus]);

  // ⚡️ الاستماع لطلبات السائق المشغول (طلب يجي وأنت فعلاً عندك delivery نشط)
  useEffect(() => {
    if (!user || !available || gpsStatus !== "granted") return;

    // افحص لو في طلب pending_estimate موجود (في حال refresh)
    const checkExisting = async () => {
      try {
        const existing = await getDriverPendingEstimateRequest(user.id);
        if (existing) {
          setBusyRequest(existing);
          setBusyTimer(60);
        }
      } catch (e) { console.error(e); }
    };
    checkExisting();

    // Subscribe لطلبات جديدة
    const unsub = subscribeToBusyDriverRequests(user.id, async () => {
      try {
        const fullData = await getDriverPendingEstimateRequest(user.id);
        if (fullData) {
          setBusyRequest(fullData);
          setBusyTimer(60);
        } else {
          setBusyRequest(null); // 🆕 لم يعد هناك طلب (ألغى العميل) → اغلق النافذة
        }
      } catch (e) { console.error(e); }
    });

    return () => unsub();
  }, [user, available, gpsStatus]);

  // ⏱ Timer للـ busy request — رفض تلقائي بعد 60 ثانية
  useEffect(() => {
    if (!busyRequest) return;
    busyTimerRef.current = setInterval(() => {
      setBusyTimer(t => {
        if (t <= 1) {
          clearInterval(busyTimerRef.current);
          // ⏰ انتهى الوقت — رفض تلقائي
          if (busyRequest?.id) {
            driverRejectBusyRequest(busyRequest.id).catch(console.error);
          }
          setBusyRequest(null);
          return 60;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(busyTimerRef.current);
  }, [busyRequest]);

  // 🆕 فحص دوري: طول ما النافذة مفتوحة، تأكّد أن الطلب لسا موجود (وإلا العميل ألغى → اغلق)
  useEffect(() => {
    if (!busyRequest || !user) return;
    const iv = setInterval(async () => {
      try {
        const still = await getDriverPendingEstimateRequest(user.id);
        if (!still) setBusyRequest(null);
      } catch (e) { /* تجاهل */ }
    }, 3000);
    return () => clearInterval(iv);
  }, [busyRequest, user]);

  // 🆕 الاستماع لتحديثات deliveries (موافقة العميل + تفعيل الطلبات المعلقة)
  useEffect(() => {
    if (!user) return;

    const showToast = (toastData, duration = 6000) => {
      if (driverToastTimerRef.current) clearTimeout(driverToastTimerRef.current);
      setDriverToast(toastData);
      driverToastTimerRef.current = setTimeout(() => setDriverToast(null), duration);
    };

    const unsub = subscribeToDriverDeliveryUpdates(user.id, async (payload) => {
      const newRow = payload.new;
      const oldRow = payload.old;

      // ✅ حالة 1: العميل وافق على الانتظار
      if (
        newRow?.customer_approval_status === 'approved' &&
        oldRow?.customer_approval_status !== 'approved'
      ) {
        console.log('[DRV] 🎉 Customer approved!');
        showToast({
          icon: '🎉',
          title: 'وافق العميل على الانتظار',
          message: 'سيبقى الطلب عندك بعد إنهاء توصيلك الحالي',
          color: D.success,
          bgColor: `${D.success}20`,
        }, 7000);
      }

      // 🛵 حالة 2: الـ delivery المعلّقة تفعّلت (بعد إنهاء الطلب السابق)
      if (
        newRow?.status === 'assigned' &&
        oldRow?.status === 'pending' &&
        newRow?.customer_approval_status === 'approved'
      ) {
        console.log('[DRV] 🚀 Pending delivery activated!');
        showToast({
          icon: '🛵',
          title: 'الطلب المعلّق جاهز للاستلام',
          message: 'الطلب اللي وافق عليه العميل صار جاهز — افحص لوحتك',
          color: D.s,
          bgColor: `${D.s}20`,
          actionLabel: 'فتح',
          action: async () => {
            try {
              const delivery = await getDriverActiveDelivery(user.id);
              setActiveDelivery(delivery);
              go("delivery");
            } catch (e) { console.error(e); }
            setDriverToast(null);
          },
        }, 10000);

        // أيضاً اعد قراءة الطلب النشط تلقائياً
        try {
          const delivery = await getDriverActiveDelivery(user.id);
          setActiveDelivery(delivery);
        } catch (e) { console.error(e); }
      }
    });

    return () => {
      unsub();
      if (driverToastTimerRef.current) clearTimeout(driverToastTimerRef.current);
    };
  }, [user]);

  // Timer للطلب العادي (الفاضي)
  useEffect(()=>{
    if(!newOrderId)return;
    timerRef.current=setInterval(()=>{
      setTimer(t=>{
        if(t<=1){
          clearInterval(timerRef.current);
          driverRejectOrder(newOrderId,user.id).catch(console.error);
          setNewOrderId(null);
          setPendingOrders([]);
          return 120;
        }
        return t-1;
      });
    },1000);
    return()=>clearInterval(timerRef.current);
  },[newOrderId,user]);

  const handleSetAvailable=async(val)=>{
    if (val && gpsStatus !== "granted") {
      alert("⚠️ يجب تفعيل خدمة الموقع (GPS) أولاً قبل تفعيل وضع المتاح");
      return;
    }
    setAvailableState(val);
    if(user)await setDriverAvailable(user.id,val).catch(console.error);
  };

  const handleAccept=async(order)=>{
    // 💎 فحص الرصيد قبل القبول
    try{
      const check=await checkDriverCanAcceptOrder(user.id,order.id);
      if(!check?.can_accept){
        const bal=parseFloat(check?.current_balance||0).toLocaleString("ar-SY");
        const req=parseFloat(check?.required_amount||0).toLocaleString("ar-SY");
        alert(`⚠️ رصيد نقاطك غير كافٍ لقبول هذا الطلب\n\nرصيدك الحالي: ${bal} نقطة\nالمطلوب لهذا الطلب: ${req} نقطة\n\nيُرجى التواصل مع الإدارة لشحن رصيدك.`);
        // رفض الطلب تلقائياً ليُعاد توجيهه لسائق آخر
        clearInterval(timerRef.current);
        setNewOrderId(null);
        try{ await driverRejectOrder(order.id,user.id); }catch{}
        // إعادة تحميل المحفظة (لو الأدمن شحن بنفس اللحظة)
        getMyDriverWallet(user.id).then(setWallet).catch(()=>{});
        return;
      }
    }catch(e){console.error("[BALANCE-CHECK] failed:",e);}

    clearInterval(timerRef.current);
    setNewOrderId(null);
    try{
      await driverAcceptOrder(order.id,user.id);
      const delivery=await getDriverActiveDelivery(user.id);
      setActiveDelivery(delivery);
    }catch(e){console.error(e);alert("⚠️ "+e.message);}
  };

  const handleReject=async(orderId)=>{
    clearInterval(timerRef.current);
    setNewOrderId(null);
    try{
      await driverRejectOrder(orderId,user.id);
      setPendingOrders(prev=>prev.filter(o=>o.id!==orderId));
      setTimer(120);
    }catch(e){
      console.error(e);
      setPendingOrders(prev=>prev.filter(o=>o.id!==orderId));
      setTimer(120);
    }
  };

  // 🆕 Handlers للـ Busy Request
  const handleSubmitEstimate = async (minutes) => {
    if (!busyRequest?.id) return;
    setSubmittingEstimate(true);
    try {
      await submitDriverWaitEstimate(busyRequest.id, minutes);
      clearInterval(busyTimerRef.current);
      setBusyRequest(null);
      setBusyTimer(60);
    } catch (e) {
      console.error(e);
      alert("⚠️ " + e.message);
    } finally {
      setSubmittingEstimate(false);
    }
  };

  const handleRejectBusy = async () => {
    if (!busyRequest?.id) return;
    setSubmittingEstimate(true);
    try {
      await driverRejectBusyRequest(busyRequest.id);
      clearInterval(busyTimerRef.current);
      setBusyRequest(null);
      setBusyTimer(60);
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingEstimate(false);
    }
  };

  const handleUpdateStatus=async(deliveryId,status)=>{
    try{
      await updateDeliveryStatus(deliveryId,status);
      if(status==="delivered"){
        setActiveDelivery(null);
        const earn=await getDriverEarnings(user.id);
        setEarnings(earn);
        go("dashboard");
      }else{
        setActiveDelivery(prev=>({...prev,status}));
      }
    }catch(e){console.error(e);}
  };

  const handleLogout=async()=>{
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (available && user) {
      await setDriverAvailable(user.id, false).catch(console.error);
    }
    await signOut();
    setGpsStatus("checking");
    go("login");
  };

  const todayStats={todayOrders:earnings?.todayOrders||0,todayEarnings:earnings?.todayEarnings||0};
  const showNav=["dashboard","delivery","earnings","history","profile"].includes(screen);


  // إعادة تحميل محفظتي لما تفتح صفحة Profile أو Wallet
  useEffect(()=>{
    if(!user) return;
    if(screen==="profile"||screen==="wallet"||screen==="dashboard"){
      getMyDriverWallet(user.id).then(setWallet).catch(console.error);
    }
  },[screen,user]);

  // 🏪 جلب المتاجر القريبة (يُحدّث كل دقيقة + عند فتح Dashboard)
  useEffect(()=>{
    if(!user||gpsStatus!=="granted") return;

    const calcDist=(lat1,lng1,lat2,lng2)=>{
      if(!lat1||!lng1||!lat2||!lng2) return null;
      const R=6371,dLat=(lat2-lat1)*Math.PI/180,dLng=(lng2-lng1)*Math.PI/180;
      const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
      return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    };

    const loadStores=async()=>{
      try{
        const {data:drv}=await supabase.from("drivers").select("current_lat,current_lng").eq("id",user.id).maybeSingle();
        if(!drv?.current_lat||!drv?.current_lng) return;

        const {data:stores}=await supabase.from("stores")
          .select("id,name,lat,lng,rank,is_open")
          .eq("is_active",true).eq("is_open",true);
        if(!stores) return;

        const withDist=stores.map(s=>({...s,dist:calcDist(drv.current_lat,drv.current_lng,s.lat,s.lng)}))
          .filter(s=>s.dist!==null)
          .sort((a,b)=>a.dist-b.dist);

        setNearbyStores(withDist);
      }catch(e){console.error("[NEARBY-STORES]",e);}
    };

    loadStores();
    const interval=setInterval(loadStores,60000); // كل دقيقة
    return ()=>clearInterval(interval);
  },[user,gpsStatus,screen]);

  // 💎 Real-time: لما الأدمن يشحن/يخصم → تحديث فوري
  useEffect(()=>{
    if(!user) return;
    const channel=supabase.channel(`wallet-${user.id}`)
      .on("postgres_changes",{
        event:"UPDATE",
        schema:"public",
        table:"driver_wallets",
        filter:`driver_id=eq.${user.id}`,
      },()=>{
        console.log("[WALLET-RT] 💎 Balance changed — refreshing");
        getMyDriverWallet(user.id).then(setWallet).catch(console.error);
      })
      .subscribe();
    return ()=>supabase.removeChannel(channel);
  },[user]);


  // 🔔 تحميل + Realtime
  useEffect(() => {
    if (!user?.id) return;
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
      console.log("[NOTIF-RT] driver new:", newNotif?.title);
      setNotifications(prev => [newNotif, ...prev].slice(0, 100));
      setUnreadCount(prev => prev + 1);
      if (notifToastTimerRef.current) clearTimeout(notifToastTimerRef.current);
      setNotifToast(newNotif);
      notifToastTimerRef.current = setTimeout(() => setNotifToast(null), 5000);
    });
    return () => { unsub(); if (notifToastTimerRef.current) clearTimeout(notifToastTimerRef.current); };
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
      if (activeDelivery) go("delivery");
      else go("dashboard");
    } else if (notif.link_type === "wallet") {
      go("wallet");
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


  if(authLoading)return <div style={{display:"flex",justifyContent:"center",alignItems:"center",minHeight:"100vh"}}><Spinner/></div>;

  const phoneWrap = (content) => {
    // كشف إن كنا داخل تطبيق native (Capacitor) أو متصفح
    const isNative = typeof window !== "undefined" && (window.Capacitor?.isNativePlatform?.() || !!window.Capacitor);
    return (
    <>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;900&display=swap');*{box-sizing:border-box;margin:0;padding:0}button{cursor:pointer;border:none;background:none;font-family:'Cairo',sans-serif}input,textarea{font-family:'Cairo',sans-serif}::-webkit-scrollbar{display:none}html,body,#root{margin:0;padding:0;width:100%;height:100%;overflow:hidden}@keyframes mzjFadeIn{from{opacity:0}to{opacity:1}}@keyframes mzjSlideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}@media(max-width:360px){.drv-topbar-title{font-size:14px!important}.drv-card{padding:12px!important}.drv-btn{padding:10px 8px!important;font-size:12px!important}.drv-stats-val{font-size:20px!important}.drv-stats-label{font-size:10px!important}}@media(max-width:320px){.drv-shell{zoom:0.87;width:calc(100% / 0.87)!important;min-height:calc(100vh / 0.87)!important}}`}</style>
      {isNative ? (
        // على الجوال: ملء الشاشة بالكامل
        <div style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",background:D.bg,width:"100vw",height:"100vh",display:"flex",flexDirection:"column",position:"relative",overflow:"hidden"}}>
          {content}
        </div>
      ) : (
        // على الويب: إطار جوّال بعرض ثابت
        <div style={{direction:"rtl",fontFamily:"'Cairo',sans-serif",background:"#CBD5E1",minHeight:"100vh",display:"flex",justifyContent:"center",alignItems:"flex-start",padding:"20px 0"}}>
          <div style={{width:390,background:D.bg,borderRadius:46,overflow:"hidden",boxShadow:"0 40px 100px rgba(15,25,35,0.4),0 0 0 8px rgba(255,255,255,0.4)",minHeight:844,display:"flex",flexDirection:"column",position:"relative"}}>
            {content}
          </div>
        </div>
      )}
    </>
    );
  };

  if (user && screen !== "splash" && screen !== "login" && gpsStatus !== "granted") {
    return phoneWrap(
      <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>
        <GPSBlockScreen onRetry={checkGPS} status={gpsStatus} errorMsg={gpsError} isChecking={gpsStatus==="checking"}/>
      </div>
    );
  }

  const SCREENS={
    splash:<SplashScreen go={go}/>,
    login:<LoginScreen go={go} onLogin={()=>go("dashboard")}/>,
    dashboard:<DashboardScreen go={go} driver={driver} available={available} setAvailable={handleSetAvailable} todayStats={todayStats} activeDelivery={activeDelivery} pendingOrders={pendingOrders} onAccept={handleAccept} onReject={handleReject} timer={timer} newOrderId={newOrderId} wallet={wallet} nearbyStores={nearbyStores} unreadCount={unreadCount} onBellClick={()=>setShowNotifDrawer(true)} onUpdateStatus={handleUpdateStatus}/>,
    delivery:<DeliveryScreen go={go} delivery={activeDelivery} onUpdateStatus={handleUpdateStatus} chatUnread={chatUnread}/>,
    chat:<ChatScreen go={go} orderId={activeDelivery?.order_id} driverId={user?.id}/>,
    earnings:<EarningsScreen go={go} earnings={earnings}/>,
    history:<HistoryScreen go={go} driverId={user?.id}/>,
    profile:<ProfileScreen go={go} driver={driver} onLogout={handleLogout} wallet={wallet}/>,
    wallet:<WalletScreen go={go} driverId={user?.id}/>,
  };

  return phoneWrap(
    <>
      <div style={{flex:1,overflowY:"auto",display:"flex",flexDirection:"column"}}>{SCREENS[screen]||SCREENS.dashboard}</div>
      {showNav&&<BottomNav screen={screen} go={go}/>}

      {/* نافذة تأكيد الخروج */}
      {showExitConfirm&&(
        <div style={{position:"absolute",inset:0,zIndex:99999,background:"rgba(0,0,0,0.55)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,animation:"mzjFadeIn 0.2s ease"}} onClick={()=>setShowExitConfirm(false)}>
          <div onClick={e=>e.stopPropagation()} style={{background:D.card,borderRadius:24,padding:"28px 24px",width:"100%",maxWidth:320,boxShadow:"0 24px 60px rgba(0,0,0,0.35)",animation:"mzjSlideUp 0.25s ease"}}>
            <div style={{textAlign:"center",fontSize:44,marginBottom:12}}>👋</div>
            <div style={{textAlign:"center",fontWeight:900,fontSize:18,color:D.p,marginBottom:8}}>هل تريد الخروج؟</div>
            <div style={{textAlign:"center",fontSize:13,color:D.muted,marginBottom:24,lineHeight:1.6}}>سيتم إغلاق تطبيق مزاجيك للسائق</div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setShowExitConfirm(false)} style={{flex:1,padding:"13px",borderRadius:14,background:D.bg,border:`1.5px solid ${D.border}`,fontSize:14,fontWeight:700,color:D.p,fontFamily:"inherit"}}>لا، ابقَ</button>
              <button onClick={()=>{setShowExitConfirm(false);CapApp.minimizeApp();}} style={{flex:1,padding:"13px",borderRadius:14,background:`linear-gradient(135deg,${D.s},${D.a})`,border:"none",fontSize:14,fontWeight:700,color:D.p,fontFamily:"inherit"}}>نعم، اخرج</button>
            </div>
          </div>
        </div>
      )}

      {/* 🆕 Driver Toast Notification (للموافقات وتفعيل الطلبات) */}
      {driverToast && (
        <div onClick={driverToast.action || (() => setDriverToast(null))}
          style={{
            position:"absolute",
            bottom:100,
            left:"50%",
            transform:"translateX(-50%)",
            background:D.card,
            border:`2px solid ${driverToast.color || D.s}`,
            borderRadius:18,
            padding:"14px 16px",
            minWidth:300,
            maxWidth:360,
            zIndex:9999,
            boxShadow:`0 12px 40px ${driverToast.color || D.s}50, 0 4px 16px rgba(0,0,0,0.15)`,
            cursor:driverToast.action ? "pointer" : "default",
            animation:"slideUpToast 0.4s cubic-bezier(0.34,1.4,0.64,1)",
          }}>
          <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
            <div style={{
              width:44,height:44,borderRadius:14,
              background:driverToast.bgColor || `${driverToast.color || D.s}20`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:24,flexShrink:0,
            }}>{driverToast.icon}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:800,fontSize:14,color:driverToast.color || D.p,marginBottom:3}}>
                {driverToast.title}
              </div>
              <div style={{fontSize:12,color:D.p,lineHeight:1.6,opacity:0.85}}>
                {driverToast.message}
              </div>
              {driverToast.actionLabel && (
                <div style={{
                  display:"inline-block",
                  marginTop:8,
                  background:driverToast.color || D.s,
                  color:"white",
                  fontSize:11,
                  fontWeight:700,
                  borderRadius:10,
                  padding:"5px 14px",
                  boxShadow:`0 4px 12px ${driverToast.color || D.s}40`,
                }}>
                  {driverToast.actionLabel} ←
                </div>
              )}
            </div>
            <button onClick={(e) => { e.stopPropagation(); setDriverToast(null); }}
              style={{width:26,height:26,borderRadius:8,background:"rgba(0,0,0,0.06)",display:"flex",alignItems:"center",justifyContent:"center",border:"none",cursor:"pointer",flexShrink:0,padding:0}}>
              <Ic n="x" size={12} color={D.muted}/>
            </button>
          </div>
        </div>
      )}

      {/* 🆕 Busy Driver Modal — يطلع على كل الشاشات */}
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

      {busyRequest && (
        <BusyDriverRequestModal
          request={busyRequest}
          onSubmit={handleSubmitEstimate}
          onReject={handleRejectBusy}
          busyTimer={busyTimer}
          submitting={submittingEstimate}
        />
      )}
      <style>{`@keyframes slideUpToast { from { opacity:0; transform:translateX(-50%) translateY(40px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }`}</style>
    </>
  );
}