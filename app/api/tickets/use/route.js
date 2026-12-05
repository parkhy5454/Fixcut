import { neon } from "@neondatabase/serverless";
import { ensureFeatureTables, loadMember } from "../../auth/member.js";

// 열람권 1장 사용: 30일 열람 권한을 준다 (포인트 3,900P 차감과 같은 효과, 포인트를 쓰지 않음)
export async function POST(req){
  try{
    const email = ((await req.json().catch(() => ({}))).email || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    // 열람권 차감과 열람 기록을 한 번의 쿼리로 처리해 중복 사용을 막는다
    const used = await sql`
      WITH dec AS (UPDATE report_tickets SET count=count-1 WHERE LOWER(email)=${email} AND count>0 RETURNING email)
      INSERT INTO point_ledger (email, reason, amount, status, confirmed_at)
      SELECT email, 'report_unlock', 0, 'confirmed', NOW() FROM dec RETURNING id`;
    if(used.length === 0) return Response.json({ok:false, error:"보유한 열람권이 없습니다"}, {status:402});
    const left = await sql`SELECT count FROM report_tickets WHERE LOWER(email)=${email}`;
    return Response.json({ok:true, tickets: left[0]?.count ?? 0});
  }catch(e){ console.error("ticket use", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
