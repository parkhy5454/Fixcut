import { verifyAdmin } from "../../auth/admin.js";
import { ensureFeatureTables } from "../../auth/member.js";

// 관리자: 접수된 문의 목록 조회와 처리 완료 표시
export async function GET(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureFeatureTables(v.sql);
    const rows = await v.sql`SELECT id, email, category, body, status, created_at FROM feedback ORDER BY id DESC LIMIT 200`;
    return Response.json({ok:true, items: rows});
  }catch(e){ console.error("feedback list", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}

export async function POST(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureFeatureTables(v.sql);
    const { id, status } = await req.json().catch(() => ({}));
    if(!Number(id) || !["open","done"].includes(status)) return Response.json({ok:false, error:"잘못된 요청입니다"}, {status:400});
    await v.sql`UPDATE feedback SET status=${status} WHERE id=${Number(id)}`;
    return Response.json({ok:true});
  }catch(e){ console.error("feedback update", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
