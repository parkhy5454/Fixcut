import { neon } from "@neondatabase/serverless";
import { ensureFeatureTables, loadMember } from "../auth/member.js";

// 금리 변화 알림 수신 여부 (무료, 이메일)
export async function GET(req){
  try{
    const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    const rows = await sql`SELECT alert_opt_in FROM users WHERE id=${m.user.id}`;
    return Response.json({ok:true, optIn: rows[0].alert_opt_in === true});
  }catch(e){ console.error("alerts get", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}

export async function POST(req){
  try{
    const { email: raw, optIn } = await req.json().catch(() => ({}));
    const email = (raw || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    await sql`UPDATE users SET alert_opt_in=${optIn === true} WHERE id=${m.user.id}`;
    return Response.json({ok:true, optIn: optIn === true});
  }catch(e){ console.error("alerts post", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
