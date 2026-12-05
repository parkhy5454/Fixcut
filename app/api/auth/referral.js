import { randomBytes } from "crypto";
import { migrateLegacyData } from "./crypto.js";

export const REWARD_REFERRER = 1900; // 추천한 사람에게 적립 (추천 1건 성사 시)
export const REWARD_REFEREE = 1900;  // 추천받아 가입한 사람에게 적립 (추천 1건 성사 시)
export const SIGNUP_BONUS = 500;     // 가입 보너스 (본인 인증과 첫 진단 후 확정)
export const EXPIRE_MONTHS = 12;  // 적립 포인트 유효기간
export const DAILY_LIMIT = 5;     // 추천인이 24시간 안에 이만큼 넘게 추천하면 보류
export const MONTHLY_CAP = 5;     // 추천인 월 적립 상한 (명 기준). 넘는 추천 보상은 보류
export const IP_LIMIT = 2;        // 같은 IP로 최근 7일 안에 이만큼 추천 가입이 있으면 보류

export async function ensureTables(sql){
  await sql`CREATE TABLE IF NOT EXISTS referrals (id SERIAL PRIMARY KEY, referrer_code TEXT, referred_name TEXT, referred_email TEXT, created_at TIMESTAMP DEFAULT NOW())`;
  await sql`CREATE TABLE IF NOT EXISTS point_ledger (id SERIAL PRIMARY KEY, email TEXT NOT NULL, reason TEXT NOT NULL, ref_email TEXT, amount INT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ DEFAULT NOW(), confirmed_at TIMESTAMPTZ, expires_at TIMESTAMPTZ)`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_agreed_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_ip_hash TEXT`;
  await sql`ALTER TABLE referrals ADD COLUMN IF NOT EXISTS ip_hash TEXT`;
  await sql`ALTER TABLE point_ledger ADD COLUMN IF NOT EXISTS hold_reason TEXT`;
  await migrateLegacyData(sql);
}

function makeCode(email){
  const base = (email.split("@")[0] || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "FIX";
  return base + randomBytes(3).toString("hex").toUpperCase();
}

// 회원의 추천 코드를 가져오고, 없으면 서버에서 만들어 저장한다
export async function ensureReferralCode(sql, id, email){
  const rows = await sql`SELECT referral_code FROM users WHERE id=${id} LIMIT 1`;
  if(rows[0]?.referral_code) return rows[0].referral_code;
  for(let i = 0; i < 5; i++){
    try{
      const upd = await sql`UPDATE users SET referral_code=${makeCode(email)} WHERE id=${id} AND referral_code IS NULL RETURNING referral_code`;
      if(upd.length) return upd[0].referral_code;
    }catch(e){ /* 코드 중복 등 드문 경우 재시도 */ }
    const again = await sql`SELECT referral_code FROM users WHERE id=${id} LIMIT 1`;
    if(again[0]?.referral_code) return again[0].referral_code;
  }
  return null;
}

// 가입 보너스를 대기 상태로 기록한다 (본인 인증과 첫 진단 후 확정)
export async function grantSignupBonus(sql, email){
  await sql`INSERT INTO point_ledger (email, reason, amount, status) VALUES (${email.toLowerCase()}, 'signup_bonus', ${SIGNUP_BONUS}, 'pending')`;
}

// 추천 관계와 양쪽 대기 포인트를 함께 만든다 (회원가입 API 안에서만 호출)
// 남용 의심이면 포인트를 보류(held) 상태로 만들고, 관리자가 승인하기 전까지는 적립되지 않는다.
export async function createReferral(sql, referrerCode, referredName, referredEmail, ipHash = null){
  const referred = referredEmail.toLowerCase();
  const found = await sql`SELECT email, signup_ip_hash FROM users WHERE referral_code=${referrerCode} LIMIT 1`;
  if(found.length === 0) return {ok:false, reason:"no_referrer"};
  const referrer = found[0].email.toLowerCase();
  if(referrer === referred) return {ok:false, reason:"self"};
  const dup = await sql`SELECT id FROM referrals WHERE LOWER(referred_email)=${referred} LIMIT 1`;
  if(dup.length) return {ok:false, reason:"duplicate"};

  // 같은 IP 반복 가입 (추천받은 사람 쪽도, 추천인 쪽도 함께 본다)
  const ipRepeat = ipHash ? (await sql`SELECT COUNT(*)::int AS n FROM referrals WHERE ip_hash=${ipHash} AND created_at > NOW() - INTERVAL '7 days'`)[0].n >= IP_LIMIT : false;
  const sameIp = !!ipHash && found[0].signup_ip_hash === ipHash;
  // 추천인 쪽 보류 사유: 하루 과다 추천, 월 상한 초과, IP 문제
  const daily = (await sql`SELECT COUNT(*)::int AS n FROM referrals WHERE referrer_code=${referrerCode} AND created_at > NOW() - INTERVAL '24 hours'`)[0].n >= DAILY_LIMIT;
  const monthly = (await sql`SELECT COUNT(*)::int AS n FROM point_ledger WHERE LOWER(email)=${referrer} AND reason='referral_referrer' AND status<>'held' AND created_at >= date_trunc('month', NOW())`)[0].n >= MONTHLY_CAP;

  const referrerReasons = [daily && "daily_limit", monthly && "monthly_cap", ipRepeat && "ip_repeat", sameIp && "same_ip"].filter(Boolean);
  const refereeReasons = [ipRepeat && "ip_repeat", sameIp && "same_ip"].filter(Boolean);

  await sql`INSERT INTO referrals (referrer_code, referred_name, referred_email, ip_hash) VALUES (${referrerCode}, ${referredName}, ${referred}, ${ipHash})`;
  const rStatus = referrerReasons.length ? "held" : "pending";
  const eStatus = refereeReasons.length ? "held" : "pending";
  await sql`INSERT INTO point_ledger (email, reason, ref_email, amount, status, hold_reason) VALUES (${referrer}, 'referral_referrer', ${referred}, ${REWARD_REFERRER}, ${rStatus}, ${referrerReasons.join(",") || null})`;
  await sql`INSERT INTO point_ledger (email, reason, ref_email, amount, status, hold_reason) VALUES (${referred}, 'referral_referee', ${referrer}, ${REWARD_REFEREE}, ${eStatus}, ${refereeReasons.join(",") || null})`;
  return {ok:true, held: referrerReasons.length > 0 || refereeReasons.length > 0};
}

// 본인 인증과 첫 진단을 마친 회원의 대기 포인트를 적립 확정한다
export async function confirmRewards(sql, email){
  const e = email.toLowerCase();
  const v = await sql`SELECT verified_at FROM users WHERE LOWER(email)=${e} LIMIT 1`;
  if(!v[0]?.verified_at) return 0;
  const d = await sql`SELECT 1 FROM savings WHERE LOWER(email)=${e} LIMIT 1`;
  if(d.length === 0) return 0;
  const done = await sql`
    UPDATE point_ledger SET status='confirmed', confirmed_at=NOW(), expires_at=NOW() + make_interval(months => ${EXPIRE_MONTHS})
    WHERE status='pending' AND ((email=${e} AND reason IN ('referral_referee','signup_bonus')) OR (reason='referral_referrer' AND ref_email=${e}))
    RETURNING id`;
  return done.length;
}
