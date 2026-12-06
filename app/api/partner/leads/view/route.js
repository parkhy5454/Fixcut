import { PARTNER_ENABLED, partnerOff } from "../../gate.js";
import { neon } from "@neondatabase/serverless";
import { decryptField } from "../../../auth/crypto.js";
import { ensurePartnerTables, partnerSession } from "../../lib.js";

// 리드 열람. 처음 열 때만 단가가 기록되고, 같은 리드를 다시 열면 추가 과금이 없다.
export async function POST(req){
    if(!PARTNER_ENABLED) return partnerOff();
  try{
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    await ensurePartnerTables(sql);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const leadId = Number(body.leadId);
    const partner = await partnerSession(req, sql, email);
    if(!partner) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    if(!Number.isInteger(leadId)) return Response.json({ok:false, error:"리드 번호가 올바르지 않습니다"}, {status:400});
    const leads = await sql`SELECT id, loan_kinds, loan_count, amount_band, rate_band, created_at, name_enc, phone_enc, email_enc FROM leads
      WHERE id=${leadId} AND created_at > NOW() - INTERVAL '30 days' LIMIT 1`;
    if(leads.length === 0) return Response.json({ok:false, error:"리드를 찾을 수 없습니다"}, {status:404});
    await sql`INSERT INTO partner_views (partner_id, lead_id, unit_price) VALUES (${partner.id}, ${leadId}, ${partner.unit_price})
      ON CONFLICT (partner_id, lead_id) DO NOTHING`;
    const l = leads[0];
    return Response.json({ok:true, lead:{
      id: l.id, loanKinds: l.loan_kinds, loanCount: l.loan_count, amountBand: l.amount_band, rateBand: l.rate_band,
      name: decryptField(l.name_enc), phone: decryptField(l.phone_enc), email: decryptField(l.email_enc)
    }});
  }catch(e){
    console.error("partner view", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
