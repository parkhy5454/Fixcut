import { neon } from "@neondatabase/serverless";
import { checkSession } from "./password.js";
import { checkOtpToken } from "./totp.js";

// 관리자 검증: 로그인 토큰이 맞고 DB의 is_admin = true 인 회원만 통과.
// 2단계 인증을 켠 관리자는 X-Admin-Otp 토큰도 있어야 한다 (opts.skipOtp 는 2단계 인증 자체를 다루는 API에서만 사용).
export async function verifyAdmin(req, opts = {}){
  if(!process.env.DATABASE_URL) return {ok:false, status:503};
  const email = (req.headers.get("x-user-email") || "").trim().toLowerCase();
  if(!email) return {ok:false, status:401};
  const sql = neon(process.env.DATABASE_URL);
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE`;
  const rows = await sql`SELECT password, is_admin, suspended_at, totp_enabled FROM users WHERE LOWER(email)=${email} LIMIT 1`;
  if(rows.length === 0 || !checkSession(req, email, rows[0].password)) return {ok:false, status:401};
  if(rows[0].is_admin !== true || rows[0].suspended_at) return {ok:false, status:403};
  if(rows[0].totp_enabled === true && !opts.skipOtp){
    const token = req.headers.get("x-admin-otp") || "";
    if(!checkOtpToken(token, email, rows[0].password)) return {ok:false, status:403, code:"otp_required"};
  }
  return {ok:true, sql, email, password: rows[0].password};
}
