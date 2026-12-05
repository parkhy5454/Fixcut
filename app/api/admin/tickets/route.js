import { verifyAdmin } from "../../auth/admin.js";
import { writeAudit } from "../../auth/audit.js";
import { ensureFeatureTables } from "../../auth/member.js";

// 열람권 수동 지급 (결제 연동 전 이벤트·보상용). 결제 완료 후 자동 지급은 결제 연동과 함께 붙인다.
export async function POST(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureFeatureTables(v.sql);
    const { email: raw, count } = await req.json().catch(() => ({}));
    const email = (raw || "").trim().toLowerCase();
    const n = Math.floor(Number(count));
    if(!email || !(n >= 1 && n <= 100)) return Response.json({ok:false, error:"이메일과 1~100 사이 장수를 입력해 주세요"}, {status:400});
    const exists = await v.sql`SELECT id FROM users WHERE LOWER(email)=${email} LIMIT 1`;
    if(!exists.length) return Response.json({ok:false, error:"가입된 회원이 아닙니다"}, {status:404});
    const rows = await v.sql`INSERT INTO report_tickets (email, count) VALUES (${email}, ${n}) ON CONFLICT (email) DO UPDATE SET count = report_tickets.count + ${n} RETURNING count`;
    await writeAudit(v.sql, v.email, "ticket_grant", email, `열람권 ${n}장 지급`);
    return Response.json({ok:true, tickets: rows[0].count});
  }catch(e){ console.error("ticket grant", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
