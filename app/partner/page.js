"use client";
import { useState, useEffect } from "react";

// 대출 상담 파트너 전용 화면. 신청 → 관리자 승인 → 로그인 → 익명 리드 목록 → 열람(단가 기록)
const KEY = "fixcut_partner";
const PARTNER_ENABLED = false; // 대출모집인 검토 전까지 꺼 둠 (서버 설정 PARTNER_ENABLED와 함께 바꿔야 함)
const fmt = (n) => Number(n || 0).toLocaleString("ko-KR");

export default function PartnerPage(){
  const [mode, setMode] = useState("login");
  const [session, setSession] = useState(null); // {email, token}
  const [data, setData] = useState(null);       // {company, unitPrice, leads, viewedIds, monthCount, monthAmount}
  const [detail, setDetail] = useState(null);   // 열람한 리드 (이름·연락처 포함)
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });
  const [apply, setApply] = useState({ company: "", bizNo: "", contactName: "", email: "", password: "" });

  const authHeaders = (s) => ({ "Content-Type": "application/json", Authorization: "Bearer " + s.token });

  const loadLeads = async (s) => {
    try{
      const r = await fetch("/api/partner/leads?email=" + encodeURIComponent(s.email), { headers: authHeaders(s) });
      const d = await r.json().catch(() => ({}));
      if(r.status === 401){ logout(); setMsg("로그인이 만료되었습니다. 다시 로그인해 주세요."); return; }
      if(!r.ok || !d.ok){ setMsg(d.error || "목록을 불러오지 못했습니다"); return; }
      setData(d);
    }catch(e){ setMsg("네트워크 오류입니다"); }
  };

  useEffect(() => {
    try{
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if(saved && saved.token){ setSession(saved); loadLeads(saved); }
    }catch(e){}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = () => {
    try{ localStorage.removeItem(KEY); }catch(e){}
    setSession(null); setData(null); setDetail(null);
  };

  const doApply = async () => {
    setMsg("");
    try{
      const r = await fetch("/api/partner/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(apply) });
      const d = await r.json().catch(() => ({}));
      setMsg(d.ok ? d.message : (d.error || "신청하지 못했습니다"));
      if(d.ok){ setApply({ company: "", bizNo: "", contactName: "", email: "", password: "" }); setMode("login"); }
    }catch(e){ setMsg("네트워크 오류입니다"); }
  };

  const doLogin = async () => {
    setMsg("");
    try{
      const r = await fetch("/api/partner/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json().catch(() => ({}));
      if(!r.ok || !d.ok){ setMsg(d.error || "로그인하지 못했습니다"); return; }
      const s = { email: d.email, token: d.token };
      try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){}
      setSession(s); setForm({ email: "", password: "" });
      loadLeads(s);
    }catch(e){ setMsg("네트워크 오류입니다"); }
  };

  const openLead = async (leadId) => {
    setMsg("");
    try{
      const r = await fetch("/api/partner/leads/view", { method: "POST", headers: authHeaders(session), body: JSON.stringify({ email: session.email, leadId }) });
      const d = await r.json().catch(() => ({}));
      if(r.status === 401){ logout(); setMsg("로그인이 만료되었습니다. 다시 로그인해 주세요."); return; }
      if(!r.ok || !d.ok){ setMsg(d.error || "열람하지 못했습니다"); return; }
      setDetail(d.lead);
      loadLeads(session);
    }catch(e){ setMsg("네트워크 오류입니다"); }
  };

  const input = "w-full bg-gray-50 border rounded-xl px-3 py-3 text-[16px]";

  if(!PARTNER_ENABLED) return (
    <main className="min-h-screen bg-[#FFF9E6] flex items-center justify-center p-6">
      <div className="text-center"><div className="text-[18px] font-black">파트너 센터는 준비 중입니다</div><div className="text-[13px] text-black/70 mt-2">운영 준비가 끝나면 안내드릴게요.</div></div>
    </main>
  );
  return (
    <main className="min-h-screen bg-white px-4 py-6 max-w-[480px] mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-[22px] font-black">파트너 센터</h1>
        {session && <button onClick={logout} className="text-[12px] underline text-black/50">로그아웃</button>}
      </div>

      {!session && mode === "login" && (
        <div className="mt-6 space-y-3">
          <input value={form.email} onChange={e=>setForm({...form, email:e.target.value})} placeholder="담당자 이메일" className={input}/>
          <input value={form.password} onChange={e=>setForm({...form, password:e.target.value})} type="password" placeholder="비밀번호" className={input}/>
          <button onClick={doLogin} className="w-full bg-black text-white rounded-full py-3.5 font-bold">로그인</button>
          <button onClick={()=>{setMsg(""); setMode("apply");}} className="w-full text-[13px] text-black/60 underline">파트너 신청하기</button>
        </div>
      )}

      {!session && mode === "apply" && (
        <div className="mt-6 space-y-3">
          <div className="text-[13px] text-black/60">신청 후 관리자 승인을 받으면 로그인할 수 있어요.</div>
          <input value={apply.company} onChange={e=>setApply({...apply, company:e.target.value})} placeholder="회사명" className={input}/>
          <input value={apply.bizNo} onChange={e=>setApply({...apply, bizNo:e.target.value.replace(/\D/g,"").slice(0,10)})} placeholder="사업자번호 10자리" inputMode="numeric" className={input}/>
          <input value={apply.contactName} onChange={e=>setApply({...apply, contactName:e.target.value})} placeholder="담당자 이름" className={input}/>
          <input value={apply.email} onChange={e=>setApply({...apply, email:e.target.value})} placeholder="담당자 이메일 (로그인 아이디)" className={input}/>
          <input value={apply.password} onChange={e=>setApply({...apply, password:e.target.value})} type="password" placeholder="비밀번호 (8자 이상, 영문·숫자)" className={input}/>
          <button onClick={doApply} className="w-full bg-black text-white rounded-full py-3.5 font-bold">신청하기</button>
          <button onClick={()=>{setMsg(""); setMode("login");}} className="w-full text-[13px] text-black/60 underline">로그인으로 돌아가기</button>
        </div>
      )}

      {msg && <div className="mt-4 text-[13px] text-red-500">{msg}</div>}

      {session && data && (
        <div className="mt-6 space-y-4">
          <div className="rounded-2xl bg-black text-white p-4">
            <div className="text-[13px] text-white/60">{data.company}</div>
            <div className="text-[16px] font-black mt-1">리드 1건 열람 단가 {fmt(data.unitPrice)}원</div>
            <div className="text-[12px] text-white/70 mt-1">이번 달 열람 {data.monthCount}건 · {fmt(data.monthAmount)}원 (월말 정산)</div>
          </div>

          {detail && (
            <div className="rounded-2xl border-2 border-black p-4 space-y-1 text-[14px]">
              <div className="font-black">열람한 리드 #{detail.id}</div>
              <div>이름: {detail.name}</div>
              <div>연락처: {detail.phone}</div>
              <div>이메일: {detail.email}</div>
              <div className="text-[12px] text-black/50">{detail.loanKinds} {detail.loanCount}건 · {detail.amountBand} · {detail.rateBand}</div>
              <button onClick={()=>setDetail(null)} className="text-[12px] underline text-black/50">닫기</button>
            </div>
          )}

          <div className="text-[13px] font-black">최근 30일 대출 상담 리드</div>
          {data.leads.length === 0 && <div className="text-[13px] text-black/40 py-6 text-center">아직 리드가 없습니다</div>}
          {data.leads.map(l => {
            const opened = data.viewedIds.includes(l.id);
            return (
              <div key={l.id} className="border rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <div className="font-bold text-[14px]">{l.loan_kinds} {l.loan_count}건</div>
                  <div className="text-[11px] text-black/40">{new Date(l.created_at).toLocaleDateString("ko-KR")}</div>
                </div>
                <div className="text-[13px] text-black/70">금액 {l.amount_band} · 금리 {l.rate_band}</div>
                <button onClick={()=>openLead(l.id)} className={"w-full rounded-full py-2.5 font-bold text-[13px] " + (opened ? "bg-black/5 text-black/60" : "bg-black text-white")}>
                  {opened ? "다시 보기 (추가 과금 없음)" : "열람하기 (" + fmt(data.unitPrice) + "원)"}
                </button>
              </div>
            );
          })}
          <div className="text-[11px] text-black/40">열람 기록은 월말에 정산됩니다. 이름과 연락처는 열람한 건에만 표시됩니다.</div>
        </div>
      )}
    </main>
  );
}
