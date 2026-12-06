import { neon } from "@neondatabase/serverless";
import { ensureFeatureTables } from "../../auth/member.js";
import { sendMail } from "../../auth/mail.js";
import { GET as ratesGet } from "../../rates/route.js";

// 매일 실행 (vercel.json). 1) 보관 기간이 지난 데이터 정리 2) 대출 금리 변화 알림
// Authorization: Bearer CRON_SECRET 이 맞아야 실행된다.
const WATCH_KINDS = ["mortgage", "credit"];
const CHANGE_THRESHOLD = 0.1; // 0.1%p 이상 바뀌었을 때만 알린다

// 금리 응답에서 시장 최저 금리 한 개를 뽑는다.
// 주택담보: summary.benchmarkRate / benchmarkProduct
// 신용대출: summary.byCb[CB][점수구간] 중 가장 낮은 금리
function pickBestRate(kind, s){
  if(!s) return null;
  if(kind === "mortgage"){
    const r = Number(s.benchmarkRate);
    return r ? { rate: r, company: "", product: s.benchmarkProduct || "" } : null;
  }
  let best = null;
  for(const cb of Object.values(s.byCb || {})){
    for(const b of Object.values(cb || {})){
      if(b && b.rate && (!best || b.rate < best.rate)){
        best = { rate: Number(b.rate), company: b.company || "", product: b.product || "" };
      }
    }
  }
  return best;
}

export async function GET(req){
  if(!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`){
    return Response.json({ok:false}, {status:401});
  }
  if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"DB 설정 없음"}, {status:503});
  const sql = neon(process.env.DATABASE_URL);
  await ensureFeatureTables(sql);
  const report = {};

  // 1) 보관 기간 정리
  // IP 해시는 90일 뒤 지운다 (추천 남용 감시가 필요한 기간만 보관)
  report.ipUsersCleared = (await sql`UPDATE users SET signup_ip_hash=NULL WHERE signup_ip_hash IS NOT NULL AND terms_agreed_at < NOW() - INTERVAL '90 days' RETURNING id`).length;
  report.ipReferralsCleared = (await sql`UPDATE referrals SET ip_hash=NULL WHERE ip_hash IS NOT NULL AND created_at < NOW() - INTERVAL '90 days' RETURNING id`).length;
  // 요청 제한 기록은 1일이면 충분하다
  await sql`CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(), count INT NOT NULL DEFAULT 0)`;
  report.rateLimitsCleared = (await sql`DELETE FROM rate_limits WHERE window_start < NOW() - INTERVAL '1 day' RETURNING key`).length;

  // 2) 금리 변화 알림
  report.alerts = [];
  for(const kind of WATCH_KINDS){
    try{
      const res = await ratesGet(new Request(`http://localhost/api/rates?type=${kind}`));
      const d = await res.json();
      const best = pickBestRate(kind, d.summary);
      if(!best?.rate) continue;
      const prev = (await sql`SELECT rate FROM rate_snapshots WHERE kind=${kind}`)[0];
      const rate = Number(best.rate);
      await sql`INSERT INTO rate_snapshots (kind, rate, company, product) VALUES (${kind}, ${rate}, ${best.company || ""}, ${best.product || ""})
        ON CONFLICT (kind) DO UPDATE SET rate=${rate}, company=${best.company || ""}, product=${best.product || ""}, checked_at=NOW()`;
      if(!prev || prev.rate === null || Math.abs(Number(prev.rate) - rate) < CHANGE_THRESHOLD) continue;
      const label = kind === "mortgage" ? "주택담보대출" : "개인신용대출";
      const users = await sql`SELECT email, name FROM users WHERE alert_opt_in=TRUE AND suspended_at IS NULL`;
      let sent = 0;
      for(const u of users){
        try{
          await sendMail({to: u.email, subject: `${label} 최저 금리가 바뀌었어요`, html: `<p>${u.name}님, ${label} 최저 금리가 ${Number(prev.rate).toFixed(2)}%에서 ${rate.toFixed(2)}%로 바뀌었어요.</p><p>Fixcut에서 내 대출 조건을 다시 확인해 보세요.</p><p style="color:#888;font-size:12px">알림 수신을 끄려면 앱 설정에서 변경할 수 있어요.</p>`});
          sent++;
        }catch(e){ console.error("alert mail", e); }
      }
      report.alerts.push({kind, from: Number(prev.rate), to: rate, sent});
    }catch(e){ console.error("rate watch", kind, e); }
  }
  return Response.json({ok:true, report});
}
