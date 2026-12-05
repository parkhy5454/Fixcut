import { makeSessionToken, verifyPassword, checkSession } from "../auth/password.js";

// 파트너 테이블 준비 (기존 partners 테이블이 있으면 열을 추가한다)
export async function ensurePartnerTables(sql){
  await sql`CREATE TABLE IF NOT EXISTS partners (
    id SERIAL PRIMARY KEY,
    company TEXT NOT NULL,
    biz_no TEXT NOT NULL UNIQUE,
    contact_email TEXT NOT NULL,
    unit_price INT NOT NULL DEFAULT 3000,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`;
  await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS contact_name TEXT`;
  await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS password TEXT`;
  await sql`ALTER TABLE partners ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS partners_email_key ON partners (LOWER(contact_email))`;
  await sql`CREATE TABLE IF NOT EXISTS leads (
    id SERIAL PRIMARY KEY,
    user_email TEXT NOT NULL,
    loan_kinds TEXT NOT NULL,
    loan_count INT NOT NULL,
    amount_band TEXT NOT NULL,
    rate_band TEXT NOT NULL,
    name_enc TEXT,
    phone_enc TEXT,
    email_enc TEXT,
    consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS partner_views (
    id SERIAL PRIMARY KEY,
    partner_id INT NOT NULL,
    lead_id INT NOT NULL,
    unit_price INT NOT NULL,
    viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (partner_id, lead_id)
  )`;
}

// 파트너 로그인 세션 확인. 승인된(active) 파트너만 통과한다.
export async function partnerSession(req, sql, email){
  const rows = await sql`SELECT id, company, contact_email, password, unit_price, status FROM partners WHERE LOWER(contact_email)=${email} LIMIT 1`;
  if(rows.length === 0 || !rows[0].password) return null;
  if(!checkSession(req, email, rows[0].password)) return null;
  if(rows[0].status !== "active") return null;
  return rows[0];
}

export const LOAN_LABEL = { mortgage:"담보", credit:"신용", jeonse:"전세", business:"사업자" };

// 금액 구간 (개인 특정을 막기 위해 넓게 묶는다)
export function amountBand(total){
  if(total < 100000000) return "1억 미만";
  if(total < 300000000) return "1억~3억";
  if(total < 500000000) return "3억~5억";
  return "5억 이상";
}

// 금리 구간 (1%p 단위로 묶는다)
export function rateBand(min, max){
  const lo = Math.floor(min), hi = Math.ceil(max);
  return lo === hi ? `${lo}%대` : `${lo}%~${hi}%`;
}

export { verifyPassword, makeSessionToken };
