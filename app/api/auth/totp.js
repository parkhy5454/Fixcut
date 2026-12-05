import { createHmac, randomBytes, timingSafeEqual } from "crypto";

// TOTP (RFC 6238, 30초, 6자리) 직접 구현. 외부 패키지 없이 인증 앱(Google Authenticator 등)과 호환된다.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const OTP_HOURS = 12; // 2단계 인증 통과 후 관리자 기능 사용 가능 시간

export function b32encode(buf){
  let bits = 0, value = 0, out = "";
  for(const b of buf){
    value = ((value << 8) | b) & 0xffff;
    bits += 8;
    while(bits >= 5){ out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if(bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function b32decode(s){
  let bits = 0, value = 0;
  const out = [];
  for(const c of String(s).toUpperCase().replace(/=+$/, "")){
    const idx = B32.indexOf(c);
    if(idx < 0) continue;
    value = ((value << 5) | idx) & 0xffff;
    bits += 5;
    if(bits >= 8){ out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export function newTotpSecret(){
  return b32encode(randomBytes(20));
}

function hotp(key, counter){
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(counter));
  const h = createHmac("sha1", key).update(c).digest();
  const o = h[h.length - 1] & 15;
  const code = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(code % 1000000).padStart(6, "0");
}

// 앞뒤 30초 허용(시계 오차 대비)
export function totpVerify(secretB32, token){
  const given = String(token || "").replace(/\D/g, "");
  if(given.length !== 6 || !secretB32) return false;
  const key = b32decode(secretB32);
  const t = Math.floor(Date.now() / 30000);
  return [-1, 0, 1].some(d => hotp(key, t + d) === given);
}

export function otpUri(secretB32, email){
  return `otpauth://totp/Fixcut:${encodeURIComponent(email)}?secret=${secretB32}&issuer=Fixcut&digits=6&period=30`;
}

// 2단계 인증 통과 토큰: 만료시각.서명. 서명 키는 비밀번호에서 파생되므로 비밀번호가 바뀌면 무효가 된다.
export function makeOtpToken(email, password){
  const exp = Math.floor(Date.now() / 1000) + OTP_HOURS * 3600;
  const sig = createHmac("sha256", password + "|admin-otp").update(email + "|" + exp).digest("hex");
  return exp + "." + sig;
}

export function checkOtpToken(token, email, password){
  if(!token || !email || !password) return false;
  const [expStr, sig] = String(token).split(".");
  const exp = Number(expStr);
  if(!exp || !sig || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(createHmac("sha256", password + "|admin-otp").update(email + "|" + exp).digest("hex"), "hex");
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
