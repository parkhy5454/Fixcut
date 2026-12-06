import { PARTNER_ENABLED, partnerOff } from "../gate.js";
import { neon } from "@neondatabase/serverless";
import { ensurePartnerTables, partnerSession } from "../lib.js";

// 파트너 대시보드: 최근 30일 리드의 익명 요약만 내려준다 (이름·연락처·이메일은 포함하지 않는다)
export async function GET(req){
    if(!PARTNER_ENABLED) return partnerOff();
  try{
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    await ensurePartnerTables(sql);
    const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
    const partner = await partnerSession(req, sql, email);
    if(!partner) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const leads = await sql`SELECT id, loan_kinds, loan_count, amount_band, rate_band, created_at FROM leads
      WHERE created_at > NOW() - INTERVAL '30 days' ORDER BY id DESC LIMIT 100`;
    const viewed = await sql`SELECT lead_id FROM partner_views WHERE partner_id=${partner.id}`;
    const month = await sql`SELECT COUNT(*)::int AS cnt, COALESCE(SUM(unit_price),0)::int AS amount FROM partner_views
      WHERE partner_id=${partner.id} AND viewed_at >= date_trunc('month', NOW())`;
    return Response.json({ok:true, company: partner.company, unitPrice: partner.unit_price, leads,
      viewedIds: viewed.map(v => v.lead_id), monthCount: month[0].cnt, monthAmount: month[0].amount});
  }catch(e){
    console.error("partner leads", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
