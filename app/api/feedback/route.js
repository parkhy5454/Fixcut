import { neon } from "@neondatabase/serverless";
import { ensureFeatureTables, loadMember } from "../auth/member.js";
import { allowRequest } from "../auth/ratelimit.js";

// 앱 안 문의·건의·버그 신고·개선 요청 (로그인한 회원만, 1시간에 5건까지)
const CATEGORIES = ["문의", "건의", "버그 신고", "개선 요청"];

// 내가 보낸 문의와 답변 목록
export async function GET(req){
  try{
    const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    const rows = await sql`SELECT id, category, body, status, answer, answered_at, created_at FROM feedback WHERE LOWER(email)=${email} ORDER BY id DESC LIMIT 50`;
    return Response.json({ok:true, items: rows});
  }catch(e){ console.error("feedback get", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}

export async function POST(req){
  try{
    const body = await req.json().catch(() => ({}));
    const email = (body.email || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    if(!(await allowRequest(req, sql, "feedback", 5, 3600))) return Response.json({ok:false, error:"잠시 후 다시 시도해 주세요"}, {status:429});
    const category = CATEGORIES.includes(body.category) ? body.category : null;
    const text = (body.body || "").trim();
    if(!category) return Response.json({ok:false, error:"유형을 선택해 주세요"}, {status:400});
    if(text.length < 5 || text.length > 1000) return Response.json({ok:false, error:"내용은 5자 이상 1,000자 이하로 입력해 주세요"}, {status:400});
    await sql`INSERT INTO feedback (email, category, body) VALUES (${email}, ${category}, ${text})`;
    return Response.json({ok:true});
  }catch(e){ console.error("feedback", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
