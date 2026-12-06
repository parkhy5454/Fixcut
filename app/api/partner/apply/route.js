import { PARTNER_ENABLED, partnerOff } from "../gate.js";
import { neon } from "@neondatabase/serverless";
import { hashPassword, validatePassword } from "../../auth/password.js";
import { allowRequest } from "../../auth/ratelimit.js";
import { ensurePartnerTables } from "../lib.js";

// 파트너 가입 신청. 바로 활성화되지 않고 관리자 승인 후 로그인할 수 있다.
export async function POST(req){
    if(!PARTNER_ENABLED) return partnerOff();
  try{
    if(!process.env.DATABASE_URL) return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    const sql = neon(process.env.DATABASE_URL);
    if(!(await allowRequest(req, sql, "partner_apply", 5, 600))) return Response.json({ok:false, error:"요청이 너무 많습니다. 잠시 후 다시 시도해 주세요"}, {status:429});
    await ensurePartnerTables(sql);
    const body = await req.json().catch(() => ({}));
    const company = String(body.company || "").trim();
    const bizNo = String(body.bizNo || "").replace(/\D/g, "");
    const contactName = String(body.contactName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if(!company || company.length > 60) return Response.json({ok:false, error:"회사명을 입력해 주세요"}, {status:400});
    if(!/^\d{10}$/.test(bizNo)) return Response.json({ok:false, error:"사업자번호 10자리를 입력해 주세요"}, {status:400});
    if(!contactName) return Response.json({ok:false, error:"담당자 이름을 입력해 주세요"}, {status:400});
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Response.json({ok:false, error:"담당자 이메일을 확인해 주세요"}, {status:400});
    const pwError = validatePassword(password);
    if(pwError) return Response.json({ok:false, error:pwError}, {status:400});
    try{
      await sql`INSERT INTO partners (company, biz_no, contact_email, contact_name, password, status, unit_price)
        VALUES (${company}, ${bizNo}, ${email}, ${contactName}, ${hashPassword(password)}, 'pending', 3000)`;
    }catch(dupErr){
      const msg = String(dupErr);
      if(msg.includes("partners_biz_no_key")) return Response.json({ok:false, error:"이미 신청된 사업자번호입니다"}, {status:409});
      if(msg.includes("partners_email_key")) return Response.json({ok:false, error:"이미 신청된 이메일입니다"}, {status:409});
      throw dupErr;
    }
    return Response.json({ok:true, message:"신청이 접수되었습니다. 관리자 승인 후 로그인할 수 있어요."});
  }catch(e){
    console.error("partner apply", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
