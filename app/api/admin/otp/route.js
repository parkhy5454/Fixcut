import { neon } from "@neondatabase/serverless";
import { verifyAdmin } from "../../auth/admin.js";
import { writeAudit } from "../../auth/audit.js";
import { encryptField, decryptField } from "../../auth/crypto.js";
import { newTotpSecret, totpVerify, otpUri, makeOtpToken } from "../../auth/totp.js";

// 관리자 2단계 인증 설정과 확인. 설정 중에는 secret 을 임시 저장하고, 코드 확인이 끝나야 켜진다.
async function ensureOtpColumns(sql){
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE`;
}

export async function GET(req){
  try{
    const v = await verifyAdmin(req, {skipOtp:true});
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureOtpColumns(v.sql);
    const rows = await v.sql`SELECT totp_enabled FROM users WHERE LOWER(email)=${v.email} LIMIT 1`;
    return Response.json({ok:true, enabled: rows[0]?.totp_enabled === true});
  }catch(e){ console.error("otp status", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}

export async function POST(req){
  try{
    const v = await verifyAdmin(req, {skipOtp:true});
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    await ensureOtpColumns(v.sql);
    const body = await req.json().catch(() => ({}));
    const rows = await v.sql`SELECT totp_secret_enc, totp_enabled FROM users WHERE LOWER(email)=${v.email} LIMIT 1`;
    const current = rows[0] || {};
    const adminEmail = v.email;

    if(body.action === "setup"){
      if(current.totp_enabled === true) return Response.json({ok:false, error:"2단계 인증을 끈 뒤 다시 설정해 주세요"}, {status:400});
      const secret = newTotpSecret();
      await v.sql`UPDATE users SET totp_secret_enc=${encryptField(secret)}, totp_enabled=FALSE WHERE LOWER(email)=${v.email}`;
      return Response.json({ok:true, secret, uri: otpUri(secret, v.email)});
    }
    const secret = current.totp_secret_enc ? decryptField(current.totp_secret_enc) : null;
    if(body.action === "enable"){
      if(!secret) return Response.json({ok:false, error:"먼저 설정을 시작해 주세요"}, {status:400});
      if(!totpVerify(secret, body.code)) return Response.json({ok:false, error:"인증 코드가 맞지 않습니다"}, {status:400});
      await v.sql`UPDATE users SET totp_enabled=TRUE WHERE LOWER(email)=${v.email}`;
      await writeAudit(v.sql, adminEmail, "otp_enable", adminEmail, "관리자 2단계 인증 켜짐");
      return Response.json({ok:true, otpToken: makeOtpToken(v.email, v.password)});
    }
    if(body.action === "verify"){
      if(current.totp_enabled !== true || !secret) return Response.json({ok:false, error:"2단계 인증이 켜져 있지 않습니다"}, {status:400});
      if(!totpVerify(secret, body.code)) return Response.json({ok:false, error:"인증 코드가 맞지 않습니다"}, {status:400});
      return Response.json({ok:true, otpToken: makeOtpToken(v.email, v.password)});
    }
    if(body.action === "disable"){
      if(current.totp_enabled !== true || !secret) return Response.json({ok:false, error:"2단계 인증이 켜져 있지 않습니다"}, {status:400});
      if(!totpVerify(secret, body.code)) return Response.json({ok:false, error:"인증 코드가 맞지 않습니다"}, {status:400});
      await v.sql`UPDATE users SET totp_enabled=FALSE, totp_secret_enc=NULL WHERE LOWER(email)=${v.email}`;
      await writeAudit(v.sql, adminEmail, "otp_disable", adminEmail, "관리자 2단계 인증 꺼짐");
      return Response.json({ok:true});
    }
    return Response.json({ok:false, error:"알 수 없는 요청입니다"}, {status:400});
  }catch(e){ console.error("otp action", e); return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500}); }
}
