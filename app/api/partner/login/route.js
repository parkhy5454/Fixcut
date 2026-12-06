import { PARTNER_ENABLED, partnerOff } from "../gate.js";
import { neon } from "@neondatabase/serverless";
import { verifyPassword, makeSessionToken } from "../../auth/password.js";
import { allowRequest } from "../../auth/ratelimit.js";
import { ensurePartnerTables } from "../lib.js";

export async function POST(req){
    if(!PARTNER_ENABLED) return partnerOff();
  try{
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    if(!(await allowRequest(req, sql, "partner_login", 10, 600))) return Response.json({ok:false, error:"로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요"}, {status:429});
    await ensurePartnerTables(sql);
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rows = await sql`SELECT company, contact_email, password, status FROM partners WHERE LOWER(contact_email)=${email} LIMIT 1`;
    if(rows.length === 0 || !verifyPassword(password, rows[0].password)) return Response.json({ok:false, error:"이메일 또는 비밀번호가 맞지 않습니다"}, {status:401});
    if(rows[0].status === "pending") return Response.json({ok:false, error:"승인 대기 중입니다. 관리자 승인 후 로그인할 수 있어요."}, {status:403});
    if(rows[0].status !== "active") return Response.json({ok:false, error:"이용이 중지된 계정입니다"}, {status:403});
    return Response.json({ok:true, token: makeSessionToken(email, rows[0].password), email, company: rows[0].company});
  }catch(e){
    console.error("partner login", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
