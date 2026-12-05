import { neon } from "@neondatabase/serverless";
import { checkSession } from "../../auth/password.js";
import { ensureTables } from "../../auth/referral.js";
// 포인트로 상세 리포트 열람 (30일). 잔액 확인과 차감을 한 번의 INSERT로 처리해 중복 차감을 막는다
const UNLOCK_COST = 3900;
export async function POST(req){
  try{
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    if(!email) return Response.json({ok:false, error:"email 필요"}, {status:400});
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    await ensureTables(sql);
    const users = await sql`SELECT id, password, suspended_at FROM users WHERE LOWER(email)=${email} LIMIT 1`;
    if(users.length === 0 || !checkSession(req, email, users[0].password)) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    if(users[0].suspended_at) return Response.json({ok:false, error:"이용이 정지된 계정입니다"}, {status:403});
    const inserted = await sql`
      INSERT INTO point_ledger (email, reason, amount, status, confirmed_at)
      SELECT ${email}, 'report_unlock', ${-UNLOCK_COST}, 'confirmed', NOW()
      WHERE (SELECT COALESCE(SUM(amount),0) FROM point_ledger WHERE LOWER(email)=${email} AND status='confirmed' AND (expires_at IS NULL OR expires_at > NOW())) >= ${UNLOCK_COST}
      RETURNING id`;
    if(inserted.length === 0) return Response.json({ok:false, error:"포인트가 부족해요"}, {status:402});
    const bal = await sql`SELECT COALESCE(SUM(amount),0)::int AS balance FROM point_ledger WHERE LOWER(email)=${email} AND status='confirmed' AND (expires_at IS NULL OR expires_at > NOW())`;
    return Response.json({ok:true, balance: bal[0].balance});
  }catch(e){
    console.error("points unlock", e);
    return Response.json({ok:false, error:"열람 처리 중 오류가 발생했어요"}, {status:500});
  }
}
