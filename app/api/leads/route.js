import { PARTNER_ENABLED, partnerOff } from "../partner/gate.js";
import { neon } from "@neondatabase/serverless";
import { checkSession } from "../auth/password.js";
import { encryptField, openPhone, ensureUserColumns } from "../auth/crypto.js";
import { ensurePartnerTables, amountBand, rateBand, LOAN_LABEL } from "../partner/lib.js";

// 회원이 대출 상담을 신청한다. 이름·연락처는 암호화해서 저장하고, 파트너에게는 열람 전까지 보이지 않는다.
export async function POST(req){
    if(!PARTNER_ENABLED) return partnerOff();
  try{
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    await ensureUserColumns(sql);
    await ensurePartnerTables(sql);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    if(!email) return Response.json({ok:false, error:"email 필요"}, {status:400});
    const users = await sql`SELECT id, password, name, phone, phone_enc, suspended_at FROM users WHERE LOWER(email)=${email} LIMIT 1`;
    if(users.length === 0 || !checkSession(req, email, users[0].password)) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    if(users[0].suspended_at) return Response.json({ok:false, error:"이용이 정지된 계정입니다"}, {status:403});
    if(body.consent !== true) return Response.json({ok:false, error:"이름과 연락처를 대출 상담 파트너에게 제공하는 데 동의해 주세요"}, {status:400});
    const loans = (Array.isArray(body.loans) ? body.loans : [])
      .map(l => ({ kind: String(l.kind || ""), amount: Number(l.amount), rate: Number(l.rate) }))
      .filter(l => LOAN_LABEL[l.kind] && l.amount > 0 && l.rate > 0);
    if(loans.length === 0) return Response.json({ok:false, error:"대출 정보를 입력한 뒤 신청해 주세요"}, {status:400});
    const recent = await sql`SELECT 1 FROM leads WHERE LOWER(user_email)=${email} AND created_at > NOW() - INTERVAL '7 days' LIMIT 1`;
    if(recent.length > 0) return Response.json({ok:false, error:"최근 7일 안에 이미 신청하셨습니다"}, {status:409});
    const total = loans.reduce((a, l) => a + l.amount, 0);
    const kinds = [...new Set(loans.map(l => LOAN_LABEL[l.kind]))].join("·");
    const rates = loans.map(l => l.rate);
    const phone = openPhone(users[0]);
    await sql`INSERT INTO leads (user_email, loan_kinds, loan_count, amount_band, rate_band, name_enc, phone_enc, email_enc)
      VALUES (${email}, ${kinds}, ${loans.length}, ${amountBand(total)}, ${rateBand(Math.min(...rates), Math.max(...rates))},
        ${encryptField(users[0].name || "")}, ${encryptField(phone || "")}, ${encryptField(email)})`;
    return Response.json({ok:true, message:"상담 신청이 접수되었습니다. 파트너가 연락드릴 수 있어요."});
  }catch(e){
    console.error("lead create", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
