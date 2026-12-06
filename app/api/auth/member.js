import { checkSession } from "./password.js";

// 새 기능이 쓰는 테이블과 컬럼 (모두 IF NOT EXISTS라 여러 번 실행해도 안전)
export async function ensureFeatureTables(sql){
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS alert_opt_in BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`CREATE TABLE IF NOT EXISTS family_links (id SERIAL PRIMARY KEY, owner_email TEXT NOT NULL, member_email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(owner_email, member_email))`;
  await sql`CREATE TABLE IF NOT EXISTS rate_snapshots (kind TEXT PRIMARY KEY, rate NUMERIC, company TEXT, product TEXT, checked_at TIMESTAMPTZ DEFAULT NOW())`;
  await sql`CREATE TABLE IF NOT EXISTS report_tickets (email TEXT PRIMARY KEY, count INT NOT NULL DEFAULT 0)`;
  await sql`CREATE TABLE IF NOT EXISTS feedback (id SERIAL PRIMARY KEY, email TEXT NOT NULL, category TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', created_at TIMESTAMPTZ DEFAULT NOW())`;
  await sql`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS answer TEXT`;
  await sql`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS answered_at TIMESTAMPTZ`;
}

// 로그인 토큰이 맞는 회원만 통과시킨다
export async function loadMember(req, sql, email){
  const rows = await sql`SELECT id, name, email, password, suspended_at FROM users WHERE LOWER(email)=${email} LIMIT 1`;
  if(rows.length === 0 || !checkSession(req, email, rows[0].password)) return {ok:false, status:401};
  if(rows[0].suspended_at) return {ok:false, status:403};
  return {ok:true, user: rows[0]};
}

export function maskEmail(e){
  const [id, dom] = String(e).split("@");
  return (id || "").slice(0, 2) + "***@" + (dom || "");
}
