import { verifyAdmin } from "../../auth/admin.js";
import { writeAudit } from "../../auth/audit.js";
import { ensureTables } from "../../auth/referral.js";

// 보류된 추천 포인트 목록 (관리자만). 승인하면 대기 포인트로 바뀌고, 반려하면 적립되지 않는다.
export async function GET(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status, headers:{}});
    await ensureTables(v.sql);
    const rows = await v.sql`
      SELECT id, email, ref_email, reason, amount, hold_reason, created_at
      FROM point_ledger WHERE status='held' ORDER BY id DESC LIMIT 200`;
    return Response.json({ok:true, holds: rows});
  }catch(e){ console.error("holds list", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}

export async function POST(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureTables(v.sql);
    const { id, action } = await req.json().catch(() => ({}));
    const rowId = Number(id);
    if(!rowId || !["release","reject"].includes(action)) return Response.json({ok:false, error:"잘못된 요청입니다"}, {status:400});
    const rows = await v.sql`SELECT id, email, reason, amount FROM point_ledger WHERE id=${rowId} AND status='held' LIMIT 1`;
    if(rows.length === 0) return Response.json({ok:false, error:"보류 내역을 찾을 수 없습니다"}, {status:404});
    if(action === "release"){
      await v.sql`UPDATE point_ledger SET status='pending' WHERE id=${rowId}`;
    }else{
      await v.sql`UPDATE point_ledger SET status='rejected' WHERE id=${rowId}`;
    }
    await writeAudit(v.sql, v.email, action === "release" ? "hold_release" : "hold_reject", rows[0].email, `${rows[0].reason} ${rows[0].amount}P`);
    return Response.json({ok:true});
  }catch(e){ console.error("holds action", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
