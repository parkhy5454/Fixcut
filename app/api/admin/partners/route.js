import { neon } from "@neondatabase/serverless";
import { verifyAdmin } from "../../auth/admin.js";
import { writeAudit } from "../../auth/audit.js";

// 대출 리드 파트너 관리 (관리자 전용). 파트너는 일반 회원가입으로 만들 수 없고 관리자가 등록한다.
async function ensurePartners(sql){
  await sql`CREATE TABLE IF NOT EXISTS partners (
    id SERIAL PRIMARY KEY,
    company TEXT NOT NULL,
    biz_no TEXT NOT NULL UNIQUE,
    contact_email TEXT NOT NULL,
    unit_price INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`;
}

export async function GET(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensurePartners(v.sql);
    const partners = await v.sql`SELECT id, company, biz_no, contact_email, unit_price, status, created_at FROM partners ORDER BY id DESC`;
    return Response.json({ok:true, partners});
  }catch(e){
    console.error("partners list", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}

export async function POST(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensurePartners(v.sql);
    const body = await req.json().catch(() => ({}));
    const company = String(body.company || "").trim();
    const bizNo = String(body.bizNo || "").replace(/\D/g, "");
    const email = String(body.email || "").trim().toLowerCase();
    const unitPrice = Number(body.unitPrice);
    if(!company || company.length > 60) return Response.json({ok:false, error:"회사명을 입력해 주세요"}, {status:400});
    if(!/^\d{10}$/.test(bizNo)) return Response.json({ok:false, error:"사업자번호 10자리를 입력해 주세요"}, {status:400});
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Response.json({ok:false, error:"담당자 이메일을 확인해 주세요"}, {status:400});
    if(!Number.isInteger(unitPrice) || unitPrice < 0 || unitPrice > 1000000) return Response.json({ok:false, error:"리드 단가는 0~1,000,000원 사이로 입력해 주세요"}, {status:400});
    try{
      const rows = await v.sql`INSERT INTO partners (company, biz_no, contact_email, unit_price) VALUES (${company}, ${bizNo}, ${email}, ${unitPrice}) RETURNING id, company, biz_no, contact_email, unit_price, status, created_at`;
      const adminEmail = (req.headers.get("x-user-email") || "").trim().toLowerCase();
      await writeAudit(v.sql, adminEmail, "partner_create", email, `${company} 단가 ${unitPrice}원`);
      return Response.json({ok:true, partner: rows[0]});
    }catch(dupErr){
      if(String(dupErr).includes("partners_biz_no_key") || String(dupErr).includes("23505")) return Response.json({ok:false, error:"이미 등록된 사업자번호입니다"}, {status:409});
      throw dupErr;
    }
  }catch(e){
    console.error("partners create", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}

export async function PATCH(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensurePartners(v.sql);
    const body = await req.json().catch(() => ({}));
    const id = Number(body.id);
    if(!Number.isInteger(id)) return Response.json({ok:false, error:"파트너 ID가 올바르지 않습니다"}, {status:400});
    const unitPrice = body.unitPrice === undefined ? null : Number(body.unitPrice);
    if(unitPrice !== null && (!Number.isInteger(unitPrice) || unitPrice < 0 || unitPrice > 1000000)) return Response.json({ok:false, error:"리드 단가가 올바르지 않습니다"}, {status:400});
    const status = body.status === undefined ? null : String(body.status);
    if(status !== null && status !== "active" && status !== "paused") return Response.json({ok:false, error:"상태 값이 올바르지 않습니다"}, {status:400});
    const rows = await v.sql`UPDATE partners SET unit_price = COALESCE(${unitPrice}, unit_price), status = COALESCE(${status}, status) WHERE id = ${id} RETURNING id, company, biz_no, contact_email, unit_price, status, created_at`;
    if(rows.length === 0) return Response.json({ok:false, error:"파트너를 찾을 수 없습니다"}, {status:404});
    const adminEmail = (req.headers.get("x-user-email") || "").trim().toLowerCase();
    await writeAudit(v.sql, adminEmail, "partner_update", rows[0].contact_email, `단가 ${rows[0].unit_price}원, 상태 ${rows[0].status}`);
    return Response.json({ok:true, partner: rows[0]});
  }catch(e){
    console.error("partners update", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
