import { neon } from "@neondatabase/serverless";
import { verifyAdmin } from "../../auth/admin.js";
import { writeAudit } from "../../auth/audit.js";
import { ensurePartnerTables } from "../../partner/lib.js";

// 파트너 승인 관리 (관리자 전용). 파트너는 직접 신청하고 관리자가 승인·반려·중지한다.
export async function GET(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensurePartnerTables(v.sql);
    const partners = await v.sql`SELECT p.id, p.company, p.biz_no, p.contact_name, p.contact_email, p.unit_price, p.status, p.created_at,
      (SELECT COUNT(*)::int FROM partner_views pv WHERE pv.partner_id = p.id AND pv.viewed_at >= date_trunc('month', NOW())) AS month_count,
      (SELECT COALESCE(SUM(pv.unit_price),0)::int FROM partner_views pv WHERE pv.partner_id = p.id AND pv.viewed_at >= date_trunc('month', NOW())) AS month_amount
      FROM partners p ORDER BY (p.status='pending') DESC, p.id DESC`;
    return Response.json({ok:true, partners});
  }catch(e){
    console.error("partners list", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}

export async function PATCH(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensurePartnerTables(v.sql);
    const body = await req.json().catch(() => ({}));
    const id = Number(body.id);
    if(!Number.isInteger(id)) return Response.json({ok:false, error:"파트너 ID가 올바르지 않습니다"}, {status:400});
    const unitPrice = body.unitPrice === undefined ? null : Number(body.unitPrice);
    if(unitPrice !== null && (!Number.isInteger(unitPrice) || unitPrice < 0 || unitPrice > 1000000)) return Response.json({ok:false, error:"리드 단가가 올바르지 않습니다"}, {status:400});
    const status = body.status === undefined ? null : String(body.status);
    if(status !== null && !["active","paused","rejected"].includes(status)) return Response.json({ok:false, error:"상태 값이 올바르지 않습니다"}, {status:400});
    const rows = await v.sql`UPDATE partners SET unit_price = COALESCE(${unitPrice}, unit_price), status = COALESCE(${status}, status),
      approved_at = CASE WHEN ${status} = 'active' AND approved_at IS NULL THEN NOW() ELSE approved_at END
      WHERE id = ${id} RETURNING id, company, contact_email, unit_price, status`;
    if(rows.length === 0) return Response.json({ok:false, error:"파트너를 찾을 수 없습니다"}, {status:404});
    const adminEmail = (req.headers.get("x-user-email") || "").trim().toLowerCase();
    await writeAudit(v.sql, adminEmail, "partner_update", rows[0].contact_email, `${rows[0].company} · 단가 ${rows[0].unit_price}원 · 상태 ${rows[0].status}`);
    return Response.json({ok:true, partner: rows[0]});
  }catch(e){
    console.error("partners update", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
