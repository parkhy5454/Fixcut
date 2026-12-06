import { verifyAdmin } from "../../auth/admin.js";
import { ensureFeatureTables } from "../../auth/member.js";
import { sendMail } from "../../auth/mail.js";
import { writeAudit } from "../../auth/audit.js";

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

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
    const { id, status, answer } = await req.json().catch(() => ({}));
    if(!Number(id)) return Response.json({ok:false, error:"잘못된 요청입니다"}, {status:400});
    if(typeof answer === "string"){
      const text = answer.trim();
      if(text.length < 2 || text.length > 2000) return Response.json({ok:false, error:"답변은 2자 이상 2,000자 이하로 입력해 주세요"}, {status:400});
      const rows = await v.sql`UPDATE feedback SET answer=${text}, answered_at=NOW(), status='done' WHERE id=${Number(id)} RETURNING email, category`;
      if(!rows.length) return Response.json({ok:false, error:"문의를 찾을 수 없습니다"}, {status:404});
      try{
        await sendMail({to: rows[0].email, subject: "[Fixcut] 문의에 답변이 등록되었어요", html: `<p>보내 주신 「${esc(rows[0].category)}」에 답변이 등록되었어요.</p><div style="white-space:pre-wrap;border-left:3px solid #FFD23F;padding-left:12px">${esc(text)}</div><p style="color:#888;font-size:12px">앱의 설정 › 문의·건의·버그 신고에서도 확인할 수 있어요.</p>`});
      }catch(e){ console.error("answer mail", e); }
      await writeAudit(v.sql, v.email, "feedback_answer", rows[0].email, `문의 ${Number(id)} 답변`);
      return Response.json({ok:true, mailed: true});
    }
    if(!["open","done"].includes(status)) return Response.json({ok:false, error:"잘못된 요청입니다"}, {status:400});
    await v.sql`UPDATE feedback SET status=${status} WHERE id=${Number(id)}`;
    return Response.json({ok:true});
  }catch(e){ console.error("feedback update", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
