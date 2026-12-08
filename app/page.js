
"use client";
import { useState, useEffect } from "react";

// 카카오 JavaScript 키 (공개 값). 카카오 디벨로퍼스 > 앱 > 플랫폼 키에서 발급. 도메인은 fixcut.kr 에 등록돼 있어야 한다.
const KAKAO_JS_KEY = "ed8ec9c1ea2c53220c44d7a9eda1a87d";
function loadKakao(){
  return new Promise((resolve, reject)=>{
    if(window.Kakao){
      if(!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY);
      return resolve(window.Kakao);
    }
    const s = document.createElement("script");
    s.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js";
    s.onload = ()=>{ window.Kakao.init(KAKAO_JS_KEY); resolve(window.Kakao); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// 고객 문의(관리자 전화) 번호. 정해지면 여기에 입력한다. 비워 두면 번호는 표시되지 않는다.
const SUPPORT_PHONE = "";
// OTT 절감 방법 (월 요금, 원). 예시값이므로 배포 전 각 서비스 공식 요금으로 확인·수정하세요.
const OTT_OPTIONS = {
  netflix:{lower:{label:"광고형 요금제로 변경", to:5500}},
  youtube:{share:{label:"가족 요금제로 나눠 내기", to:5725}},
  disney:{lower:{label:"광고형 요금제로 변경", to:5900}},
  wavve:{},
  tving:{},
};
// 결제 연동 전까지 false. true로 바꾸면 모든 사용자가 전체 분석을 볼 수 있음 (관리자는 항상 전체 표시)
const PAID_UNLOCK=false;
const PARTNER_UI = false; // 대출 상담 파트너 기능 (대출모집인 검토 전까지 숨김)
const OTT_NAMES={netflix:"넷플릭스",youtube:"유튜브 프리미엄",disney:"디즈니+",wavve:"웨이브",tving:"티빙"};
// 항목 종류별 실행 단계 (체크리스트)
const ACTION_STEPS={
  "통신":["통신사 앱에서 약정·할부 잔액 확인","알뜰폰 가입 후 번호이동 신청","개통 완료 후 기존 요금제 해지 확인"],
  "OTT":["구독 설정에서 요금제 변경 또는 해지 선택","다음 결제일 전에 완료","해지 후 재가입 혜택 여부 확인"],
  "담보":["기존 대출의 중도상환수수료 조회","새 대출 금리·한도·조건 2곳 이상 비교","신규 대출 실행 후 기존 대출 상환","상환 확인서 보관"],
  "신용":["기존 대출의 중도상환수수료 조회","새 대출 금리·한도·조건 2곳 이상 비교","신규 대출 실행 후 기존 대출 상환","상환 확인서 보관"],
  "전세":["기존 대출의 중도상환수수료 조회","보증 조건과 새 대출 금리 비교","신규 대출 실행 후 기존 대출 상환"],
  "사업자":["기존 대출의 중도상환수수료 조회","새 대출 금리·한도·조건 2곳 이상 비교","신규 대출 실행 후 기존 대출 상환"],
  "대출":["기존 대출의 중도상환수수료 조회","새 대출 금리·한도·조건 2곳 이상 비교","신규 대출 실행 후 기존 대출 상환"],
  "예금/적금":["만기일과 중도해지 이율 확인","만기 후 재예치 또는 이동 결정"],
  "연금":["이전 수수료와 세액공제 한도 확인","금융사 앱 또는 창구에서 이전 신청"]
};
// 항목 종류별 실행 안내
const ACTION_GUIDE={
  "통신":"번호이동 전에 약정·할부 잔액을 확인하고, 개통 후 기존 요금제를 해지하세요.",
  "OTT":"결제일 전에 구독 설정에서 요금제를 바꾸거나 해지하세요. 무료 체험과 연간 결제의 환불 조건도 확인하세요.",
  "담보":"대환 전 중도상환수수료와 새 대출의 금리·한도를 비교하세요. 기존 대출을 상환한 뒤 신규 대출을 실행합니다.",
  "신용":"대환 전 중도상환수수료와 새 대출의 금리·한도를 비교하세요. 기존 대출을 상환한 뒤 신규 대출을 실행합니다.",
  "전세":"대환 전 중도상환수수료와 새 대출의 금리·한도를 비교하세요. 보증 조건도 함께 확인하세요.",
  "사업자":"대환 전 중도상환수수료와 새 대출의 금리·한도를 비교하세요. 기존 대출을 상환한 뒤 신규 대출을 실행합니다.",
  "대출":"대환 전 중도상환수수료와 새 대출의 금리·한도를 비교하세요. 기존 대출을 상환한 뒤 신규 대출을 실행합니다.",
  "예금/적금":"만기 전에 해지하면 이자가 줄 수 있으니 만기일과 중도해지 이율을 먼저 확인하세요.",
  "연금":"연금저축·IRP를 옮길 때는 이전 수수료와 세액공제 한도를 확인하세요."
};

const formatPhone = (value) => {
  const numbers = value.replace(/[^0-9]/g, "");
  if (numbers.length <= 3) return numbers;
  if (numbers.length <= 7) return numbers.slice(0,3) + "-" + numbers.slice(3);
  return numbers.slice(0,3) + "-" + numbers.slice(3,7) + "-" + numbers.slice(7,11);
};

const formatComma = (num) => {
  if (num === "" || num === null || num === undefined) return "";
  const n = Number(String(num).replace(/[^0-9]/g, ""));
  if (isNaN(n)) return "";
  if (n === 0) return "0";
  return n.toLocaleString();
};

const parseNumber = (str) => {
  if (!str) return 0;
  const cleaned = String(str).replace(/[^0-9]/g, "");
  if (cleaned === "") return 0;
  return Number(cleaned);
};

const Icons = {
  home: (a)=> <div className={"w-6 h-6 flex items-center justify-center rounded-lg "+(a?"bg-[#3D2C00] text-white":"bg-black/5")}><span className="text-[14px]">⌂</span></div>,
  diag: (a)=> <div className={"w-6 h-6 flex items-center justify-center rounded-lg "+(a?"bg-[#3D2C00] text-white":"bg-black/5")}><span className="text-[14px]">◍</span></div>,
  saving: (a)=> <div className={"w-6 h-6 flex items-center justify-center rounded-lg "+(a?"bg-violet-600 text-white":"bg-black/5")}><span className="text-[12px]">₩</span></div>,
  my: (a)=> <div className={"w-6 h-6 flex items-center justify-center rounded-full "+(a?"bg-[#3D2C00] text-white":"bg-black/5")}><span className="text-[12px]">☺</span></div>,
  referral: (a)=> <div className={"w-6 h-6 flex items-center justify-center rounded-lg "+(a?"bg-amber-400 text-black":"bg-amber-50")}><span className="text-[12px]">♥</span></div>,
};

const TabIcon = ({active, color, children}) => (
  <div className={"w-14 h-10 rounded-2xl flex items-center justify-center transition-all duration-200 "+(active?"-translate-y-0.5":"")}
       style={{backgroundColor: active ? color+"33" : "transparent"}}>
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={active ? color : "#6B7280"} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  </div>
);

const NAV = [
  {key:"home", label:"홈", color:"#111111", icon:<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>},
  {key:"diag", label:"진단", color:"#7C3AED", icon:<><path d="M4 19V5"/><path d="M4 19h16"/><path d="m8 15 3-4 3 2 5-6"/></>},
  {key:"saving", label:"절감", color:"#10B981", icon:<><circle cx="12" cy="12" r="9"/><path d="M9 9h4.5a1.5 1.5 0 0 1 0 3h-2.5a1.5 1.5 0 0 0 0 3H15"/><path d="M12 7v10"/></>},
  {key:"records", label:"기록", color:"#0EA5E9", icon:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>},
  {key:"referral", label:"추천", color:"#F59E0B", icon:<path d="M12 20s-7.5-4.4-7.5-9.5A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 2.5C19.5 15.6 12 20 12 20z"/>},
  {key:"my", label:"설정", color:"#64748B", icon:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1l2.1-2.1M17 7l2.1-2.1"/></>},
];


// 설정 화면의 재방문 기능 묶음: 금리 알림, 가족 합산, 열람권
function memberHeaders(){
  try{
    const t = localStorage.getItem("fixcut_token");
    const a = JSON.parse(localStorage.getItem("fixcut_auth") || "null");
    const h = {"Content-Type":"application/json"};
    if(t) h.Authorization = "Bearer " + t;
    if(a?.email) h["X-User-Email"] = a.email;
    const o = localStorage.getItem("fixcut_otp");
    if(o) h["X-Admin-Otp"] = o;
    return h;
  }catch(e){ return {"Content-Type":"application/json"}; }
}
function MemberExtras({ email }){
  const [fbCat,setFbCat]=useState("문의");
  const [fbBody,setFbBody]=useState("");
  const [fbBusy,setFbBusy]=useState(false);
  const [fbMsg,setFbMsg]=useState("");
  const [myFb,setMyFb]=useState([]);
  const loadMyFb = () => {
    if(!email) return;
    fetch("/api/feedback?email="+encodeURIComponent(email), {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setMyFb(d.items||[]); }).catch(()=>{});
  };
  useEffect(loadMyFb,[email]);
  const submitFeedback = async () => {
    setFbBusy(true); setFbMsg("");
    try{
      const r = await fetch("/api/feedback", {method:"POST", headers: memberHeaders(), body: JSON.stringify({email, category: fbCat, body: fbBody})});
      const d = await r.json();
      if(r.ok && d.ok){ setFbBody(""); setFbMsg("접수되었습니다. 감사합니다."); loadMyFb(); }
      else setFbMsg(d.error || "보내지 못했습니다");
    }catch(e){ setFbMsg("네트워크 오류가 발생했습니다"); }
    setFbBusy(false);
  };
  const [optIn,setOptIn]=useState(null);
  const [family,setFamily]=useState(null);
  const [tickets,setTickets]=useState(0);
  const [target,setTarget]=useState("");
  const [msg,setMsg]=useState("");
  const won = (x) => (x||0).toLocaleString("ko-KR") + "원";
  const load = () => {
    if(!email) return;
    fetch("/api/alerts?email="+encodeURIComponent(email), {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setOptIn(d.optIn); }).catch(()=>{});
    fetch("/api/family?email="+encodeURIComponent(email), {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setFamily(d); }).catch(()=>{});
    fetch("/api/points?email="+encodeURIComponent(email), {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setTickets(d.tickets||0); }).catch(()=>{});
  };
  useEffect(load,[email]);
  const post = async (url, body) => {
    try{
      const r = await fetch(url, {method:"POST", headers: memberHeaders(), body: JSON.stringify({email, ...body})});
      const d = await r.json();
      return {ok: r.ok && d.ok, data: d};
    }catch(e){ return {ok:false, data:{error:"네트워크 오류가 발생했습니다"}}; }
  };
  const toggleAlert = async () => {
    const r = await post("/api/alerts", {optIn: !optIn});
    if(r.ok){ setOptIn(r.data.optIn); setMsg(r.data.optIn ? "금리 변화 알림을 켰어요" : "금리 변화 알림을 껐어요"); }
    else setMsg(r.data.error || "처리하지 못했습니다");
  };
  const invite = async () => {
    const t = target.trim();
    if(!t) return;
    const r = await post("/api/family", {action:"invite", target: t});
    setMsg(r.data.message || r.data.error || ""); if(r.ok){ setTarget(""); load(); }
  };
  const familyAction = async (action, id) => {
    const r = await post("/api/family", {action, id});
    if(!r.ok) setMsg(r.data.error || "처리하지 못했습니다"); else load();
  };
  const useTicket = async () => {
    const r = await post("/api/tickets/use", {});
    if(r.ok){ setTickets(r.data.tickets); setMsg("열람권을 사용했어요. 30일 동안 전체 항목을 볼 수 있어요."); }
    else setMsg(r.data.error || "사용하지 못했습니다");
  };
  const members = family?.members || [];
  return <div className="mt-6 space-y-4">
    {msg && <div className="text-[12px] font-bold bg-black/5 rounded-xl px-4 py-3">{msg}</div>}
    <div className="border rounded-2xl p-5 space-y-2">
      <div className="flex justify-between items-center"><div className="font-black text-[14px]">금리 변화 알림 (무료)</div><button onClick={toggleAlert} className={"text-[12px] font-bold rounded-full px-4 py-1.5 "+(optIn?"bg-[#3D2C00] text-white":"bg-black/5")}>{optIn?"켜짐":"꺼짐"}</button></div>
      <div className="text-[12px] text-black/70">주택담보·신용대출 최저 금리가 0.1%p 이상 바뀌면 이메일로 알려 드려요.</div>
    </div>
    <div className="border rounded-2xl p-5 space-y-3">
      <div className="font-black text-[14px]">가족 합산</div>
      <div className="text-[12px] text-black/70">가족이 서로 수락하면 최근 진단의 절감 가능 금액을 한 화면에 모아 봐요. 가입된 이메일로만 요청할 수 있어요.</div>
      <div className="flex gap-2">
        <input value={target} onChange={e=>setTarget(e.target.value)} placeholder="가족의 가입 이메일" className="flex-1 bg-white border rounded-xl px-3 py-2 text-[14px]"/>
        <button onClick={invite} className="bg-[#3D2C00] text-white rounded-full px-4 text-[12px] font-bold">요청</button>
      </div>
      {members.map(m=><div key={m.id} className="flex justify-between items-center bg-black/5 rounded-xl px-3 py-2 text-[12px]">
        <div><div className="font-bold">{m.name || "회원"} <span className="text-black/60">{m.email}</span></div>
          <div className="text-black/70">{m.status==="active" ? "합산 중 · "+won(m.total) : m.direction==="received" ? "수락 요청이 왔어요" : "상대의 수락을 기다리는 중"}</div></div>
        <div className="flex gap-1">
          {m.direction==="received" && m.status!=="active" && <button onClick={()=>familyAction("accept", m.id)} className="bg-[#3D2C00] text-white rounded-full px-3 py-1 font-bold">수락</button>}
          <button onClick={()=>familyAction("remove", m.id)} className="bg-black/10 rounded-full px-3 py-1 font-bold">끊기</button>
        </div>
      </div>)}
      {family && <div className="text-[14px] font-bold">가족 합산 절감 가능 금액: {won(family.familyTotal)}</div>}
    </div>
    <div className="border rounded-2xl p-5 space-y-2">
      <div className="flex justify-between items-center"><div className="font-black text-[14px]">열람권</div><div className="text-[12px] font-bold">보유 {tickets}장</div></div>
      <div className="text-[12px] text-black/70">열람권 1장으로 30일 동안 전체 항목과 체크리스트를 볼 수 있어요. 포인트를 쓰지 않아요.</div>
      <button onClick={useTicket} disabled={tickets<1} className="w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px] disabled:opacity-40">열람권 1장 사용</button>
      <button disabled className="w-full bg-black/5 text-black/60 rounded-full py-3 font-bold text-[14px]">열람권 패키지 구매 (결제 준비 중)</button>
    </div>
    <div id="feedback-box" className="border rounded-2xl p-5 space-y-3">
      <div className="font-black text-[14px]">문의·건의·버그 신고</div>
      <div className="text-[12px] text-black/70">운영팀이 확인하고 답변이 필요하면 가입 이메일로 연락드려요.</div>
      <div className="flex gap-2 flex-wrap">{["문의","건의","버그 신고","개선 요청"].map(c=><button key={c} onClick={()=>setFbCat(c)} className={"px-3 py-1.5 rounded-full text-[12px] font-bold border "+(fbCat===c?"bg-[#3D2C00] text-white":"bg-white")}>{c}</button>)}</div>
      <textarea value={fbBody} onChange={e=>setFbBody(e.target.value)} maxLength={1000} rows={4} placeholder="내용을 5자 이상 적어 주세요" className="w-full bg-white border rounded-xl px-3 py-2 text-[14px]"/>
      <div className="flex justify-between items-center">
        <div className="text-[12px] text-black/60">{fbBody.length}/1,000</div>
        <button disabled={fbBusy || fbBody.trim().length<5} onClick={submitFeedback} className="bg-[#3D2C00] text-white rounded-full px-5 py-2 text-[12px] font-bold disabled:opacity-40">보내기</button>
      </div>
      {fbMsg && <div className="text-[12px] font-bold">{fbMsg}</div>}
      {myFb.length>0 && <div className="pt-3 border-t space-y-2">
        <div className="font-black text-[14px]">내 문의 내역</div>
        {myFb.map(f=><div key={f.id} className="bg-black/5 rounded-xl p-3 text-[12px] space-y-1">
          <div className="font-bold">[{f.category}] <span className="text-black/60">{f.status==="done"?"답변 완료":"접수됨"}</span></div>
          <div className="whitespace-pre-wrap">{f.body}</div>
          {f.answer && <div className="mt-2 bg-white rounded-lg p-2 border-l-4 border-[#FFD23F] whitespace-pre-wrap"><b>답변</b><br/>{f.answer}</div>}
        </div>)}
      </div>}
    </div>
  </div>;
}

function AdminExtras(){
  const [holds,setHolds]=useState([]);
  const [fbList,setFbList]=useState([]);
  const loadFeedback = () => {
    fetch("/api/admin/feedback", {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setFbList(d.items||[]); }).catch(()=>{});
  };
  const [replyDraft,setReplyDraft]=useState({});
  const [replyMsg,setReplyMsg]=useState("");
  const sendAnswer = async (id) => {
    const text = (replyDraft[id] || "").trim();
    const r = await fetch("/api/admin/feedback", {method:"POST", headers: memberHeaders(), body: JSON.stringify({id, answer: text})});
    const d = await r.json();
    if(r.ok && d.ok){ setReplyMsg("답변을 보냈습니다. 회원에게 이메일로도 알려 드렸어요."); setReplyDraft(x=>({...x,[id]:""})); loadFeedback(); }
    else setReplyMsg(d.error || "답변을 보내지 못했습니다");
  };
  const toggleFb = async (id, status) => {
    await fetch("/api/admin/feedback", {method:"POST", headers: memberHeaders(), body: JSON.stringify({id, status})});
    loadFeedback();
  };
  const [email,setEmail]=useState("");
  const [count,setCount]=useState("1");
  const [msg,setMsg]=useState("");
  const load = () => {
    fetch("/api/admin/holds", {headers: memberHeaders()}).then(r=>r.json()).then(d=>{ if(d.ok) setHolds(d.holds||[]); }).catch(()=>{});
  };
  useEffect(()=>{ load(); loadFeedback(); },[]);
  const act = async (id, action) => {
    const r = await fetch("/api/admin/holds", {method:"POST", headers: memberHeaders(), body: JSON.stringify({id, action})});
    const d = await r.json();
    if(!r.ok || !d.ok) setMsg(d.error || "처리하지 못했습니다"); else { setMsg(action==="release"?"승인했습니다":"반려했습니다"); load(); }
  };
  const grant = async () => {
    const r = await fetch("/api/admin/tickets", {method:"POST", headers: memberHeaders(), body: JSON.stringify({email, count: Number(count)})});
    const d = await r.json();
    setMsg(r.ok && d.ok ? `열람권 지급 완료 (보유 ${d.tickets}장)` : (d.error || "지급하지 못했습니다"));
    if(r.ok && d.ok){ setEmail(""); }
  };
  return <div className="mt-4 border rounded-2xl p-4 space-y-3">
    <div className="font-black text-[14px]">추천 보상 보류 ({holds.length}건)</div>
    <div className="text-[12px] text-black/70">남용이 의심되어 적립이 멈춘 추천입니다. 확인 후 승인하면 대기 포인트로 바뀌고, 반려하면 적립되지 않아요.</div>
    {holds.length===0 && <div className="text-[12px] text-black/60">보류된 추천이 없습니다</div>}
    {holds.map(h=><div key={h.id} className="bg-black/5 rounded-xl p-3 text-[12px] space-y-1">
      <div className="font-bold">{h.email} · {h.amount.toLocaleString("ko-KR")}P ({h.reason==="referral_referrer"?"추천인":"추천받은 사람"})</div>
      <div className="text-black/70">사유: {h.hold_reason || "-"} · 상대 {h.ref_email}</div>
      <div className="flex gap-2 pt-1"><button onClick={()=>act(h.id,"release")} className="bg-[#3D2C00] text-white rounded-full px-3 py-1 font-bold">승인</button><button onClick={()=>act(h.id,"reject")} className="bg-black/10 rounded-full px-3 py-1 font-bold">반려</button></div>
    </div>)}
    <div className="pt-3 border-t space-y-2">
      <div className="font-black text-[14px]">접수된 문의 ({fbList.filter(x=>x.status==="open").length}건 미처리)</div>
      {fbList.length===0 && <div className="text-[12px] text-black/60">접수된 문의가 없습니다</div>}
      {replyMsg && <div className="text-[12px] font-bold">{replyMsg}</div>}
      {fbList.map(f=><div key={f.id} className={"rounded-xl p-3 text-[12px] space-y-1 "+(f.status==="done"?"bg-black/5 opacity-60":"bg-white border")}>
        <div className="font-bold">[{f.category}] {f.email}</div>
        <div className="whitespace-pre-wrap">{f.body}</div>
        {f.answer && <div className="bg-white rounded-lg p-2 border-l-4 border-[#FFD23F] whitespace-pre-wrap"><b>내 답변</b><br/>{f.answer}</div>}
        <textarea value={replyDraft[f.id]||""} onChange={e=>setReplyDraft(x=>({...x,[f.id]:e.target.value}))} rows={2} maxLength={2000} placeholder={f.answer?"답변을 다시 보내려면 새로 작성":"답변 내용을 입력"} className="w-full bg-white border rounded-lg px-2 py-1.5 text-[12px]"/>
        <div className="flex justify-between items-center pt-1"><span className="text-black/60">{new Date(f.created_at).toLocaleString("ko-KR")}</span>
          <div className="flex gap-1"><button disabled={!(replyDraft[f.id]||"").trim()} onClick={()=>sendAnswer(f.id)} className="bg-[#3D2C00] text-white rounded-full px-3 py-1 font-bold disabled:opacity-40">답변 보내기</button><button onClick={()=>toggleFb(f.id, f.status==="done"?"open":"done")} className="bg-black/10 rounded-full px-3 py-1 font-bold">{f.status==="done"?"미처리로":"처리 완료"}</button></div></div>
      </div>)}
    </div>
    <div className="pt-3 border-t space-y-2">
      <div className="font-black text-[14px]">열람권 지급</div>
      <div className="flex gap-2">
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="회원 이메일" className="flex-1 bg-white border rounded-xl px-3 py-2 text-[14px]"/>
        <input value={count} onChange={e=>setCount(e.target.value.replace(/\D/g,""))} inputMode="numeric" className="w-16 bg-white border rounded-xl px-2 py-2 text-[14px]"/>
        <button onClick={grant} className="bg-[#3D2C00] text-white rounded-full px-4 text-[12px] font-bold">지급</button>
      </div>
    </div>
    {msg && <div className="text-[12px] font-bold">{msg}</div>}
  </div>;
}

// 연말 세액공제 체크 (연금저축 + IRP). 세율·한도는 2026년 기준 예시이며 세법 개정에 따라 달라질 수 있음.
const PENSION_LIMIT = 6000000; // 연금저축 공제 한도
const PENSION_IRP_LIMIT = 9000000; // 연금저축 + IRP 합산 공제 한도
function YearEndTaxCard(){
  const [pension,setPension]=useState("");
  const [irp,setIrp]=useState("");
  const [salary,setSalary]=useState("");
  const num = (v) => Number(String(v).replace(/[^0-9]/g,"")) || 0;
  const won = (x) => x.toLocaleString("ko-KR") + "원";
  const now = new Date();
  const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
  const dday = Math.max(0, Math.ceil((yearEnd - now) / 86400000));
  const p = Math.min(num(pension), PENSION_LIMIT);
  const total = Math.min(p + num(irp), PENSION_IRP_LIMIT);
  const s = num(salary);
  const rate = s === 0 ? 0 : (s <= 55000000 ? 0.165 : 0.132);
  const deduction = Math.round(total * rate);
  const room = PENSION_IRP_LIMIT - total;
  const roomBenefit = Math.round(room * rate);
  // 입력하는 순간 숫자만 남기고 천단위 콤마를 붙인다
  const comma = (raw) => { const d = String(raw).replace(/[^0-9]/g,""); return d ? Number(d).toLocaleString("ko-KR") : ""; };
  const input = (v, set, ph) => <input value={v} onChange={e=>set(comma(e.target.value))} inputMode="numeric" placeholder={ph} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px]"/>;
  return <div className="mt-4 border rounded-[24px] p-5 space-y-3">
    <div className="flex justify-between items-center"><div className="font-black text-[18px]">연말 세액공제 체크</div><div className="text-[12px] font-bold bg-[#3D2C00] text-white px-3 py-1 text-[12px] rounded-full">연말까지 D-{dday}</div></div>
    <div><div className="text-[14px] font-bold text-black/80 mb-1.5">올해 연금저축 납입액 (한도 600만원)</div>{input(pension, setPension, "예: 3000000")}</div>
    <div><div className="text-[14px] font-bold text-black/80 mb-1.5">올해 IRP 납입액 (합산 한도 900만원)</div>{input(irp, setIrp, "예: 0")}</div>
    <div><div className="text-[14px] font-bold text-black/80 mb-1.5">연간 총급여 (세율 구간 확인용)</div>{input(salary, setSalary, "예: 50000000")}</div>
    {s > 0 && <div className="bg-black/5 rounded-2xl p-4 space-y-1">
      <div className="text-[16px]">올해 공제 대상 <b>{won(total)}</b> · 예상 세액공제 <b>{won(deduction)}</b> ({rate===0.165?"16.5%":"13.2%"} 적용)</div>
      {room > 0 ? <div className="text-[14px] text-black/70">남은 한도 {won(room)}을 12월 31일 전에 채우면 약 <b>{won(roomBenefit)}</b> 더 돌려받을 수 있어요.</div>
        : <div className="text-[14px] text-black/70">올해 한도를 모두 채웠어요.</div>}
    </div>}
    <div className="text-[12px] text-black/70 leading-relaxed">참고용 계산으로 실제 공제는 연말정산/납입 증명서 기준이며, 세율/한도는 세법 따라 바뀔 수 있음</div>
  </div>;
}

export default function Page(){
  const [tab,setTab]=useState("home");
  const [showHomeGuide,setShowHomeGuide]=useState(false);
  const [homeOs,setHomeOs]=useState("ios");
  useEffect(()=>{
    try{
      const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
      const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const dismissed = localStorage.getItem("fixcut_home_guide_dismissed") === "1";
      setHomeOs(/Android/i.test(navigator.userAgent) ? "android" : "ios");
      if(mobile && !standalone && !dismissed) setShowHomeGuide(true);
    }catch(e){}
  },[]);
  const dismissHomeGuide=()=>{
    try{ localStorage.setItem("fixcut_home_guide_dismissed","1"); }catch(e){}
    setShowHomeGuide(false);
  };
  const [auth,setAuth]=useState(null);
  const [showAuth,setShowAuth]=useState(null);
  const [authForm,setAuthForm]=useState({name:"",phone:"",email:"",password:"",referralCode:"",agree:false});
  const [step,setStep]=useState(1);
  const [form,setForm]=useState({
    name:"", carrier:"KT", phoneFee:"69,000", dataUsage:"11",
    ott:{netflix:false,youtube:false,disney:false,wavve:false,tving:false},
    ottAction:{netflix:"keep",youtube:"keep",disney:"keep",wavve:"keep",tving:"keep"},
    loans:[{institution:"", amount:"30,000,000", rate:"4.8"}], deposits:[], pensions:[]
  });
  const [result,setResult]=useState(null);
  const [savedInputs,setSavedInputs]=useState(null);
  const [savedTotal,setSavedTotal]=useState(null);
  const [changeInfo,setChangeInfo]=useState(null);
  const [showDetail,setShowDetail]=useState(false);
  const [adminData,setAdminData]=useState({users:[],savings:[],referrals:[]});
  const [otpInfo,setOtpInfo]=useState({enabled:false});
  const [otpNeeded,setOtpNeeded]=useState(false);
  const [otpSetup,setOtpSetup]=useState(null);
  const [otpCode,setOtpCode]=useState("");
  const [otpMsg,setOtpMsg]=useState("");
  const [editMode,setEditMode]=useState(false);
  const [rateInfo,setRateInfo]=useState(null);
  const [busiInfo,setBusiInfo]=useState(null);
  const [creditInfo,setCreditInfo]=useState(null);
  const [jeonseInfo,setJeonseInfo]=useState(null);
  const [pensionInfo,setPensionInfo]=useState(null);
  const [showRef,setShowRef]=useState(false);
  const [showLoanRef,setShowLoanRef]=useState(false);
  const [forcePw,setForcePw]=useState(null);
  const [rp,setRp]=useState({name:"",phone:"",result:null});
  const [savingInfo,setSavingInfo]=useState({deposit:null,savings:null});
  const [verifyCode,setVerifyCode]=useState("");
  const [resetStep,setResetStep]=useState(null);
  const [resetEmail,setResetEmail]=useState("");
  const [resetCode,setResetCode]=useState("");
  const [resetPw,setResetPw]=useState("");
  const [editForm,setEditForm]=useState({name:"",phone:"",email:"",password:"",newPassword:""});
  const [referralCode,setReferralCode]=useState("");
  const [myReferrals,setMyReferrals]=useState([]);
  const [copied,setCopied]=useState(false);

  
  useEffect(()=>{
    try{
      const s=localStorage.getItem("fixcut_auth");
      if(s){ 
        const u=JSON.parse(s);
        setAuth(u);
      }
      const saved=localStorage.getItem("fixcut_my_diagnoses");
      if(saved){ try{ setMyDiagnoses(JSON.parse(saved)); }catch(e){} }
    }catch(e){}
  },[]);

  useEffect(()=>{
    if(auth){
      setEditForm({name:auth.name||"", phone:auth.phone||"", email:auth.email||"", password:"", newPassword:""});
    }
  }, [auth]);
  useEffect(()=>{
    if(referralCode && auth){
      fetch("/api/referral?code="+referralCode).then(r=>r.json()).then(d=>setMyReferrals(Array(d.count||0).fill(0))).catch(()=>{});
    }
  },[referralCode, auth]);

  useEffect(()=>{
    try{
      const s=localStorage.getItem("fixcut_auth");
      if(!s) return;
      const saved=JSON.parse(s);
      if(!saved.email) return;
      fetch("/api/auth/me", {headers: {"X-User-Email": saved.email, ...(localStorage.getItem("fixcut_token") ? {Authorization: "Bearer "+localStorage.getItem("fixcut_token")} : {})}})
        .then(r=>r.json())
        .then(d=>{
          if(!d.ok||!d.user||d.mock) return;
          const fresh={name:d.user.name, phone:d.user.phone, email:d.user.email, verified:d.user.verified===true};
          localStorage.setItem("fixcut_auth", JSON.stringify(fresh));
          setAuth(fresh);
          setEditForm(prev=>({...prev, name:fresh.name, phone:fresh.phone, email:fresh.email}));
        })
        .catch(()=>{});
    }catch(e){}
  },[]);

  // 로그인한 회원의 이름을 진단 폼에 자동으로 채운다 (입력값이 있으면 유지)
  useEffect(()=>{
    if(auth?.name){
      setForm(prev => prev.name ? prev : {...prev, name: auth.name});
    }
  }, [auth]);

  // 진단 입력값, 결과, 현재 탭을 브라우저에 저장해 새로고침해도 유지한다
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>{
    try{
      const f=localStorage.getItem("fixcut_diag_form");
      if(f) setForm(JSON.parse(f));
      const r=localStorage.getItem("fixcut_diag_result");
      if(r) setResult(JSON.parse(r));
      const st=localStorage.getItem("fixcut_diag_step");
      if(st) setStep(Number(st));
      const t=localStorage.getItem("fixcut_tab");
      if(t && t!=="admin") setTab(t);
    }catch(e){}
    setHydrated(true);
  },[]);
  useEffect(()=>{
    if(!hydrated) return;
    try{
      localStorage.setItem("fixcut_diag_form", JSON.stringify(form));
      localStorage.setItem("fixcut_diag_step", String(step));
      if(tab!=="admin") localStorage.setItem("fixcut_tab", tab);
      if(result) localStorage.setItem("fixcut_diag_result", JSON.stringify(result));
      else localStorage.removeItem("fixcut_diag_result");
    }catch(e){}
  },[hydrated, form, step, tab, result]);

  // 로그인 토큰 헤더 (기록 저장/조회용)
  const authHeaders = () => {
    try{
      const t = localStorage.getItem("fixcut_token");
      const a = JSON.parse(localStorage.getItem("fixcut_auth") || "null");
      const h = {};
      if(t) h.Authorization = "Bearer " + t;
      if(a?.email) h["X-User-Email"] = a.email;
      const o = localStorage.getItem("fixcut_otp");
      if(o) h["X-Admin-Otp"] = o;
      return h;
    }catch(e){ return {}; }
  };
  const [myRecords,setMyRecords]=useState([]);
  useEffect(()=>{
    if(tab!=="records" || !auth?.email) return;
    fetch("/api/my-diagnoses?email="+encodeURIComponent(auth.email), {headers: authHeaders()})
      .then(async r=>{ const d = await r.json().catch(()=>({})); if(r.status===401){ setMyRecords(null); return; } setMyRecords(d.ok ? (d.savings||[]) : "error"); })
      .catch(()=>setMyRecords("error"));
  },[tab, auth]);

  // 절감 탭을 열었는데 이 브라우저에 결과가 없으면, DB의 최근 진단 기록을 불러온다
  useEffect(()=>{
    if(tab!=="saving" || !auth?.email || result) return;
    fetch("/api/my-diagnoses?email="+encodeURIComponent(auth.email), {headers: authHeaders()})
      .then(r=>r.json())
      .then(d=>{
        const latest = d.ok && d.savings && d.savings[0];
        if(!latest) return;
        setResult({total: latest.total, details: latest.details || []});
        setSavedTotal(latest.total ?? null); setChangeInfo(null);
        const inp = latest.inputs;
        if(inp && inp.carrier){
          const snap={
            carrier: inp.carrier,
            phoneFee: inp.phoneFee || "69,000",
            dataUsage: inp.dataUsage || "11",
            ott: inp.ott || {netflix:false,youtube:false,disney:false,wavve:false,tving:false},
            ottAction: inp.ottAction || {netflix:"keep",youtube:"keep",disney:"keep",wavve:"keep",tving:"keep"},
            loans: (inp.loans && inp.loans.length) ? inp.loans : [{institution:"", amount:"30,000,000", rate:"4.8"}],
            deposits: inp.deposits || [],
            pensions: inp.pensions || []
          };
          setForm(prev=>({...prev, ...snap}));
          setSavedInputs(snap);
        }
      })
      .catch(()=>{});
  },[tab, auth, result]);

  // 포인트, 추천 코드, 추천 현황을 서버에서 불러온다
  const [points,setPoints]=useState({code:"",balance:0,pending:0,items:[],referrals:[],unlocked:false});
  const [unlockErr,setUnlockErr]=useState("");
  const [leadConsent,setLeadConsent]=useState(false);
  const [leadMsg,setLeadMsg]=useState("");
  const [leadBusy,setLeadBusy]=useState(false);
  useEffect(()=>{
    if(!auth?.email){ setPoints({code:"",balance:0,pending:0,items:[],referrals:[]}); return; }
    fetch("/api/points?email="+encodeURIComponent(auth.email), {headers: authHeaders()})
      .then(r=>r.json())
      .then(d=>{
        if(!d.ok) return;
        setPoints({unlocked:d.unlocked||false, code:d.code||"", balance:d.balance||0, pending:d.pending||0, items:d.items||[], referrals:d.referrals||[]});
        if(d.code) setReferralCode(d.code);
      })
      .catch(()=>{});
  },[auth, tab]);

  // 관리자 여부는 서버(DB의 is_admin)가 판단한다
  const [isAdminUser,setIsAdminUser]=useState(false);
  useEffect(()=>{
    if(!auth){ setIsAdminUser(false); return; }
    fetch("/api/admin/check", {headers: authHeaders()})
      .then(r=>r.json())
      .then(d=>setIsAdminUser(d.isAdmin===true))
      .catch(()=>setIsAdminUser(false));
  },[auth]);
  const isAdmin = isAdminUser;
  const canSeeFull = isAdmin || PAID_UNLOCK || points.unlocked;
  const focusEdit = () => setTimeout(() => {
    const el = typeof document !== "undefined" ? document.getElementById("edit-profile") : null;
    if(el) el.scrollIntoView({behavior:"smooth", block:"start"});
  }, 60);
  const submitLead = async () => {
    setLeadMsg(""); setLeadBusy(true);
    try{
      const r=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({email:auth.email, consent:leadConsent, loans:form.loans.map(l=>({kind:l.kind, amount:parseNumber(l.amount), rate:parseFloat(l.rate)}))})});
      const d=await r.json().catch(()=>({}));
      setLeadMsg(d.ok ? d.message : (d.error||"신청하지 못했습니다"));
    }catch(e){ setLeadMsg("네트워크 오류입니다. 다시 시도해 주세요"); }
    setLeadBusy(false);
  };
  const unlockWithPoints = async () => {
    setUnlockErr("");
    try{
      const r=await fetch("/api/points/unlock",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({email:auth.email})});
      const data=await r.json();
      if(!r.ok || !data.ok){ setUnlockErr(data.error||"열람에 실패했어요. 다시 시도해 주세요"); return; }
      setPoints(p=>({...p, unlocked:true, balance:data.balance}));
    }catch(e){ setUnlockErr("네트워크 오류입니다. 다시 시도해 주세요"); }
  };

  const [partners,setPartners]=useState([]);
  const loadPartners = async () => {
    try{ const r=await fetch("/api/admin/partners",{headers:authHeaders()}); const d=await r.json(); if(r.ok && d.ok) setPartners(d.partners||[]); }catch(e){}
  };
  const changePartner = async (pt, patch) => {
    try{
      const r=await fetch("/api/admin/partners",{method:"PATCH",headers:{...authHeaders(),"Content-Type":"application/json"},body:JSON.stringify({id:pt.id,...patch})});
      const d=await r.json().catch(()=>({}));
      if(!r.ok || !d.ok){ alert(d.error||"변경하지 못했습니다"); return; }
      loadPartners();
    }catch(e){ alert("네트워크 오류입니다"); }
  };
  const editPrice = (pt) => {
    const v = window.prompt("새 리드 단가(원)", String(pt.unit_price));
    if(v===null) return;
    const n = Number(String(v).replace(/[^0-9]/g,""));
    if(!v.trim() || Number.isNaN(n)) { alert("숫자로 입력해 주세요"); return; }
    changePartner(pt, {unitPrice:n});
  };

  const loadAdmin = () => {
    loadPartners();
    let hasOtp = false; try{ hasOtp = !!localStorage.getItem("fixcut_otp"); }catch(e){}
    fetch("/api/admin/otp", {headers: authHeaders()}).then(r=>r.json()).then(d=>{ setOtpInfo({enabled: d.enabled===true}); if(d.enabled && !hasOtp) setOtpNeeded(true); }).catch(()=>{});
    fetch("/api/admin/list", {headers: authHeaders()}).then(r=>{ if(r.status===403){ setOtpNeeded(true); return {}; } return r.json(); }).then(d=>setAdminData(prev=>({...prev, ...d}))).catch(()=>{});
    fetch("/api/referral?all=1", {headers: authHeaders()}).then(r=>r.json()).then(d=>setAdminData(prev=>({...prev, referrals:d.referrals||[]}))).catch(()=>{});
  };

  const otpCall = async (body) => {
    setOtpMsg("");
    try{
      const r = await fetch("/api/admin/otp", {method:"POST", headers:{...authHeaders(), "Content-Type":"application/json"}, body: JSON.stringify(body)});
      const d = await r.json();
      if(!r.ok || !d.ok){ setOtpMsg(d.error || "처리하지 못했습니다"); return null; }
      return d;
    }catch(e){ setOtpMsg("네트워크 오류가 발생했습니다"); return null; }
  };
  const otpSetupStart = async () => {
    const d = await otpCall({action:"setup"});
    if(d) { setOtpSetup({secret:d.secret, uri:d.uri}); setOtpCode(""); }
  };
  const otpEnable = async () => {
    const d = await otpCall({action:"enable", code: otpCode});
    if(d){ try{ localStorage.setItem("fixcut_otp", d.otpToken); }catch(e){} setOtpSetup(null); setOtpCode(""); setOtpInfo({enabled:true}); setOtpMsg("2단계 인증이 켜졌습니다"); }
  };
  const otpVerify = async () => {
    const d = await otpCall({action:"verify", code: otpCode});
    if(d){ try{ localStorage.setItem("fixcut_otp", d.otpToken); }catch(e){} setOtpCode(""); setOtpNeeded(false); loadAdmin(); }
  };
  const otpDisable = async () => {
    if(!window.confirm("2단계 인증을 끌까요? 인증 앱의 현재 코드가 필요합니다.")) return;
    const d = await otpCall({action:"disable", code: otpCode});
    if(d){ try{ localStorage.removeItem("fixcut_otp"); }catch(e){} setOtpCode(""); setOtpInfo({enabled:false}); setOtpMsg("2단계 인증을 껐습니다"); }
  };

  const handleUpdate = async () => {
    const name = editForm.name.trim();
    const phone = editForm.phone.trim();
    const email = editForm.email.trim().toLowerCase();
    if(!name || !phone || !email){
      alert("이름, 핸드폰, 이메일은 필수입니다");
      return;
    }
    if(!editForm.password){
      alert("정보를 수정하려면 현재 비밀번호를 입력해 주세요");
      return;
    }
    try{
      const res = await fetch("/api/auth/update", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({oldEmail:auth.email, currentPassword:editForm.password, name, phone, email, newPassword:editForm.newPassword})});
      const data = await res.json().catch(()=>({}));
      if(!res.ok || !data.ok){
        alert("정보 변경 실패: "+(data.error||"다시 시도해 주세요"));
        return;
      }
      if(data.token) localStorage.setItem("fixcut_token", data.token);
    }catch(e){
      alert("네트워크 오류로 저장하지 못했습니다");
      return;
    }
    const newAuth = {name, phone, email};
    localStorage.setItem("fixcut_auth", JSON.stringify(newAuth));
    setAuth(newAuth);
    setEditForm({name, phone, email, password:"", newPassword:""});
    alert("정보가 변경되었습니다");
    setEditMode(false);
  };

  // 회원가입/로그인: 서버 응답을 확인한 뒤, 서버가 돌려준 회원 정보를 저장한다.
  const submitAuth = async () => {
    const isSignup = showAuth === "signup";
    if(isSignup && (!authForm.name.trim() || !authForm.phone.trim() || !authForm.email.trim() || !authForm.password)){
      alert("모두 입력해 주세요");
      return;
    }
    if(!isSignup && (!authForm.email.trim() || !authForm.password)){
      alert("이메일과 비밀번호를 입력해 주세요");
      return;
    }
    if(isSignup && !authForm.agree){
      alert("필수 약관에 동의해 주세요");
      return;
    }
    const incomingRef = localStorage.getItem("fixcut_incoming_ref") || authForm.referralCode;
    const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
    const body = isSignup
      ? {name:authForm.name.trim(), phone:authForm.phone.trim(), email:authForm.email.trim(), password:authForm.password, referralCode:incomingRef||"", agreeTerms:authForm.agree===true}
      : {email:authForm.email.trim(), password:authForm.password};
    let data;
    try{
      const res = await fetch(endpoint, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body)});
      data = await res.json().catch(()=>({}));
      if(!res.ok || !data.ok){
        alert(isSignup ? "회원가입 실패: "+(data.error||"다시 시도해 주세요") : (res.status===403 ? data.error : "이메일 또는 비밀번호가 올바르지 않습니다"));
        return;
      }
    }catch(e){
      alert("네트워크 오류입니다. 다시 시도해 주세요");
      return;
    }
    // DB가 설정되지 않은 환경(mock)의 응답은 저장하지 않고, 입력값을 사용한다
    if(data.token) localStorage.setItem("fixcut_token", data.token);
    const srv = data.mock ? null : data.user;
    const user = {
      name: srv?.name ?? (isSignup ? authForm.name.trim() : authForm.email.trim().split("@")[0]),
      phone: srv?.phone ?? authForm.phone.trim(),
      email: srv?.email ?? authForm.email.trim().toLowerCase(),
      verified: srv?.verified === true,
    };
    localStorage.setItem("fixcut_auth", JSON.stringify(user));
    // 추천 코드는 서버가 발급한 값을 사용한다
    setReferralCode(data.referral_code || "");
    if(isSignup){ localStorage.removeItem("fixcut_incoming_ref"); }
    setAuth(user);
    setEditForm({name:user.name, phone:user.phone, email:user.email, password:"", newPassword:""});
    setShowAuth(null);
    if(data.mustChange) setForcePw({tempPw:"", newPw:"", newPw2:""});
  };

  const snapInputs=(f)=>({carrier:f.carrier, phoneFee:f.phoneFee, dataUsage:f.dataUsage, ott:f.ott, ottAction:f.ottAction, loans:f.loans, deposits:f.deposits, pensions:f.pensions});
  const chgBadge=(keys)=> (savedInputs && keys.some(k=>JSON.stringify(form[k])!==JSON.stringify(savedInputs[k]))) ? <span className="ml-2 align-middle text-[12px] font-black text-white bg-[#7c3aed] px-2 py-0.5 rounded-full">변경됨</span> : null;
  // 이전 진단과 항목별로 무엇이 바뀌었는지 (통신·OTT·대출·예금·연금)
  const diffInputs = (prev, cur) => {
    const labels = {carrier:"통신사", phoneFee:"통신 요금", dataUsage:"데이터 사용량", ott:"OTT 구독", loans:"대출", deposits:"예금", pensions:"연금"};
    const show = (v) => Array.isArray(v) ? (v.length ? v.length + "건" : "없음") : (v === null || v === undefined || v === "") ? "없음" : (/^\d+$/.test(String(v)) ? formatComma(Number(v)) + "원" : String(v));
    const out = [];
    for(const k of Object.keys(labels)){
      if(JSON.stringify(prev?.[k]) === JSON.stringify(cur?.[k])) continue;
      out.push({label: labels[k], text: show(prev?.[k]) + " → " + show(cur?.[k])});
    }
    return out;
  };
  const saveDiagnosis = async (r) => {
    setChangeInfo({from: savedTotal, to: r.total, items: savedInputs ? diffInputs(savedInputs, snapInputs(form)) : []});
    setSavedTotal(r.total);
    setSavedInputs(snapInputs(form));
    // 비회원 진단 기록은 저장하지 않는다 (계산 결과만 화면에 보여준다)
    if(!auth) return;
    try{
      const res = await fetch("/api/save",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({name:form.name,phone:auth?.phone||"",email:auth?.email||"",total:r.total,details:r.details,inputs:{carrier:form.carrier,phoneFee:form.phoneFee,dataUsage:form.dataUsage,ott:form.ott,ottAction:form.ottAction,loans:form.loans,deposits:form.deposits,pensions:form.pensions}})});
      const d = await res.json().catch(()=>({}));
      if(!res.ok){ alert(d.error || "진단 기록을 저장하지 못했습니다"); return; }
    }catch(e){ alert("네트워크 오류로 진단 기록을 저장하지 못했습니다"); }
  };
  // 신용점수 -> 금감원 공시 구간 (900 초과, 801~900, 701~800, 601~700, 501~600, 401~500, 301~400, 300 이하)
  // 기록 시각을 한국 시간(KST)으로 표시 (DB 값이 시간대 표시 없이 오면 UTC로 본다)
  const fmtKst=v=>{
    if(!v) return "";
    const str = String(v);
    const d = v instanceof Date ? v : new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(str) ? str : str.replace(" ","T")+"Z");
    if(isNaN(d)) return str.slice(0,16);
    return new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(d);
  };
  const depInstList=(k)=> k==="savings" ? (savingInfo.savings?.companies||[]) : k==="deposit" ? (savingInfo.deposit?.companies||[]) : [...new Set([...(savingInfo.deposit?.companies||[]),...(savingInfo.savings?.companies||[])])].sort((a,b)=>a.localeCompare(b,"ko"));
  const penInstList=(k)=> k==="savings" ? (pensionInfo?.savings?.companies||[]) : k==="irp_safe" ? (pensionInfo?.retirement?.companies?.["예금성 원리금보장"]||[]) : k==="irp_risky" ? (pensionInfo?.retirement?.companies?.["원리금비보장"]||[]) : [];
  const sumGain=(arr,isGain)=>(arr||[]).filter(d=>!!d.gain===isGain).reduce((a,d)=>a+(d.save||0),0);
  const profitBox=(save,gain,dark,hideTotal)=>{
    const tot=save+gain;
    const wrap=dark?"bg-[#3D2C00] text-white":"bg-gray-50 text-black";
    const sub=dark?"text-white/60":"text-black/70";
    const row=(label,v,big)=><div className="flex justify-between items-baseline gap-2"><span className={"text-[14px] "+sub}>{label}</span><span className={"font-black whitespace-nowrap "+(big?"text-[18px]":"text-[14px]")}>{formatComma(v)}원<span className={"text-[12px] font-bold ml-1 "+sub}>(연 {formatComma(v*12)}원)</span></span></div>;
    return <div className={"rounded-2xl p-4 space-y-1.5 "+wrap}>{row("절감 총액 (월)",save,false)}{row("수익 총액 (월)",gain,false)}{!hideTotal && <div className={"border-t pt-2 mt-1 "+(dark?"border-white/20":"border-black/10")}>{row("전체 수익 (월)",tot,true)}</div>}<div className={"text-[12px] "+sub}>연 금액은 현재 조건이 1년 유지된다고 가정한 추정치입니다.</div></div>;
  };
  const instField=(item, options, patch)=>{
    const isCustom=!!item.instCustom;
    const val=isCustom?"__custom__":(item.institution||"");
    return <>
      <select value={val} onChange={e=>{const v=e.target.value; if(v==="__custom__") patch({instCustom:true, institution:""}); else patch({instCustom:false, institution:v});}} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[14px] font-bold"><option value="">기관 선택</option>{options.map(c=><option key={c} value={c}>{c}</option>)}<option value="__custom__">직접 입력</option></select>
      {isCustom && <input value={item.institution||""} onChange={e=>patch({institution:e.target.value})} placeholder="기관명 직접 입력" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[14px] font-bold"/>}
    </>;
  };
  const submitForcePw = async () => {
    if(!forcePw.tempPw || !forcePw.newPw){ alert("임시 비밀번호와 새 비밀번호를 입력해 주세요"); return; }
    if(forcePw.newPw !== forcePw.newPw2){ alert("새 비밀번호가 서로 다릅니다"); return; }
    try{
      const res = await fetch("/api/auth/update", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({oldEmail:auth.email, currentPassword:forcePw.tempPw, name:auth.name, phone:auth.phone, email:auth.email, newPassword:forcePw.newPw})});
      const data = await res.json().catch(()=>({}));
      if(!res.ok || !data.ok){ alert(data.error || "변경하지 못했습니다. 다시 시도해 주세요"); return; }
      if(data.token) localStorage.setItem("fixcut_token", data.token);
      setForcePw(null);
      alert("새 비밀번호로 변경되었습니다");
    }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
  };

  const resetMemberPw = async () => {
    if(!rp.name.trim() || !rp.phone.trim()){ alert("회원 이름과 휴대폰 번호를 입력해 주세요"); return; }
    if(!confirm("회원 본인 확인(이름·휴대폰)이 끝났습니까? 임시 비밀번호를 회원 이메일로 보냅니다.")) return;
    try{
      const res = await fetch("/api/admin/users/reset-password", {method:"POST", headers:{...authHeaders(), "Content-Type":"application/json"}, body:JSON.stringify({name:rp.name.trim(), phone:rp.phone.trim()})});
      const data = await res.json().catch(()=>({}));
      if(!res.ok || !data.ok){ alert(data.error || "발급하지 못했습니다"); return; }
      setRp({name:"", phone:"", result:{email:data.email}});
    }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
  };

  const CAT_ORDER=["통신","OTT","담보","신용","전세","대출","예금","적금","연금","기타"];
  const catOf=d=>d.cat || (String(d.title).includes("알뜰폰")?"통신":(String(d.title).includes("해지")?"OTT":(String(d.title).includes("대환")?"대출":"기타")));
  const sortDetails=arr=>[...arr].sort((a,b)=>CAT_ORDER.indexOf(catOf(a))-CAT_ORDER.indexOf(catOf(b)));
  const creditBand=s=>{ const n=Number(s); if(!(n>=0)) return null; if(n>900) return "1"; if(n>=801) return "4"; if(n>=701) return "5"; if(n>=601) return "6"; if(n>=501) return "10"; if(n>=401) return "11"; if(n>=301) return "12"; return "13"; };
  const benchTextOf=(m,c,j)=>"주택담보 "+(m? m.benchmarkRate+"%" : "3.2%(고정값)")+", 신용 "+(c&&c.byCb? "신용점수·CB 구간별 금감원 공시 값" : "3.2%(고정값)")+", 전세 "+(j? j.benchmarkRate+"%" : "3.2%(고정값)")+" (상품별 평균금리 최저값)";
  const calc=(bench)=>{
    const bm = bench || {};
    const pick = k => (typeof bm[k] === "number" && bm[k] > 0) ? bm[k] : 3.2;
    let t=0; let d=[]; const cmp=[];
    const phoneFeeNum = parseNumber(form.phoneFee);
    const dataUsageNum = parseNumber(form.dataUsage);

    if(form.carrier!=="알뜰폰" && phoneFeeNum>30000){
      const tar=dataUsageNum<=15?19900:29700;
      const sv=phoneFeeNum-tar;
      if(sv>0){t+=sv; d.push({title:`${form.carrier} ${formatComma(phoneFeeNum)}원 → 알뜰폰 ${formatComma(tar)}원`,save:sv, desc:`데이터 ${dataUsageNum}GB 기준`, cat:"통신"});}
    }
    const fees={netflix:17000,youtube:14900,disney:9900,wavve:13900,tving:13900};
    const feeNames={netflix:"넷플릭스",youtube:"유튜브 프리미엄",disney:"디즈니+",wavve:"웨이브",tving:"티빙"};
    Object.keys(form.ott).forEach(k=>{
      if(!form.ott[k]) return;
      const act=(form.ottAction||{})[k]||"keep";
      const fee=fees[k];
      let to=null, label=null;
      if(act==="cancel"){ to=0; label="해지"; }
      else if(act!=="keep" && OTT_OPTIONS[k]?.[act]){ to=OTT_OPTIONS[k][act].to; label=OTT_OPTIONS[k][act].label; }
      if(to===null) return;
      const sv=fee-to;
      if(sv>0){ t+=sv; d.push({title:`${feeNames[k]} ${label}`, save:sv, desc:`월 ${formatComma(fee)}원 → ${formatComma(to)}원`, cat:"OTT"}); }
    });
    form.loans.forEach((loan, idx)=>{
      const amt = parseNumber(loan.amount);
      const rate = parseFloat(loan.rate) || 0;
      const B = loan.kind==="mortgage" ? pick("mortgage") : loan.kind==="credit" ? ((bm.creditByCb?.[loan.cb] || bm.creditByCb?.ALL)?.[creditBand(loan.score)]?.rate ?? 3.2) : loan.kind==="jeonse" ? pick("jeonse") : loan.kind==="business" ? pick("business") : 3.2;
      const bandInfo = loan.kind==="credit" ? (bm.creditByCb?.[loan.cb] || bm.creditByCb?.ALL)?.[creditBand(loan.score)] : null;
      const refText = loan.kind==="mortgage" ? bm.mortgageProduct : loan.kind==="credit" ? (bandInfo ? (bandInfo.company+" "+bandInfo.product).trim() : "") : loan.kind==="jeonse" ? bm.jeonseProduct : loan.kind==="business" ? bm.businessProduct : "";
      if(rate>0 && refText){
        cmp.push({kind:({mortgage:"담보",credit:"신용",jeonse:"전세",business:"사업자"})[loan.kind], rate, B, text:refText, institution:loan.institution||"",
          special: loan.kind==="jeonse" && bm.jeonseSpecialRate ? "청년·신혼 등 자격 상품 "+bm.jeonseSpecialRate+"% (자격 확인 필요)" : ""});
      }
      if(amt>=1000000 && rate>B){
        const ms=Math.round(amt*(rate-B)/100/12);
        if(ms>0){t+=ms; d.push({title:`${loan.institution||"대출"+(idx+1)} ${rate}% → ${B}% 대환`,save:ms, cat:({mortgage:"담보",credit:"신용",jeonse:"전세",business:"사업자"})[loan.kind]||"대출", desc:`${loan.institution||"대출"} ${formatComma(amt)}원 기준${refText ? " · 갈아탈 상품: "+refText+" "+B+"%"+(loan.kind==="jeonse" && bm.jeonseType ? " ("+bm.jeonseType+")" : "") : ""}${loan.kind==="jeonse" && bm.jeonseSpecialRate ? " · 청년·신혼 등 자격 상품 "+bm.jeonseSpecialRate+"% (자격 확인 필요)" : ""}`});}
      }
    });
    (form.deposits || []).forEach((dep) => {
      const isDep = dep.kind === "deposit";
      if(!dep.kind) return;
      const amt = parseNumber(dep.amount);
      const cur = parseFloat(dep.rate) || 0;
      const best = isDep ? bm.depositBest : bm.savingsBest;
      const bestName = isDep ? bm.depositBestProduct : bm.savingsBestProduct;
      if(!best || !amt || best <= cur) return;
      // 예금은 잔액 기준, 적금은 월 납입금 기준 (12개월 적금의 평균 적립 기간 약 6.5개월 가정)
      const months = isDep ? 1 : 6.5;
      const gain = Math.round(amt * months * (best - cur) / 100 / 12);
      if(gain > 0) d.push({title: `${dep.institution ? dep.institution+" " : ""}${isDep ? "정기예금" : "적금"} ${cur}% → 최고 ${best}%`, save: gain, gain: true, cat: isDep ? "예금" : "적금", desc: `${formatComma(amt)}원 기준 · 금감원 기본금리 1위: ${bestName}`});
    });
    (form.pensions || []).forEach((pen) => {
      if(!pen.kind) return;
      const amt = parseNumber(pen.amount);
      const cur = parseFloat(pen.rate) || 0;
      let best = null; let bestName = "";
      if(pen.kind === "savings"){ best = bm.pensionBest; bestName = bm.pensionBestName; }
      else { const k = pen.kind === "irp_safe" ? "예금성 원리금보장" : "원리금비보장"; best = bm.irpBest?.[k]?.rate; bestName = bm.irpBest?.[k]?.name || ""; }
      if(!best || !amt || best <= cur) return;
      const gain = Math.round(amt * (best - cur) / 100 / 12);
      const label = pen.kind === "savings" ? "연금저축" : "퇴직연금";
      if(gain > 0) d.push({title: `${pen.company ? pen.company+" " : ""}${label} ${cur}% → 최고 ${best}%`, save: gain, gain: true, cat: "연금", desc: `${formatComma(amt)}원 기준 · 5년 수익률 1위: ${bestName} (과거 수익률 기준)`});
    });
    return {total:t,details:d,compare:cmp};
  };

  useEffect(()=>{
    fetch("/api/rates?type=mortgage").then(r=>r.json()).then(d=>{ if(d.ok && d.summary) setRateInfo(d.summary); }).catch(()=>{});
    fetch("/api/rates?type=business").then(r=>r.json()).then(d=>{ if(d.ok && d.summary) setBusiInfo(d.summary); }).catch(()=>{});
  },[]);


  useEffect(()=>{
    fetch("/api/rates?type=credit").then(r=>r.json()).then(d=>{ if(d.ok && d.summary) setCreditInfo(d.summary); }).catch(()=>{});
  },[]);

  useEffect(()=>{
    ["deposit","savings"].forEach(t=>{
      fetch("/api/rates?type="+t).then(r=>r.json()).then(d=>{ if(d.ok && d.summary) setSavingInfo(prev=>({...prev,[t]:d.summary})); }).catch(()=>{});
    });
    fetch("/api/pension").then(r=>r.json()).then(d=>{ if(d.ok) setPensionInfo(d); }).catch(()=>{});
    fetch("/api/rates?type=jeonse").then(r=>r.json()).then(d=>{ if(d.ok && d.summary) setJeonseInfo(d.summary); }).catch(()=>{});
  },[]);

  const widthPercent = Math.min(100, (step / 6) * 100) + "%";
  const shareLink = typeof window !== "undefined" ? window.location.origin + "?ref=" + referralCode : "?ref=" + referralCode;

  const copyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(()=>setCopied(false),2000);
  };

  const shareKakao = async () => {
    // 휴대폰: 공유 시트로 카카오톡에 주소를 글자로 보냄 (대화창에서 링크로 눌림)
    if(navigator.share){
      try{
        await navigator.share({title:"Fixcut - 고정비 절감 진단", text:"친구 추천으로 함께 절감해요! 추천 코드: "+referralCode+"\n"+shareLink});
        return;
      }catch(e){
        if(e && e.name === "AbortError") return;
      }
    }
    // 그 외: 카카오 공유 카드
    try{
      const K = await loadKakao();
      K.Share.sendDefault({
        objectType: "feed",
        content: {
          title: "Fixcut - 고정비 절감 진단",
          description: "친구 추천으로 함께 절감해요! 추천 코드: " + referralCode + "\n" + shareLink.replace(/^https?:\/\//, ""),
          imageUrl: window.location.origin + "/icon-512.png",
          link: { mobileWebUrl: shareLink, webUrl: shareLink },
        },
        buttons: [{ title: "고정비 진단하기", link: { mobileWebUrl: shareLink, webUrl: shareLink } }],
      });
      return;
    }catch(e){
      console.error("kakao share", e);
    }
    copyLink();
    alert("링크가 복사되었습니다! 카톡에 붙여넣기 하세요");
  };

  return (
    <main className="min-h-screen bg-[#FFF9E6] pb-[96px] overflow-x-hidden">
      {showHomeGuide && <div className="fixed top-0 left-0 right-0 z-[60] bg-[#3D2C00] text-white px-5 py-4 shadow-lg">
        <div className="max-w-[480px] mx-auto flex items-start gap-3">
          <div className="flex-1">
            <div className="font-black text-[16px]">홈 화면에 추가하면 앱처럼 쓸 수 있어요</div>
            <div className="mt-1 text-[14px] text-white/85">{homeOs==="ios" ? "Safari 하단의 공유 버튼(□↑) → \"홈 화면에 추가\"" : "브라우저 메뉴(⋮) → \"홈 화면에 추가\""}</div>
          </div>
          <button onClick={dismissHomeGuide} className="text-[14px] font-bold bg-[#FFD23F] text-[#3D2C00] rounded-full px-3 py-1.5 shrink-0">닫기</button>
        </div>
      </div>}
      <div className="max-w-[480px] mx-auto px-5 py-5">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2"><div className="w-[42px] h-[42px] bg-[#3D2C00] rounded-[10px] flex items-center justify-center text-[#FFD23F] text-[20px] font-black tracking-tight">FC</div><span className="font-black">Fixcut</span>{isAdmin && <span className="ml-1 text-[12px] bg-red-500 text-white px-2 py-0.5 rounded-full">ADMIN</span>}</div>
          <div className="flex items-center gap-2">{auth ? <><span className="text-[12px] font-bold">{auth.name}님</span><button onClick={()=>{localStorage.removeItem("fixcut_auth"); localStorage.removeItem("fixcut_token"); localStorage.removeItem("fixcut_otp"); setAuth(null); setMyRecords([]); setTab("home");}} className="text-[12px] bg-black/5 px-3 py-1 rounded-full">로그아웃</button></> : <><button onClick={()=>setShowAuth("login")} className="text-[14px] font-bold">로그인</button><button onClick={()=>setShowAuth("signup")} className="text-[14px] bg-[#3D2C00] text-white px-4 py-1.5 rounded-full font-bold">회원가입</button></>}</div>
        </div>

        {tab==="home" && <div className="mt-8">
          <div className="bg-[#FFD23F] text-[#1A1A1A] rounded-[28px] p-7"><h1 className="text-[30px] font-black leading-[1.1]">매달 새는 고정비,<br/><span className="text-[#B45309]">지금 찾아보세요</span></h1><button onClick={()=>{setTab("diag"); setStep(1);}} className="mt-6 bg-white text-black rounded-full px-6 py-3.5 font-black w-full">무료 진단 시작하기</button></div>
          {auth && <div className="mt-4 bg-gradient-to-br from-amber-300 to-orange-400 rounded-[24px] p-5 flex justify-between items-center"><div><div className="text-[12px] font-black bg-[#3D2C00] text-white px-2 py-0.5 rounded-full inline-block">친구 추천 이벤트</div><div className="font-black text-[16px] mt-2 leading-tight">친구 추천하면<br/>둘 다 1,900포인트 지급!</div><div className="text-[12px] mt-1 opacity-70">내 코드: {referralCode}</div></div><button onClick={()=>setTab("referral")} className="bg-[#3D2C00] text-white rounded-full px-4 py-2.5 text-[12px] font-black">공유하기</button></div>}
          <YearEndTaxCard/>
        </div>}

        {tab==="diag" && <div className="mt-6">
          <div className="w-full h-1.5 bg-black/5 rounded-full"><div className="h-full bg-[#3D2C00] transition-all" style={{width: widthPercent}}></div></div>
          <div className="mt-2 flex justify-between text-[16px] font-bold text-black/60"><span className={step>=1?"text-black font-bold":""}>이름</span><span className={step>=2?"text-black font-bold":""}>통신비</span><span className={step>=3?"text-black font-bold":""}>구독</span><span className={step>=4?"text-black font-bold":""}>대출</span><span className={step>=5?"text-black font-bold":""}>예/적금</span><span className={step>=6?"text-black font-bold":""}>연금</span></div>
          
          {step===1 && <div className="mt-8"><h2 className="text-[26px] font-black">이름을 알려주세요</h2><p className="text-[14px] text-black/70 mt-1">절감 결과를 저장할 때 필요해요</p><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="홍길동" className="mt-4 w-full bg-gray-50 border rounded-2xl px-6 py-5 text-[18px] font-bold"/><button onClick={()=>{if(!form.name) return alert("이름 입력"); setStep(2);}} className="mt-6 w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">다음</button></div>}

          {step===2 && <div className="mt-8">
            <h2 className="text-[26px] font-black leading-tight">통신비 정보 입력</h2>
            <div className="mt-6 space-y-5">
              <div>
                <div className="text-[16px] font-bold mb-2.5">통신사{chgBadge(["carrier"])}</div>
                <div className="grid grid-cols-4 gap-2">{["SKT","KT","LGU+","알뜰폰"].map(c=><button key={c} onClick={()=>setForm({...form,carrier:c})} className={"py-3 rounded-xl border font-bold text-[14px] "+(form.carrier===c?"bg-[#3D2C00] text-white border-black":"bg-white")}>{c}</button>)}</div>
              </div>
              <div>
                <div className="text-[16px] font-bold mb-2.5">현재 요금제 금액{chgBadge(["phoneFee"])}</div>
                <div className="relative">
                  <input value={form.phoneFee} onChange={e=>{const raw=e.target.value.replace(/[^0-9]/g,""); if(raw===""){setForm({...form,phoneFee:""}); return;} const num=Number(raw); setForm({...form,phoneFee:formatComma(num)});}} placeholder="69,000" inputMode="numeric" className="w-full bg-gray-50 border rounded-2xl px-5 py-4 pr-12 text-[18px] font-bold"/>
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[14px] font-bold text-black/60">원</span>
                </div>
              </div>
              <div>
                <div className="text-[16px] font-bold mb-2.5">월 데이터 사용량{chgBadge(["dataUsage"])}</div>
                <div className="relative">
                  <input value={form.dataUsage} onChange={e=>{const raw=e.target.value.replace(/[^0-9]/g,""); if(raw===""){setForm({...form,dataUsage:""}); return;} setForm({...form,dataUsage:raw});}} placeholder="11" inputMode="numeric" className="w-full bg-gray-50 border rounded-2xl px-5 py-4 pr-12 text-[18px] font-bold"/>
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-[14px] font-bold text-black/60">GB</span>
                </div>
              </div>
            </div>
            <div className="mt-6 flex gap-2"><button onClick={()=>setStep(1)} className="flex-1 bg-black/5 rounded-full py-4 font-bold">이전</button><button onClick={()=>setStep(3)} className="flex-[2] bg-[#3D2C00] text-white rounded-full py-4 font-bold">다음</button></div>
          </div>}

          {step===3 && <div className="mt-8"><h2 className="text-[26px] font-black">구독 중인 OTT{chgBadge(["ott","ottAction"])}</h2><div className="mt-6 space-y-2">{[
            {key:"netflix",name:"넷플릭스",price:"17,000원"},
            {key:"youtube",name:"유튜브 프리미엄",price:"14,900원"},
            {key:"disney",name:"디즈니+",price:"9,900원"},
            {key:"tving",name:"티빙",price:"13,900원"},
            {key:"wavve",name:"웨이브",price:"13,900원"},
          ].map(k=><div key={k.key} className="space-y-2"><label className={"flex items-center justify-between p-5 border rounded-2xl cursor-pointer "+(form.ott[k.key]?"bg-[#3D2C00] text-white border-black":"bg-white")}><div className="flex items-center gap-3"><input type="checkbox" checked={form.ott[k.key]} onChange={e=>setForm({...form,ott:{...form.ott,[k.key]:e.target.checked}})} className="w-6 h-6"/><span className="font-bold text-[16px]">{k.name}</span></div><span className={"text-[14px] "+(form.ott[k.key]?"text-white/70":"text-black/60")}>{k.price}</span></label>{form.ott[k.key] && <select value={(form.ottAction||{})[k.key]||"keep"} onChange={e=>setForm({...form,ottAction:{...(form.ottAction||{}),[k.key]:e.target.value}})} className="w-full border rounded-xl px-3 py-3 text-[16px] bg-white"><option value="keep">절감 방법 선택 (유지)</option><option value="cancel">해지 (월 전액 절감)</option>{Object.entries(OTT_OPTIONS[k.key]||{}).map(([id,o])=><option key={id} value={id}>{o.label}</option>)}</select>}</div>)}</div><div className="mt-6 flex gap-2"><button onClick={()=>setStep(2)} className="flex-1 bg-black/5 rounded-full py-4 font-bold">이전</button><button onClick={()=>setStep(4)} className="flex-[2] bg-[#3D2C00] text-white rounded-full py-4 font-bold">다음</button></div></div>}

          {step===4 && <div className="mt-8">
            <h2 className="text-[26px] font-black leading-tight">대출 정보 입력{chgBadge(["loans"])}</h2>
            <p className="text-[16px] text-black/70 mt-1">여러 건이면 + 버튼으로 추가</p>
            <div className="mt-6 space-y-4">
              {form.loans.map((loan, idx)=>(
                <div key={idx} className="bg-gray-50 border rounded-[20px] p-4 relative">
                  <div className="flex justify-between items-center mb-3">
                    <div className="text-[14px] font-black bg-[#3D2C00] text-white px-3 py-1 rounded-full">대출 {idx+1}</div>
                    {form.loans.length>1 && <button onClick={()=>{const newLoans=form.loans.filter((_,i)=>i!==idx); setForm({...form, loans:newLoans});}} className="text-[14px] bg-red-50 text-red-500 border border-red-200 px-3 py-1 rounded-full font-bold">삭제</button>}
                  </div>
                  <div className="space-y-3">
                    <select value={loan.kind||""} onChange={e=>{const nl=[...form.loans]; nl[idx].kind=e.target.value; setForm({...form, loans:nl});}} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold">
                      <option value="">대출 종류 선택</option>
                      <option value="mortgage">주택담보대출</option>
                      <option value="credit">신용대출</option>
                      <option value="jeonse">전세자금대출</option>
                      <option value="business">개인사업자대출</option>
                      <option value="other">기타</option>
                    </select>
                    {loan.kind==="credit" && <div className="space-y-2"><select value={loan.cb||""} onChange={e=>{const nl=[...form.loans]; nl[idx].cb=e.target.value; setForm({...form, loans:nl});}} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"><option value="">CB 선택 (KCB / NICE)</option><option value="KCB">KCB</option><option value="NICE">NICE</option></select><input value={loan.score||""} onChange={e=>{const nl=[...form.loans]; nl[idx].score=e.target.value.replace(/[^0-9]/g,"").slice(0,4); setForm({...form, loans:nl});}} inputMode="numeric" placeholder="신용점수 (0~1000)" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"/></div>}
                    {instField(loan, ["KB국민은행","신한은행","우리은행","하나은행","NH농협","카카오뱅크","토스뱅크","케이뱅크","기타 은행","카드론/캐피탈"], patch=>{const nl=[...form.loans]; nl[idx]={...nl[idx], ...patch}; setForm({...form, loans:nl});})}
                    <div className="grid grid-cols-2 gap-2 min-w-0">
                      <div className="relative min-w-0">
                        <input value={loan.amount} onChange={e=>{const raw=e.target.value.replace(/[^0-9]/g,""); const nl=[...form.loans]; if(raw===""){nl[idx].amount="";} else {nl[idx].amount=formatComma(Number(raw));} setForm({...form, loans:nl});}} placeholder="30,000,000" inputMode="numeric" className="w-full bg-white border rounded-xl px-4 py-3.5 pr-8 text-[16px] font-bold"/>
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[14px] font-bold text-black/60">원</span>
                      </div>
                      <div className="relative min-w-0">
                        <input value={loan.rate} onChange={e=>{let v=e.target.value.replace(/[^0-9.]/g,""); const parts=v.split("."); if(parts.length>2) v=parts[0]+"."+parts.slice(1).join(""); const nl=[...form.loans]; nl[idx].rate=v; setForm({...form, loans:nl});}} placeholder="4.8" inputMode="decimal" className="w-full bg-white border rounded-xl px-4 py-3.5 pr-8 text-[16px] font-bold"/>
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[14px] font-bold text-black/60">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={()=>setForm({...form, loans:[...form.loans, {institution:"", amount:"", rate:""}]})} className="w-full border-2 border-dashed rounded-2xl py-4 font-bold text-[16px] text-black/70 hover:bg-gray-50">+ 대출 추가하기</button>
            </div>
            <div className="mt-6 flex gap-2"><button onClick={()=>setStep(3)} className="flex-1 bg-black/5 rounded-full py-4 font-bold">이전</button><button onClick={()=>{if(form.loans.some(l=>(!l.kind && (l.amount || l.rate)) || (l.kind==="credit" && (l.score===""||l.score===undefined||!l.cb)))){alert("대출 종류를 선택해 주세요. 신용대출은 신용점수와 CB(KCB/NICE)도 입력해 주세요"); return;} setStep(5);}} className="flex-[2] bg-[#3D2C00] text-white rounded-full py-4 font-bold">다음</button></div>
          </div>}
          {step===5 && <div className="mt-8">
            <div className="mt-8">
              <h3 className="font-black text-[18px]">예금·적금 (선택){chgBadge(["deposits"])}</h3>
              <p className="text-[16px] text-black/70 mt-1">금감원 기본금리 1위와 비교해 늘어나는 이자를 보여 줍니다.</p>
              {(form.deposits || []).map((dep, idx)=>(
                <div key={idx} className="border rounded-2xl p-4 mt-3 space-y-2">
                  <div className="flex justify-between items-center"><span className="text-[16px] font-bold text-black/70">예금·적금 {idx+1}</span><button onClick={()=>setForm({...form, deposits:(form.deposits||[]).filter((_,i)=>i!==idx)})} className="text-[14px] bg-red-50 text-red-500 border border-red-100 rounded-full px-3 py-1">삭제</button></div>
                  <select value={dep.kind||""} onChange={e=>{const nd=[...(form.deposits||[])]; nd[idx]={...nd[idx], kind:e.target.value}; setForm({...form, deposits:nd});}} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"><option value="">종류 선택</option><option value="deposit">정기예금</option><option value="savings">적금</option></select>
                  {instField(dep, depInstList(dep.kind), patch=>{const nd=[...(form.deposits||[])]; nd[idx]={...nd[idx], ...patch}; setForm({...form, deposits:nd});})}
                  <input value={dep.amount||""} onChange={e=>{const raw=e.target.value.replace(/[^0-9]/g,""); const nd=[...(form.deposits||[])]; nd[idx]={...nd[idx], amount: raw===""?"":formatComma(Number(raw))}; setForm({...form, deposits:nd});}} inputMode="numeric" placeholder="예금 잔액 또는 월 납입금 (원)" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"/>
                  <input value={dep.rate||""} onChange={e=>{let v=e.target.value.replace(/[^0-9.]/g,""); const parts=v.split("."); if(parts.length>2) v=parts[0]+"."+parts.slice(1).join(""); const nd=[...(form.deposits||[])]; nd[idx]={...nd[idx], rate:v}; setForm({...form, deposits:nd});}} inputMode="decimal" placeholder="현재 금리 (%)" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"/>
                </div>
              ))}
              <button onClick={()=>setForm({...form, deposits:[...(form.deposits||[]), {kind:"", amount:"", rate:""}]})} className="w-full border-2 border-dashed rounded-2xl py-4 font-bold text-[16px] text-black/70 hover:bg-gray-50 mt-3">+ 예금·적금 추가하기</button>
            </div>
            <div className="mt-6 flex gap-2"><button onClick={()=>setStep(4)} className="flex-1 bg-black/5 rounded-full py-4 font-bold">이전</button><button onClick={()=>setStep(6)} className="flex-[2] bg-[#3D2C00] text-white rounded-full py-4 font-bold">다음</button></div>
          </div>}
          {step===6 && <div className="mt-8">
            <h2 className="text-[26px] font-black leading-tight">연금 정보 입력{chgBadge(["pensions"])}</h2>
            <p className="text-[16px] text-black/70 mt-1">연금저축이나 퇴직연금(IRP)에 가입해 있으면 입력하세요.</p>
            <div className="mt-6 space-y-4">
              {(form.pensions || []).map((pen, idx)=>(
                <div key={idx} className="border rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-center"><span className="text-[14px] font-bold text-black/70">연금 {idx+1}</span><button onClick={()=>setForm({...form, pensions:(form.pensions||[]).filter((_,i)=>i!==idx)})} className="text-[14px] bg-red-50 text-red-500 border border-red-100 rounded-full px-3 py-1">삭제</button></div>
                  <select value={pen.kind||""} onChange={e=>{const np=[...(form.pensions||[])]; np[idx]={...np[idx], kind:e.target.value}; setForm({...form, pensions:np});}} className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"><option value="">종류 선택</option><option value="savings">연금저축</option><option value="irp_safe">퇴직연금 IRP (예금성 원리금보장)</option><option value="irp_risky">퇴직연금 IRP (원리금비보장)</option></select>
                  {instField(pen, penInstList(pen.kind), patch=>{const np=[...(form.pensions||[])]; np[idx]={...np[idx], ...patch}; setForm({...form, pensions:np});})}
                  <input value={pen.amount||""} onChange={e=>{const raw=e.target.value.replace(/[^0-9]/g,""); const np=[...(form.pensions||[])]; np[idx]={...np[idx], amount: raw===""?"":formatComma(Number(raw))}; setForm({...form, pensions:np});}} inputMode="numeric" placeholder="적립금 (원)" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"/>
                  <input value={pen.rate||""} onChange={e=>{const v=e.target.value.replace(/[^0-9.-]/g,""); const np=[...(form.pensions||[])]; np[idx]={...np[idx], rate:v}; setForm({...form, pensions:np});}} inputMode="decimal" placeholder="현재 수익률 (%)" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[16px] font-bold"/>
                </div>
              ))}
              <button onClick={()=>setForm({...form, pensions:[...(form.pensions||[]), {kind:"", company:"", amount:"", rate:""}]})} className="w-full border-2 border-dashed rounded-2xl py-4 font-bold text-[16px] text-black/70 hover:bg-gray-50">+ 연금 추가하기</button>
            </div>
            <div className="mt-6 flex gap-2"><button onClick={()=>setStep(5)} className="flex-1 bg-black/5 rounded-full py-4 font-bold">이전</button><button onClick={()=>{const r={...calc({business: busiInfo?.benchmarkRate ?? null, businessProduct: busiInfo?.benchmarkProduct || "", mortgage: rateInfo?.benchmarkRate ?? null, mortgageProduct: rateInfo?.benchmarkProduct || "", credit: creditInfo?.benchmarkRate ?? null, creditByCb: creditInfo?.byCb ?? null, jeonse: jeonseInfo?.benchmarkRate ?? null, jeonseProduct: jeonseInfo?.benchmarkProduct || "", jeonseType: jeonseInfo?.benchmarkType || "", jeonseSpecialRate: jeonseInfo?.specialRate ?? null, jeonseSpecialProduct: jeonseInfo?.specialProduct || "", depositBest: savingInfo.deposit?.baseTop?.[0]?.baseRate ?? null, depositBestProduct: savingInfo.deposit?.baseTop?.[0] ? (savingInfo.deposit.baseTop[0].company+" "+savingInfo.deposit.baseTop[0].product) : "", savingsBest: savingInfo.savings?.baseTop?.[0]?.baseRate ?? null, savingsBestProduct: savingInfo.savings?.baseTop?.[0] ? (savingInfo.savings.baseTop[0].company+" "+savingInfo.savings.baseTop[0].product) : "", pensionBest: pensionInfo?.savings?.top?.[0]?.avg5 ?? null, pensionBestName: pensionInfo?.savings?.top?.[0]?.company ?? "", irpBest: pensionInfo ? Object.fromEntries(Object.entries(pensionInfo.retirement?.irp || {}).map(([k,v])=>[k,{rate:v[0]?.avg5 ?? null, name:v[0]?.company ?? ""}])) : {}}), benchText: benchTextOf(rateInfo, creditInfo, jeonseInfo), asOf: rateInfo?.asOf || creditInfo?.asOf || jeonseInfo?.asOf || null}; setResult(r); setTab("saving"); saveDiagnosis(r);}} className="flex-[2] bg-[#3D2C00] text-white rounded-full py-4 font-bold">결과 보기</button></div>
          </div>}
        </div>}

        {tab==="saving" && <div className="mt-6">{!result ? <div className="text-center py-20"><div className="text-[18px] font-bold">진단 먼저 해주세요</div><button onClick={()=>{setTab("diag"); setStep(1);}} className="mt-4 bg-[#3D2C00] text-white rounded-full px-6 py-2 text-[14px]">진단하기</button></div> : <div><h2 className="text-[26px] font-black">월 약 {formatComma(result.total)}원 절감 <span className="text-[14px] font-bold text-black/60">(추정)</span></h2><p className="text-[14px] text-black/70 mt-1">아래 방법으로 절감할 수 있어요</p>
          {auth && referralCode && <div className="mb-4 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-400 p-4">
            <div className="text-[14px] font-black">친구 1명 추천하면 나도 1,900포인트, 친구도 1,900포인트</div>
            <div className="text-[12px] mt-1">포인트로 상세 리포트를 열람할 수 있어요 · 내 추천 코드 <b>{referralCode}</b></div>
            <div className="text-[12px] mt-1 opacity-80">친구가 이메일 인증과 첫 진단을 마쳐야 포인트가 적립됩니다</div>
            <button onClick={shareKakao} className="mt-3 w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px]">친구에게 공유하기</button>
          </div>}
          {changeInfo?.items?.length>0 && <div className="mb-3 rounded-2xl border px-4 py-3 text-[12px] space-y-1">{changeInfo.items.map(x=><div key={x.label}><b>{x.label}</b> {x.text}</div>)}</div>}
          {changeInfo && changeInfo.from!=null && changeInfo.from!==changeInfo.to && <div className="mb-3 rounded-2xl bg-[#f5f3ff] text-[#5b21b6] px-4 py-3 text-[14px] font-bold text-center">이전 절감 총액 {formatComma(changeInfo.from)}원 → 이번 {formatComma(changeInfo.to)}원 ({changeInfo.to>changeInfo.from?"+":"-"}{formatComma(Math.abs(changeInfo.to-changeInfo.from))}원)</div>}
          {profitBox(sumGain(result.details,false), sumGain(result.details,true), true)}
          {!canSeeFull && <><button onClick={()=>setShowDetail(v=>!v)} className="mt-2 w-full bg-[#FFD23F] text-[#1A1A1A] border-2 border-[#3D2C00] rounded-2xl py-4 text-[16px] font-black shadow-md">{showDetail?"상세 내역 접기 ▴":"🔒 항목별 절감 방법·상세 체크리스트 보기 ▾"}</button>
          {showDetail && <div className="mt-2 rounded-2xl border-2 border-dashed border-black/20 p-5 text-center">
            <div className="text-[14px] font-black">항목별 절감 방법과 상세 체크리스트</div>
            <div className="text-[12px] text-black/70 mt-1">3,900포인트로 30일 동안 열람할 수 있어요 · 보유 {formatComma(points.balance)}P</div>
            {points.balance>=3900
              ? <button onClick={unlockWithPoints} className="mt-3 w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px]">3,900포인트로 열람하기</button>
              : <button onClick={shareKakao} className="mt-3 w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px]">친구 추천하고 포인트 받기</button>}
            {unlockErr && <div className="mt-2 text-[12px] text-red-500">{unlockErr}</div>}
          </div>}</>}
          {canSeeFull && <>
          <button onClick={()=>setShowDetail(v=>!v)} className="w-full mb-3 bg-black/5 rounded-2xl py-3 text-[14px] font-bold">{showDetail?"상세 분석 접기 ▴":"상세 분석 보기 ▾"}</button>
          {showDetail && <div className="mb-4 space-y-3">
            <div className="text-[14px] font-black">실행 체크리스트</div>
            <div className="text-[12px] text-black/70 -mt-2">절감액이 큰 항목부터 순서대로 진행하세요.</div>
            {(result.details||[]).length===0 && <div className="text-center text-[14px] text-black/60 py-6">분석할 항목이 없습니다</div>}
            {[...(result.details||[])].sort((a,b)=>(b.save||0)-(a.save||0)).map((d,i)=>{
              const steps=ACTION_STEPS[d.cat]||["변경 전 약관과 해지 조건 확인","신청 후 적용일 확인"];
              return (
              <div key={i} className="border-2 border-black rounded-2xl p-4 bg-white">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-black text-white bg-[#3D2C00] px-2 py-0.5 rounded-full">{i+1}순위</span>
                  <span className="text-[12px] font-bold text-black/70">{d.cat}</span>
                </div>
                <div className="font-black text-[16px] mt-2">{d.title}</div>
                <div className="text-[14px] font-bold mt-1 text-black/70">{d.gain?"+":"−"}{formatComma(d.save||0)}원/월 · 연 {formatComma((d.save||0)*12)}원</div>
                {d.desc && <div className="text-[12px] text-black/70 mt-1">{d.desc}</div>}
                <div className="mt-3 space-y-1.5">
                  {steps.map((st,j)=>(<div key={j} className="flex gap-2 text-[14px] leading-relaxed"><span className="font-black">☐</span><span>{st}</span></div>))}
                </div>
                <div className="mt-3 text-[12px] text-black/60 leading-relaxed">{ACTION_GUIDE[d.cat] || "변경 전에 약관과 해지 조건을 확인하세요."}</div>
              </div>);
            })}
            <div className="text-[12px] text-black/60 leading-relaxed">※ 금액과 조건은 시점에 따라 달라질 수 있으니 신청 전에 공식 페이지에서 확인하세요. 연간 금액은 현재 조건이 계속된다고 가정한 값입니다.</div>
          </div>}
          {(()=>{const G=["통신비","구독","대출","예/적금","연금"]; const map={통신:"통신비",OTT:"구독",담보:"대출",신용:"대출",전세:"대출",대출:"대출",예금:"예/적금",적금:"예/적금",연금:"연금"}; const sums={}; G.forEach(g=>sums[g]=0); result.details.forEach(d=>{const g=map[catOf(d)]; if(g) sums[g]+= d.gain? -d.save : d.save;}); return <div className="mt-4 grid grid-cols-5 gap-1 bg-[#3D2C00] text-white rounded-2xl p-3 text-center">{G.map(g=><div key={g} className="min-w-0"><div className="text-[12px] text-white/70">{g}</div><div className="text-[12px] font-black mt-1 break-all">{(sums[g]? (sums[g]>0? "−":"+")+formatComma(Math.abs(sums[g]))+"원" : "-")}</div></div>)}</div>;})()}<div className="mt-6 space-y-3">{sortDetails(result.details).filter(d=>!d.gain).map((d,i)=><div key={i} className="border rounded-2xl p-4 flex justify-between items-start gap-3"><div className="min-w-0"><div className="flex items-center gap-2"><span className="shrink-0 text-[12px] font-bold px-2 py-0.5 rounded-full bg-[#3D2C00] text-white">{catOf(d)}</span><span className="font-bold text-[14px]">{d.title}</span></div><div className="text-[12px] text-black/60 mt-1">{d.desc}</div></div><div className={"font-black text-[16px] whitespace-nowrap "+(d.gain?"text-emerald-600":"text-violet-600")}>{d.gain?"+":"−"}{formatComma(d.save)}원</div></div>)}{sumGain(result.details,false)>0 && <div className="flex justify-between items-center border-t pt-3 mt-1"><span className="font-bold text-[14px]">절감 합계</span><span className="font-black text-violet-600 text-[16px]">−{formatComma(sumGain(result.details,false))}원</span></div>}{sortDetails(result.details).filter(d=>d.gain).map((d,i)=><div key={i} className="border rounded-2xl p-4 flex justify-between items-start gap-3"><div className="min-w-0"><div className="flex items-center gap-2"><span className="shrink-0 text-[12px] font-bold px-2 py-0.5 rounded-full bg-[#3D2C00] text-white">{catOf(d)}</span><span className="font-bold text-[14px]">{d.title}</span></div><div className="text-[12px] text-black/60 mt-1">{d.desc}</div></div><div className={"font-black text-[16px] whitespace-nowrap "+(d.gain?"text-emerald-600":"text-violet-600")}>{d.gain?"+":"−"}{formatComma(d.save)}원</div></div>)}{sumGain(result.details,true)>0 && <div className="flex justify-between items-center border-t pt-3 mt-1"><span className="font-bold text-[14px]">수익 합계</span><span className="font-black text-emerald-600 text-[16px]">+{formatComma(sumGain(result.details,true))}원</span></div>}{result.details.length>0 && <div className="flex justify-between items-center border-t pt-4 mt-2"><span className="font-black text-[14px]">전체 수익 (월)</span><span className="font-black text-emerald-600 text-[16px]">+{formatComma(sumGain(result.details,false)+sumGain(result.details,true))}원<span className="text-[12px] font-bold ml-1 text-black/70">(연 {formatComma((sumGain(result.details,false)+sumGain(result.details,true))*12)}원)</span></span></div>}</div><button onClick={()=>setShowRef(!showRef)} className="mt-6 w-full border rounded-2xl py-3.5 font-bold text-[14px] flex justify-between items-center px-4 hover:bg-gray-50"><span>참고 금리 (저축·연금 비교)</span><span className="text-black/60">{showRef?"접기 ▲":"보기 ▼"}</span></button>
          {showRef && (savingInfo.deposit?.baseTop || savingInfo.savings?.baseTop) && <div className="mt-6"><div className="text-[14px] font-black">저축 비교 <span className="text-[12px] font-bold text-black/60">(금감원 공시 기본금리 기준)</span></div>
                  <div className="mt-2 border rounded-2xl p-3 text-[12px] space-y-2">
                    {savingInfo.deposit?.baseTop && <div><div className="font-bold">정기예금 ({savingInfo.deposit.baseTerm}, {savingInfo.deposit.asOf})</div><table className="w-full text-[12px] mt-1"><thead><tr className="text-black/70 text-left border-b"><th className="py-1 font-medium">기관 · 상품</th><th className="py-1 font-medium text-right whitespace-nowrap">기본</th><th className="py-1 font-medium text-right whitespace-nowrap">우대 최고</th></tr></thead><tbody>{savingInfo.deposit.baseTop.map((r,i)=><tr key={i} className="border-b border-black/5"><td className="py-1.5 pr-2">{r.company}<div className="text-[12px] text-black/60">{r.product}</div></td><td className="py-1.5 text-right font-bold whitespace-nowrap">{r.baseRate}%</td><td className="py-1.5 text-right text-black/70 whitespace-nowrap">{r.topRate}%</td></tr>)}</tbody></table></div>}
                    {savingInfo.savings?.baseTop && <div className="pt-2"><div className="font-bold">적금 ({savingInfo.savings.baseTerm}, {savingInfo.savings.asOf})</div><table className="w-full text-[12px] mt-1"><thead><tr className="text-black/70 text-left border-b"><th className="py-1 font-medium">기관 · 상품</th><th className="py-1 font-medium text-right whitespace-nowrap">기본</th><th className="py-1 font-medium text-right whitespace-nowrap">우대 최고</th></tr></thead><tbody>{savingInfo.savings.baseTop.map((r,i)=><tr key={i} className="border-b border-black/5"><td className="py-1.5 pr-2">{r.company}<div className="text-[12px] text-black/60">{r.product}</div></td><td className="py-1.5 text-right font-bold whitespace-nowrap">{r.baseRate}%</td><td className="py-1.5 text-right text-black/70 whitespace-nowrap">{r.topRate}%</td></tr>)}</tbody></table></div>}
                    <div className="text-[12px] text-black/60 pt-1">기본 = 우대 조건 없이 받는 금리, 우대 최고 = 우대 조건을 모두 충족했을 때의 최고 금리(실제 적용은 금융사 확인).</div>
                  </div></div>}
                {showRef && pensionInfo && <div className="mt-6"><div className="text-[14px] font-black">연금 비교 <span className="text-[12px] font-bold text-black/60">(참고용, 5년 장기수익률 기준)</span></div>
                  <div className="mt-2 border rounded-2xl p-3 text-[12px] space-y-2">
                    <div className="font-bold">연금저축 기관별 ({pensionInfo.savings.asOf})</div>
                    {pensionInfo.savings.top.map((r,i)=><div key={i} className="flex justify-between gap-2"><span>{r.company}</span><span className="whitespace-nowrap">5년 수익률 {r.avg5}% · 5년 수수료 {r.fee5}%</span></div>)}
                    <div className="font-bold pt-2">퇴직연금 개인IRP ({pensionInfo.retirement.asOf})</div>
                    {Object.entries(pensionInfo.retirement.irp).map(([kind,list])=><div key={kind}><div className="text-black/70 mt-1">{kind}</div>{list.map((r,i)=><div key={i} className="flex justify-between gap-2"><span>{r.company}</span><span className="whitespace-nowrap">5년 {r.avg5}%</span></div>)}</div>)}
                    <div className="text-[12px] text-black/60 pt-1">과거 수익률은 미래 수익을 보장하지 않으며, 원리금보장과 비보장은 따로 비교해야 합니다.</div>
                  </div></div>}
                <button onClick={()=>setShowLoanRef(!showLoanRef)} className="mt-6 w-full border rounded-2xl py-3.5 font-bold text-[14px] flex justify-between items-center px-4 hover:bg-gray-50"><span>대출 금리 비교 <span className="text-[12px] text-black/60">(참고용, 절감액 미포함)</span></span><span className="text-black/60">{showLoanRef?"접기 ▲":"보기 ▼"}</span></button>
                {showLoanRef && result.compare && result.compare.length>0 && <div className="mt-6"><div className="text-[14px] font-black">대출 금리 비교 <span className="text-[12px] font-bold text-black/60">(참고용, 절감액에는 포함 안 됨)</span></div><div className="mt-2 space-y-2">{result.compare.map((c,i)=><div key={i} className="border rounded-2xl p-3 text-[12px]"><div className="flex justify-between gap-2"><span className="font-bold">{c.kind} · 내 금리 {c.rate}%</span><span className="font-bold whitespace-nowrap">금감원 최저 {c.B}%</span></div><div className="text-black/70 mt-1">{c.text}</div>{c.special && <div className="text-black/60 mt-0.5">{c.special}</div>}</div>)}</div></div>}
                {result.details.length===0 && <div className="text-center py-10 bg-gray-50 rounded-2xl mt-4"><div className="text-[14px] font-bold">절감할 항목이 없어요!</div><div className="text-[12px] text-black/60 mt-1">이미 알뜰하게 관리 중이시네요</div></div>}<div className="mt-4 text-[12px] text-black/60 leading-relaxed">※ 추정치입니다. 알뜰폰 요금은 데이터 15GB 이하 기준 19,900원(초과 29,700원), 대환 기준금리는 {result.benchText ?? "3.2%(고정값)"}로 가정하고, 대출 원금 전체를 금리 차이만큼 낮춘다고 계산했습니다. {result.asOf ? "금감원 공시 기준 "+result.asOf+", " : ""}실제 조건과 결과는 다를 수 있습니다.</div><div className="mt-2 text-[12px] text-black/60 leading-relaxed">대환 기준금리는 금융감독원 '금융상품 한눈에'의 주택담보·신용·전세자금대출 상품별 평균금리 중 최저값이며, 우대 조건이 적용된 상품을 포함합니다. 실제 적용 금리는 개인의 신용도, 담보, 조건에 따라 달라질 수 있습니다. 신용대출 금리는 CB사(NICE·KCB) 신용점수 구간별로 공시된 직전월 신규 취급 대출의 가중평균금리입니다.</div>
                {!auth && <div className="mt-6 rounded-2xl bg-[#FFD23F] p-5 text-center"><div className="font-black text-[16px]">로그인하면 이 결과를 저장하고 포인트도 받고 절감 방법도 확인하세요</div><button onClick={()=>setShowAuth("signup")} className="mt-3 bg-[#3D2C00] text-white rounded-full px-6 py-3 font-bold text-[14px]">회원가입하고 포인트 받기</button></div>}
          </>}
                {PARTNER_UI && auth && <div className="mt-4 rounded-2xl border p-4 space-y-2">
                  <div className="text-[14px] font-black">대출 상담 신청</div>
                  <div className="text-[12px] text-black/70">입력한 대출 조건의 금액·금리 구간이 대출 상담 파트너에게 익명으로 보이고, 파트너가 열람하면 이름과 연락처가 전달됩니다.</div>
                  <label className="flex gap-2 items-start text-[12px]"><input type="checkbox" checked={leadConsent} onChange={e=>setLeadConsent(e.target.checked)} className="mt-0.5"/><span>이름·휴대폰 번호·이메일을 대출 상담 파트너에게 제공하는 데 동의합니다 (필수)</span></label>
                  <button disabled={!leadConsent||leadBusy} onClick={submitLead} className="w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px] disabled:opacity-30">상담 신청하기</button>
                  {leadMsg && <div className="text-[12px] text-black/70">{leadMsg}</div>}
                </div>}
                <div className="mt-6 bg-white border rounded-2xl p-4">
                  <div className="text-[14px] font-black text-black/70 mb-1">입력한 정보</div>
                  {(()=>{
                    const won=(v)=>parseNumber(v)?formatComma(parseNumber(v))+"원":"금액 미입력";
                    const rate=(v)=>v?v+"%":"금리 미입력";
                    const ott=Object.keys(form.ott).filter(k=>form.ott[k]).map(k=>OTT_NAMES[k]).join(", ") || "없음";
                    const loanRows=form.loans.map((l,k)=>[ "· "+(k+1)+"번 대출", (l.institution||"기관 미입력")+" · "+won(l.amount)+" · "+rate(l.rate) ]);
                    const depRows=(form.deposits||[]).map((d,k)=>[ "· "+(k+1)+"번 "+(d.kind==="savings"?"적금":"예금"), (d.institution||"기관 미입력")+" · "+won(d.amount)+" · "+rate(d.rate) ]);
                    const penRows=(form.pensions||[]).map((pn,k)=>[ "· "+(k+1)+"번 연금", (pn.kind==="savings"?"연금저축":pn.kind==="irp_safe"?"IRP 안전형":"IRP 위험형")+" · "+(pn.company||pn.institution||"기관 미입력")+" · "+won(pn.amount)+" · "+rate(pn.rate) ]);
                    const rows=[
                      ["통신사", (form.carrier||"미입력")+" · "+won(form.phoneFee)+" · "+(form.dataUsage?form.dataUsage+"GB":"데이터 미입력")],
                      ["구독 (OTT)", ott],
                      ["대출", form.loans.length? form.loans.length+"건" : "없음"], ...loanRows,
                      ["예금·적금", (form.deposits||[]).length? (form.deposits||[]).length+"건" : "없음"], ...depRows,
                      ["연금", (form.pensions||[]).length? (form.pensions||[]).length+"건" : "없음"], ...penRows,
                    ];
                    return <div className="divide-y">{rows.map(([label,val],k)=>{ const sub=label.startsWith("· "); return <div key={k} className={"py-2.5 flex justify-between items-start gap-3 "+(sub?"pl-3":"")}><span className={"shrink-0 "+(sub?"text-[14px] font-bold text-black/60":"text-[14px] font-black text-black/70")}>{label}</span><span className="text-[14px] font-bold text-right break-words min-w-0">{val}</span></div>; })}</div>;
                  })()}
                </div></div>}</div>}

        {tab==="records" && <div className="mt-6">
          {!auth ? <div className="text-center py-20"><div className="font-bold">로그인이 필요해요</div><button onClick={()=>setShowAuth("login")} className="mt-4 bg-[#3D2C00] text-white rounded-full px-6 py-2">로그인</button></div> :
          <>
            <div className="mt-6">
              <h3 className="font-black text-[16px]">내 진단 기록</h3>
              {myRecords===null ? <p className="text-[12px] text-black/70 mt-2">기록을 보려면 다시 로그인해 주세요</p>
                : myRecords==="error" ? <p className="text-[12px] text-red-500 mt-2">기록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요</p>
                : myRecords.length===0 ? <p className="text-[12px] text-black/70 mt-2">아직 저장된 진단 기록이 없어요</p>
                : <div className="mt-3 space-y-2">{myRecords.map(r=><div key={r.id} className="border rounded-2xl p-4">
                    <div className="flex justify-between"><span className="font-bold text-[14px]">{formatComma(r.total||0)}원 절감</span><span className="text-[12px] text-black/60">{fmtKst(r.created_at)}</span></div>
                    {profitBox(r.total||0, sumGain(r.details,true), false)}
                    {canSeeFull && sortDetails(r.details || []).length>0 && <div className="mt-2 space-y-1.5">{sortDetails(r.details || []).map((d,i)=><div key={i} className="flex justify-between items-center gap-2 text-[12px]"><span className="text-black/70 min-w-0"><span className="inline-block mr-1.5 text-[12px] font-bold px-1.5 py-0.5 rounded-full bg-black/5 text-black/60">{catOf(d)}</span>{d.title}</span><span className={"font-bold whitespace-nowrap "+(d.gain?"text-emerald-600":"text-violet-600")}>{d.gain?"+":"−"}{formatComma(d.save)}원</span></div>)}</div>}
                  </div>)}</div>}
            </div>

          </>}
        </div>}

        {tab==="referral" && <div className="mt-6">
          <h2 className="text-[26px] font-black leading-tight">친구 추천하면<br/><span className="text-amber-500">둘 다 1,900포인트!</span></h2>
          {!auth ? <div className="text-center py-16"><div className="font-bold">로그인이 필요해요</div><button onClick={()=>setShowAuth("login")} className="mt-4 bg-[#3D2C00] text-white rounded-full px-6 py-2">로그인</button></div> : <>
          <div className="mt-6 bg-[#3D2C00] text-white rounded-[24px] p-6">
            <div className="text-[12px] text-white/50">내 추천 코드</div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-[24px] font-black tracking-widest break-all">{referralCode||"발급 중"}</div>
              <button onClick={copyLink} className="bg-white text-black rounded-full px-4 py-2 text-[12px] font-bold">{copied?"복사됨!":"복사"}</button>
            </div>
            <div className="mt-4 bg-white/10 rounded-xl p-3 text-[12px] break-all">{shareLink}</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={shareKakao} className="bg-[#FEE500] text-black rounded-full py-3 font-bold text-[14px]">카톡 공유</button>
              <button onClick={copyLink} className="bg-white text-black rounded-full py-3 font-bold text-[14px]">링크 복사</button>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center"><div className="text-[20px] font-black">{formatComma(points.balance)}P</div><div className="text-[12px] text-black/70">사용 가능 포인트</div></div>
            <div className="bg-gray-50 border rounded-2xl p-4 text-center"><div className="text-[20px] font-black">{formatComma(points.pending)}P</div><div className="text-[12px] text-black/70">적립 대기</div></div>
          </div>
          <div className="mt-3 text-[12px] text-black/60 leading-relaxed">※ 가입하면 500포인트를 드리고, 포인트는 이메일 인증과 첫 진단을 마친 뒤 적립됩니다. 3,900포인트로 상세 리포트를 30일 동안 열람할 수 있습니다. 적립 포인트는 적립일부터 12개월 동안 유효합니다.</div>
          <div className="mt-8"><h3 className="font-black">추천 현황</h3>
            <div className="mt-3 space-y-2">
              {points.referrals.length===0 ? <div className="text-center py-8 bg-gray-50 rounded-2xl"><div className="text-[14px] font-bold">아직 추천한 친구가 없어요</div><div className="text-[12px] text-black/60 mt-1">친구에게 링크를 공유해 보세요</div></div> :
              points.referrals.map(r=><div key={r.id} className="border rounded-2xl p-4 flex justify-between items-center"><div><div className="font-bold text-[14px]">{r.referred_name||"친구"}</div><div className="text-[12px] text-black/60">{String(r.created_at).slice(0,10)} 가입</div></div><span className={"text-[12px] font-bold px-2 py-1 rounded-full "+(r.done?"bg-emerald-50 text-emerald-600":"bg-gray-100 text-black/70")}>{r.done?"적립 완료":"인증·진단 대기"}</span></div>)}
            </div>
          </div>
          <div className="mt-8"><h3 className="font-black">포인트 내역</h3>
            <div className="mt-3 space-y-2">
              {points.items.length===0 ? <div className="text-[12px] text-black/60 py-4 text-center">아직 포인트 내역이 없어요</div> :
              points.items.map(it=><div key={it.id} className="border rounded-2xl p-4 flex justify-between items-center">
                <div><div className="font-bold text-[14px]">{it.reason==="referral_referrer"?"친구 추천 적립":it.reason==="report_unlock"?"상세 리포트 열람":"추천 가입 혜택"}</div><div className="text-[12px] text-black/60">{String(it.created_at).slice(0,10)}{it.expires_at ? " · "+String(it.expires_at).slice(0,10)+"까지" : ""}</div></div>
                <div className="text-right"><div className="font-black text-[14px]">+{formatComma(it.amount)}P</div><div className="text-[12px] text-black/60">{it.status==="confirmed"?"적립 완료":"대기"}</div></div>
              </div>)}
            </div>
          </div>
          </>}
        </div>}

        {tab==="my" && <div className="mt-8">
          {auth && <MemberExtras email={auth.email}/>}
          {!auth ? <div className="text-center py-20"><div className="mt-4 mx-auto w-72 flex border-2 border-[#3D2C00] rounded-full overflow-hidden"><button onClick={()=>setShowAuth("login")} className="flex-1 py-3 text-[16px] font-bold text-[#3D2C00] hover:bg-[#3D2C00] hover:text-white">로그인</button><div className="w-[2px] bg-[#3D2C00]"></div><button onClick={()=>setShowAuth("signup")} className="flex-1 py-3 text-[16px] font-bold text-[#3D2C00] hover:bg-[#3D2C00] hover:text-white">회원 가입</button></div></div> :
          <div>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-[#3D2C00] rounded-[20px] flex items-center justify-center text-white font-black text-[22px]">{auth.name[0]}</div>
              <div className="flex-1">
                <div className="font-black text-[18px]">{auth.name}님 {isAdmin && <span className="text-red-500 text-[12px]">[관리자]</span>}</div>
                <div className="text-[14px] text-black/70 mt-1">{auth.email}</div>
                <div className="text-[12px] text-black/60">{auth.phone}</div>
                {isAdmin && <button onClick={()=>{setTab("admin"); loadAdmin();}} className="mt-4 w-full border-2 border-red-200 rounded-2xl py-3.5 font-bold text-[14px] text-red-500 flex justify-between items-center px-4 hover:bg-red-50"><span>관리자 메뉴</span><span>▸</span></button>}
              </div>
              <button onClick={()=>{setEditMode(!editMode); setEditForm({name:auth.name,phone:auth.phone,email:auth.email,password:"",newPassword:""}); if(!editMode) focusEdit();}} className="bg-black/5 px-4 py-2 rounded-full text-[12px] font-bold">{editMode?"닫기":"수정"}</button>
            </div>


            <div className="mt-8"><h3 className="font-black text-[16px]">계정</h3>
              <div className="mt-3 border rounded-2xl divide-y">
                <button onClick={()=>{setEditMode(true); setEditForm({name:auth.name,phone:auth.phone,email:auth.email,password:"",newPassword:""}); focusEdit();}} className="w-full flex justify-between items-center px-4 py-3 text-[14px]"><span>내 정보 수정</span><span className="text-black/30">›</span></button>
                <button onClick={()=>{setEditMode(true); setEditForm({name:auth.name,phone:auth.phone,email:auth.email,password:"",newPassword:""}); focusEdit();}} className="w-full flex justify-between items-center px-4 py-3 text-[14px]"><span>비밀번호 변경</span><span className="text-black/30">›</span></button>
                <div className="w-full px-4 py-3 text-[14px]">
                  <div className="flex justify-between items-center"><span>이메일 인증</span><span className={auth.verified?"text-emerald-600 font-bold":"text-amber-600 font-bold"}>{auth.verified?"인증 완료":"인증 필요"}</span></div>
                  {!auth.verified && <div className="mt-1 text-[12px] text-black/70">인증해야 추천 포인트가 적립됩니다. 인증번호는 10분 동안 유효합니다.</div>}
                  {!auth.verified && <div className="mt-3 flex gap-2">
                    <button onClick={async()=>{
                      try{
                        const r=await fetch("/api/auth/verify/send",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({email:auth.email})});
                        const d=await r.json().catch(()=>({}));
                        if(d.verified){ const u={...auth, verified:true}; localStorage.setItem("fixcut_auth", JSON.stringify(u)); setAuth(u); return; }
                        alert(r.ok ? "인증번호를 보냈습니다. 메일함을 확인해 주세요" : (d.error||"발송에 실패했습니다"));
                      }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
                    }} className="bg-black/5 px-4 py-2 rounded-full text-[12px] font-bold">인증번호 받기</button>
                    <input value={verifyCode} onChange={e=>setVerifyCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="6자리" inputMode="numeric" className="flex-1 min-w-0 bg-gray-50 border rounded-full px-4 py-2 text-[14px]"/>
                    <button onClick={async()=>{
                      try{
                        const r=await fetch("/api/auth/verify/confirm",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({email:auth.email, code:verifyCode})});
                        const d=await r.json().catch(()=>({}));
                        if(r.ok && d.verified){ const u={...auth, verified:true}; localStorage.setItem("fixcut_auth", JSON.stringify(u)); setAuth(u); setVerifyCode(""); alert("인증이 완료되었습니다"); }
                        else alert(d.error||"인증에 실패했습니다");
                      }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
                    }} className="bg-[#3D2C00] text-white px-4 py-2 rounded-full text-[12px] font-bold">확인</button>
                  </div>}
                </div>
                <button onClick={async()=>{ try{ const r=await fetch("/api/auth/export",{headers:authHeaders()}); if(!r.ok){ const d=await r.json().catch(()=>({})); alert(d.error||"내려받기에 실패했습니다"); return; } const blob=await r.blob(); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="fixcut-my-data.json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); } }} className="w-full flex justify-between items-center px-4 py-3 text-[14px]"><span>내 정보 내려받기 (JSON)</span><span className="text-black/30">›</span></button>
                <button onClick={()=>{localStorage.removeItem("fixcut_auth"); localStorage.removeItem("fixcut_token"); localStorage.removeItem("fixcut_otp"); setAuth(null); setMyRecords([]); setTab("home");}} className="w-full flex justify-between items-center px-4 py-3 text-[14px]"><span>로그아웃</span><span className="text-black/30">›</span></button>
                <button onClick={async()=>{
                if(!confirm("정말 탈퇴하시겠어요?\n회원 정보와 진단 기록이 모두 삭제되며 되돌릴 수 없습니다.")) return;
                const pw = prompt("확인을 위해 현재 비밀번호를 입력해 주세요");
                if(!pw) return;
                try{
                  const res = await fetch("/api/auth/withdraw", {method:"POST", headers:{"Content-Type":"application/json", ...authHeaders()}, body:JSON.stringify({currentPassword:pw})});
                  const data = await res.json().catch(()=>({}));
                  if(!res.ok || !data.ok){ alert("탈퇴 실패: "+(data.error||"다시 시도해 주세요")); return; }
                }catch(e){ alert("네트워크 오류로 탈퇴하지 못했습니다"); return; }
                ["fixcut_auth","fixcut_token","fixcut_otp","fixcut_ref_code","fixcut_diag_form","fixcut_diag_result","fixcut_diag_step","fixcut_tab"].forEach(k=>localStorage.removeItem(k));
                setAuth(null); setMyRecords([]); setResult(null); setEditMode(false); setTab("home");
                alert("탈퇴가 완료되었습니다. 그동안 이용해 주셔서 감사합니다.");
              }} className="w-full flex justify-between items-center px-4 py-3 text-[14px] text-red-500"><span>회원 탈퇴</span><span>›</span></button>
              </div>
            </div>
            <div className="mt-8"><h3 className="font-black text-[16px]">약관 및 정책</h3>
              <div className="mt-3 border rounded-2xl divide-y">
                {[["이용약관","/terms"],["개인정보 처리방침","/privacy"],["면책 안내","/disclaimer"]].map(([t,href])=>
                  <a key={t} href={href} target="_blank" rel="noopener" className="flex justify-between items-center px-4 py-3 text-[14px]"><span>{t}</span><span className="text-[12px] text-black/60">보기 ›</span></a>)}
              </div>
              <h3 className="font-black text-[16px] mt-6">고객 지원</h3>
              <div className="mt-3 border rounded-2xl divide-y">
                <button onClick={()=>document.getElementById("feedback-box")?.scrollIntoView({behavior:"smooth"})} className="w-full flex justify-between items-center px-4 py-3 text-[14px]"><span>문의·건의·버그 신고</span><span className="text-[12px] text-black/60">앱에서 작성 ›</span></button>
                <div className="flex justify-between items-center px-4 py-3 text-[14px]"><span>앱 버전</span><span className="text-[12px] text-black/60">1.0.0</span></div>
              </div>
            </div>

            {editMode && <div id="edit-profile" className="mt-6 bg-gray-50 rounded-[24px] p-6 border scroll-mt-4">
              <h3 className="font-black text-[16px]">내 정보 수정</h3>
              <div className="mt-4 space-y-3">
                <div><div className="text-[12px] font-bold text-black/70 mb-1">이름</div><input value={editForm.name} onChange={e=>setEditForm({...editForm,name:e.target.value})} className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/></div>
                <div><div className="text-[12px] font-bold text-black/70 mb-1">핸드폰 (숫자만 입력, 자동 하이픈)</div><input value={editForm.phone} onChange={e=>setEditForm({...editForm,phone:formatPhone(e.target.value)})} inputMode="numeric" placeholder="010-1234-5678" className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/></div>
                <div><div className="text-[12px] font-bold text-black/70 mb-1">이메일</div><input value={editForm.email} onChange={e=>setEditForm({...editForm,email:e.target.value})} className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/></div>
                <div className="pt-3 border-t mt-3"><div className="text-[12px] font-bold text-black/70 mb-1">현재 비밀번호</div><input value={editForm.password} onChange={e=>setEditForm({...editForm,password:e.target.value})} type="password" placeholder="현재 비밀번호" className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/></div>
                <div><div className="text-[12px] font-bold text-black/70 mb-1">새 비밀번호</div><input value={editForm.newPassword} onChange={e=>setEditForm({...editForm,newPassword:e.target.value})} type="password" placeholder="새 비밀번호" className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/></div>
                <button onClick={handleUpdate} className="mt-4 w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">저장하기</button>
              </div>
            </div>}
          </div>}
        </div>}

        {tab==="admin" && <div className="mt-6">
          {!isAdmin ? <div className="text-center py-20"><div className="font-black">관리자만 접근 가능</div></div> :
          <div><button onClick={()=>setTab("my")} className="text-[12px] font-bold text-black/70 mb-2">← 설정으로</button>
          <h2 className="text-[26px] font-black">관리자 대시보드</h2>
          <AdminExtras/>
          <div className="mt-4 border rounded-2xl p-4 space-y-2">
            <div className="font-black text-[14px]">관리자 2단계 인증</div>
            {otpNeeded && otpInfo.enabled && <div className="text-[12px] font-bold text-red-600">인증 앱의 6자리 코드를 입력해야 관리자 데이터를 볼 수 있습니다.</div>}
            {!otpInfo.enabled && !otpSetup && <div className="text-[12px] text-black/70">인증 앱(Google Authenticator 등)을 연결하면 관리자 로그인 후에도 코드를 한 번 더 확인합니다.</div>}
            {!otpInfo.enabled && !otpSetup && <button onClick={otpSetupStart} className="w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px]">2단계 인증 설정 시작</button>}
            {otpSetup && <div className="space-y-2">
              <div className="text-[12px]">인증 앱에 아래 키를 직접 입력하거나 링크로 여세요.</div>
              <div className="font-mono text-[14px] break-all bg-black/5 rounded-xl p-3">{otpSetup.secret}</div>
              <a href={otpSetup.uri} className="block text-center text-[12px] font-bold underline">모바일 인증 앱에서 열기</a>
              <input value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" placeholder="앱에 표시된 6자리 코드" className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/>
              <button onClick={otpEnable} disabled={otpCode.length!==6} className="w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px] disabled:opacity-40">코드 확인하고 켜기</button>
            </div>}
            {otpInfo.enabled && !otpNeeded && <div className="text-[12px] text-black/70">켜짐 · 로그인 후 12시간 동안 코드 확인이 유지됩니다.</div>}
            {otpNeeded && otpInfo.enabled && <div className="space-y-2">
              <input value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" placeholder="6자리 코드" className="w-full bg-white border rounded-xl px-4 py-3 text-[14px]"/>
              <button onClick={otpVerify} disabled={otpCode.length!==6} className="w-full bg-[#3D2C00] text-white rounded-full py-3 font-bold text-[14px] disabled:opacity-40">확인</button>
            </div>}
            {otpInfo.enabled && !otpNeeded && <div className="flex gap-2">
              <input value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" placeholder="끄기 위한 코드" className="flex-1 bg-white border rounded-xl px-4 py-2 text-[14px]"/>
              <button onClick={otpDisable} disabled={otpCode.length!==6} className="bg-black/5 rounded-full px-4 text-[12px] font-bold disabled:opacity-40">끄기</button>
            </div>}
            {otpMsg && <div className="text-[12px] font-bold">{otpMsg}</div>}
          </div>
          <div className="mt-6 border rounded-2xl p-4 space-y-2">
            <div className="font-black text-[14px]">파트너 관리 (대출 리드)</div>
            <div className="text-[12px] text-black/70">파트너가 직접 신청하면 여기에 나타납니다. 승인해야 파트너 로그인과 리드 열람이 가능합니다.</div>
            {partners.length===0 && <div className="text-[12px] text-black/60">신청한 파트너가 없습니다</div>}
            {partners.map(pt=>(
              <div key={pt.id} className="border rounded-xl p-3 text-[12px] space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <div className="font-bold">{pt.company} · {pt.status==="pending"?"승인 대기":pt.status==="active"?"활성":pt.status==="paused"?"중지":"반려"}</div>
                    <div className="text-black/70 break-all">{pt.contact_name} · {pt.contact_email} · 사업자 {pt.biz_no}</div>
                    <div className="text-black/70">단가 {formatComma(pt.unit_price)}원 · 이번 달 열람 {pt.month_count}건 / {formatComma(pt.month_amount)}원</div>
                  </div>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {pt.status==="pending" && <>
                    <button onClick={()=>changePartner(pt,{status:"active"})} className="bg-[#3D2C00] text-white rounded-full px-3 py-1.5 font-bold">승인</button>
                    <button onClick={()=>changePartner(pt,{status:"rejected"})} className="border rounded-full px-3 py-1.5 font-bold">반려</button>
                  </>}
                  {pt.status!=="pending" && pt.status!=="rejected" && <>
                    <button onClick={()=>editPrice(pt)} className="border rounded-full px-3 py-1.5 font-bold">단가</button>
                    <button onClick={()=>changePartner(pt,{status:pt.status==="active"?"paused":"active"})} className="border rounded-full px-3 py-1.5 font-bold">{pt.status==="active"?"중지":"재개"}</button>
                  </>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 border rounded-2xl p-4 space-y-2">
            <div className="font-black text-[14px]">비밀번호 초기화 (전화 문의용)</div>
            <div className="text-[12px] text-black/70">회원의 이름과 가입 휴대폰 번호가 맞는지 확인한 뒤 임시 비밀번호를 회원의 가입 이메일로 보냅니다. 회원은 다음 로그인 때 새 비밀번호를 설정해야 합니다. 모든 발급은 기록에 남습니다.</div>
            <input value={rp.name} onChange={e=>setRp({...rp, name:e.target.value})} placeholder="회원 이름" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[14px] font-bold"/>
            <input value={rp.phone} onChange={e=>setRp({...rp, phone:e.target.value})} inputMode="tel" placeholder="가입 휴대폰 번호" className="w-full bg-white border rounded-xl px-4 py-3.5 text-[14px] font-bold"/>
            <button onClick={resetMemberPw} className="w-full bg-[#3D2C00] text-white rounded-full py-3.5 font-bold">임시 비밀번호 메일 발송</button>
            {rp.result && <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[14px]">
              <div>{rp.result.email} 주소로 임시 비밀번호를 보냈습니다.</div>
              <div className="text-[12px] text-black/70 mt-1">회원에게 메일함을 확인하라고 안내하세요. 임시 비밀번호는 화면에 표시되지 않습니다.</div>
              <button onClick={()=>setRp({...rp, result:null})} className="mt-2 text-[12px] underline text-black/60">확인 후 지우기</button>
            </div>}
          </div><div className="mt-4 grid grid-cols-3 gap-2"><div className="bg-[#3D2C00] text-white rounded-2xl p-4"><div className="text-[12px] text-white/60">총 회원</div><div className="text-[22px] font-black">{adminData.users.length}명</div></div><div className="bg-violet-600 text-white rounded-2xl p-4"><div className="text-[12px] text-white/60">절감 진단</div><div className="text-[22px] font-black">{adminData.savings.length}건</div></div><div className="bg-amber-400 text-black rounded-2xl p-4"><div className="text-[12px]">추천</div><div className="text-[22px] font-black">{adminData.referrals?.length||0}건</div></div></div><div className="mt-6"><div className="flex justify-between"><h3 className="font-black">회원 목록</h3><button onClick={loadAdmin} className="text-[12px] bg-black/5 px-3 py-1 rounded-full">새로고침</button></div><div className="mt-3 space-y-2">{adminData.users.map(u=><div key={u.id} className="border rounded-2xl p-4"><div className="flex justify-between items-center"><span className="font-bold">{u.name} {u.suspended && <span className="text-[12px] text-red-500">[정지]</span>}</span><span className="text-[12px] text-black/60">{u.created_at?.slice(0,10)}</span></div><div className="text-[12px] text-black/70 mt-1">{u.phone} | {u.email}</div><div className="mt-2 flex justify-end"><button onClick={async()=>{ if(!confirm((u.suspended?"정지를 해제":"정지")+"할까요?\n"+u.email)) return; try{ const r=await fetch("/api/admin/users/suspend",{method:"POST",headers:{"Content-Type":"application/json", ...authHeaders()},body:JSON.stringify({id:u.id, suspend:!u.suspended})}); const d=await r.json().catch(()=>({})); if(r.ok) loadAdmin(); else alert(d.error||"처리에 실패했습니다"); }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); } }} className={"text-[12px] px-3 py-1 rounded-full font-bold "+(u.suspended?"bg-black/5":"bg-red-50 text-red-600")}>{u.suspended?"정지 해제":"정지"}</button></div></div>)}</div></div></div>}
        </div>}
      </div>

      {forcePw && <div className="fixed inset-0 bg-black/50 z-[120] flex items-end justify-center p-4"><div className="bg-white rounded-[28px] w-full max-w-[400px] p-7 space-y-3">
        <h3 className="text-[20px] font-black">새 비밀번호를 설정해 주세요</h3>
        <p className="text-[12px] text-black/70">임시 비밀번호로 로그인하셨습니다. 새 비밀번호를 설정해야 계속 이용할 수 있습니다.</p>
        <input value={forcePw.tempPw} onChange={e=>setForcePw({...forcePw, tempPw:e.target.value})} type="password" placeholder="관리자가 알려준 임시 비밀번호" className="w-full bg-black/5 rounded-xl px-4 py-3.5 text-[14px] font-bold"/>
        <input value={forcePw.newPw} onChange={e=>setForcePw({...forcePw, newPw:e.target.value})} type="password" placeholder="새 비밀번호 (8자 이상, 영문+숫자)" className="w-full bg-black/5 rounded-xl px-4 py-3.5 text-[14px] font-bold"/>
        <input value={forcePw.newPw2} onChange={e=>setForcePw({...forcePw, newPw2:e.target.value})} type="password" placeholder="새 비밀번호 확인" className="w-full bg-black/5 rounded-xl px-4 py-3.5 text-[14px] font-bold"/>
        <button onClick={submitForcePw} className="w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">비밀번호 변경</button>
      </div></div>}
      {showAuth && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-end justify-center p-4"><div className="bg-white rounded-[28px] w-full max-w-[400px] p-7 max-h-[90vh] overflow-auto"><div className="flex justify-between"><h3 className="text-[20px] font-black">{showAuth==="signup"?"회원가입":"로그인"}</h3><button onClick={()=>setShowAuth(null)} className="w-8 h-8 bg-black/5 rounded-full">X</button></div>
        <div className="mt-6 space-y-3">
          {showAuth==="signup" && <><input value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})} placeholder="이름" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/><div><div className="text-[12px] font-bold text-black/70 mb-1">핸드폰 번호 (숫자만 입력)</div><input value={authForm.phone} onChange={e=>setAuthForm({...authForm,phone:formatPhone(e.target.value)})} inputMode="numeric" placeholder="010-1234-5678" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/></div></>}
          <input value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="이메일" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/>
          <input value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="비밀번호" type="password" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/>
          {showAuth==="signup" && <div><div className="text-[12px] font-bold text-black/70 mb-1">친구 추천 코드 (선택)</div><input value={authForm.referralCode} onChange={e=>setAuthForm({...authForm,referralCode:e.target.value})} placeholder="추천 코드 있으면 입력" className="w-full bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-[14px]"/><div className="text-[12px] text-amber-600 mt-1">추천 코드 입력하면 1,900포인트 혜택!</div></div>}
          {showAuth==="signup" && <label className="flex items-start gap-2 text-[12px] text-black/60"><input type="checkbox" checked={authForm.agree} onChange={e=>setAuthForm({...authForm,agree:e.target.checked})} className="mt-0.5"/><span>[필수] <a href="/terms" target="_blank" rel="noopener" className="underline font-bold">이용약관</a> 및 <a href="/privacy" target="_blank" rel="noopener" className="underline font-bold">개인정보 처리방침</a>에 동의합니다</span></label>}
          <button onClick={submitAuth} className="w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">{showAuth==="signup"?"가입하기":"로그인"}</button>
          {showAuth==="login" && <button onClick={()=>{setResetStep("request"); setResetEmail(authForm.email); setResetCode(""); setResetPw("");}} className="w-full text-[12px] text-black/70 underline">비밀번호를 잊으셨나요?</button>}
        </div>
      </div></div>}
      {resetStep && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[110] flex items-end justify-center p-4"><div className="bg-white rounded-[28px] w-full max-w-[400px] p-7 max-h-[90vh] overflow-auto">
        <div className="flex justify-between"><h3 className="text-[20px] font-black">비밀번호 재설정</h3><button onClick={()=>setResetStep(null)} className="w-8 h-8 bg-black/5 rounded-full">✕</button></div>
        <div className="mt-6 space-y-3">
          <input value={resetEmail} onChange={e=>setResetEmail(e.target.value)} disabled={resetStep==="confirm"} placeholder="가입한 이메일" className="w-full bg-gray-50 border rounded-2xl px-5 py-4 disabled:opacity-60"/>
          {resetStep==="request" && <button onClick={async()=>{
            try{
              const r=await fetch("/api/auth/reset/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:resetEmail})});
              const d=await r.json().catch(()=>({}));
              if(r.ok){ setResetStep("confirm"); alert(d.message||"인증번호를 보냈습니다"); }
              else alert(d.error||"요청에 실패했습니다");
            }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
          }} className="w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">인증번호 받기</button>}
          {resetStep==="confirm" && <>
            <input value={resetCode} onChange={e=>setResetCode(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="인증번호 6자리" inputMode="numeric" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/>
            <input value={resetPw} onChange={e=>setResetPw(e.target.value)} type="password" placeholder="새 비밀번호 (8자 이상, 영문+숫자)" className="w-full bg-gray-50 border rounded-2xl px-5 py-4"/>
            <button onClick={async()=>{
              try{
                const r=await fetch("/api/auth/reset/confirm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:resetEmail, code:resetCode, newPassword:resetPw})});
                const d=await r.json().catch(()=>({}));
                if(r.ok && d.ok){
                  alert("비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요");
                  setResetStep(null);
                  setAuthForm(prev=>({...prev, email:resetEmail, password:""}));
                  setShowAuth("login");
                } else alert(d.error||"변경에 실패했습니다");
              }catch(e){ alert("네트워크 오류입니다. 다시 시도해 주세요"); }
            }} className="w-full bg-[#3D2C00] text-white rounded-full py-4 font-bold">비밀번호 변경</button>
            <button onClick={()=>setResetStep("request")} className="w-full text-[12px] text-black/70 underline">인증번호 다시 받기</button>
          </>}
        </div>
      </div></div>}

      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t z-50 shadow-[0_-6px_24px_rgba(0,0,0,0.05)]"><div className="max-w-[480px] mx-auto px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-2"><div className="grid grid-cols-6 gap-0.5">
        {NAV.map(n=>{const on=tab===n.key; return (
          <button key={n.key} onClick={()=>setTab(n.key)} className="flex flex-col items-center pt-1 gap-0.5 relative">
            <TabIcon active={on} color={n.color}>{n.icon}</TabIcon>
            <span className="text-[14px] font-bold transition-colors" style={{color: on ? n.color : "#6B7280"}}>{n.label}</span>
            {n.key==="referral" && auth && myReferrals.length>0 && <span className="absolute top-0 right-3 w-2 h-2 bg-red-500 rounded-full"></span>}
          </button>
        ); })}
      </div>
      
      </div></div>
    </main>
  );
}
