import { neon } from "@neondatabase/serverless";
import { verifyPassword, checkSession } from "../password.js";

// 회원 탈퇴: 토큰 + 현재 비밀번호 확인 후 회원 정보와 본인 진단 기록을 삭제
export async function POST(req){
  try{
    const email = (req.headers.get("x-user-email") || "").trim().toLowerCase();
    const body = await req.json().catch(()=>({}));
    const currentPassword = body.currentPassword || "";
    if(!email || !currentPassword) return Response.json({ok:false, error:"이메일과 현재 비밀번호가 필요합니다"}, {status:400});
    if(!process.env.DATABASE_URL && process.env.NODE_ENV === "production") return Response.json({ok:false, error:"서버 설정 오류입니다"}, {status:503});
    if(!process.env.DATABASE_URL) return Response.json({ok:true, mock:true});
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT id, password, referral_code FROM users WHERE LOWER(email)=${email} LIMIT 1`;
    if(rows.length === 0 || !checkSession(req, email, rows[0].password) || !verifyPassword(currentPassword, rows[0].password)){
      return Response.json({ok:false, error:"현재 비밀번호가 일치하지 않습니다"}, {status:401});
    }
    try{ await sql`DELETE FROM savings WHERE email=${email}`; }catch(e){ console.error("withdraw savings", e); }
    // 내가 추천받은 기록과, 내 추천 코드로 생긴 추천 기록을 삭제
    try{ await sql`DELETE FROM referrals WHERE LOWER(referred_email)=${email}`; }catch(e){ console.error("withdraw referrals", e); }
    if(rows[0].referral_code){
      try{ await sql`DELETE FROM referrals WHERE referrer_code=${rows[0].referral_code}`; }catch(e){ console.error("withdraw referrer rows", e); }
    }
    try{ await sql`DELETE FROM point_ledger WHERE LOWER(email)=${email}`; }catch(e){ console.error("withdraw points", e); }
    // 다른 회원의 포인트 내역에 남은 내 이메일은 지운다 (내역 자체는 상대방 기록이라 유지)
    try{ await sql`UPDATE point_ledger SET ref_email=NULL WHERE LOWER(ref_email)=${email}`; }catch(e){ console.error("withdraw ledger ref", e); }
    try{ await sql`DELETE FROM feedback WHERE LOWER(email)=${email}`; }catch(e){ console.error("withdraw feedback", e); }
    try{ await sql`DELETE FROM family_links WHERE LOWER(owner_email)=${email} OR LOWER(member_email)=${email}`; }catch(e){ console.error("withdraw family", e); }
    try{ await sql`DELETE FROM report_tickets WHERE LOWER(email)=${email}`; }catch(e){ console.error("withdraw tickets", e); }
    try{ await sql`DELETE FROM email_verifications WHERE email=${email}`; }catch(e){}
    try{ await sql`DELETE FROM password_resets WHERE email=${email}`; }catch(e){}
    await sql`DELETE FROM users WHERE id=${rows[0].id}`;
    return Response.json({ok:true});
  }catch(e){
    console.error(e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
