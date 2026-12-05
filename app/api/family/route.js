import { neon } from "@neondatabase/serverless";
import { ensureFeatureTables, loadMember, maskEmail } from "../auth/member.js";
import { sendMail } from "../auth/mail.js";

// 가족 합산: 서로 수락한 가족끼리만 최근 진단의 절약 가능 금액을 한 화면에 모은다
async function latestTotal(sql, email){
  const r = await sql`SELECT total FROM savings WHERE LOWER(email)=${email} ORDER BY id DESC LIMIT 1`;
  return r[0]?.total ?? null;
}

export async function GET(req){
  try{
    const email = (new URL(req.url).searchParams.get("email") || "").trim().toLowerCase();
    if(!email || !process.env.DATABASE_URL) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:401});
    const sql = neon(process.env.DATABASE_URL);
    await ensureFeatureTables(sql);
    const m = await loadMember(req, sql, email);
    if(!m.ok) return Response.json({ok:false, error:"로그인이 필요합니다"}, {status:m.status});
    const links = await sql`SELECT id, owner_email, member_email, status FROM family_links WHERE owner_email=${email} OR member_email=${email} ORDER BY id DESC`;
    const members = [];
    for(const l of links){
      const outgoing = l.owner_email === email;
      const other = outgoing ? l.member_email : l.owner_email;
      const u = await sql`SELECT name FROM users WHERE LOWER(email)=${other} LIMIT 1`;
      members.push({
        id: l.id,
        status: l.status,
        direction: outgoing ? "sent" : "received",
        name: u[0]?.name || "",
        email: maskEmail(other),
        // 상대가 수락한 가족만 금액을 보여준다
        total: l.status === "active" ? await latestTotal(sql, other) : null
      });
    }
    const mine = await latestTotal(sql, email);
    const familyTotal = members.filter(x => x.status === "active").reduce((a, x) => a + (x.total || 0), mine || 0);
    return Response.json({ok:true, name: m.user.name, myTotal: mine, members, familyTotal});
  }catch(e){ console.error("family get", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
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

    if(body.action === "invite"){
      const target = (body.target || "").trim().toLowerCase();
      if(!target || target === email) return Response.json({ok:false, error:"다른 가입자의 이메일을 입력해 주세요"}, {status:400});
      const exists = await sql`SELECT name FROM users WHERE LOWER(email)=${target} AND suspended_at IS NULL LIMIT 1`;
      // 가입 여부를 드러내지 않도록 결과 문구는 항상 같다
      if(exists.length){
        await sql`INSERT INTO family_links (owner_email, member_email, status) VALUES (${email}, ${target}, 'pending') ON CONFLICT (owner_email, member_email) DO NOTHING`;
        try{ await sendMail({to: target, subject: "Fixcut 가족 합산 요청", html: `<p>${m.user.name}님이 가족 합산을 요청했어요. 앱의 설정 › 가족 합산에서 수락할 수 있어요.</p>`}); }catch(e){ console.error("family mail", e); }
      }
      return Response.json({ok:true, message:"초대를 보냈습니다. 상대가 수락하면 함께 보여요."});
    }
    if(body.action === "accept"){
      const rows = await sql`UPDATE family_links SET status='active' WHERE id=${Number(body.id)} AND member_email=${email} RETURNING id`;
      if(!rows.length) return Response.json({ok:false, error:"요청을 찾을 수 없습니다"}, {status:404});
      return Response.json({ok:true});
    }
    if(body.action === "remove"){
      await sql`DELETE FROM family_links WHERE id=${Number(body.id)} AND (owner_email=${email} OR member_email=${email})`;
      return Response.json({ok:true});
    }
    return Response.json({ok:false, error:"잘못된 요청입니다"}, {status:400});
  }catch(e){ console.error("family post", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
