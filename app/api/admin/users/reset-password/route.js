import { randomBytes } from "crypto";
import { verifyAdmin } from "../../../auth/admin.js";
import { writeAudit } from "../../../auth/audit.js";
import { ensureUserColumns, phoneHash } from "../../../auth/crypto.js";
import { hashPassword } from "../../../auth/password.js";
import { sendMail } from "../../../auth/mail.js";

// 관리자가 전화로 회원의 이름과 가입 휴대폰 번호를 확인한 뒤 임시 비밀번호를 회원의 가입 이메일로 발송한다.
// 임시 비밀번호는 화면에 표시하지 않는다. 메일 발송이 성공해야 비밀번호가 바뀐다. 회원은 다음 로그인 때 새 비밀번호를 설정해야 한다.
const LETTERS = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const pick = (set, n) => Array.from(randomBytes(n)).map(x => set[x % set.length]).join("");

function maskEmail(email){
  const [id, domain] = String(email).split("@");
  if(!domain) return "";
  const shown = id.length <= 2 ? id.slice(0, 1) : id.slice(0, 2);
  return shown + "*".repeat(Math.max(2, id.length - shown.length)) + "@" + domain;
}

export async function POST(req){
  try{
    const v = await verifyAdmin(req);
    if(!v.ok) return Response.json({ok:false, error:"관리자만 접근할 수 있습니다"}, {status:v.status});
    const { name, phone } = await req.json();
    const cleanName = String(name || "").trim();
    const cleanPhone = String(phone || "").trim();
    if(!cleanName || !cleanPhone) return Response.json({ok:false, error:"이름과 휴대폰 번호를 입력해 주세요"}, {status:400});
    const adminEmail = (req.headers.get("x-user-email") || "").trim().toLowerCase();
    await ensureUserColumns(v.sql);
    const rows = await v.sql`SELECT id, email, name FROM users WHERE phone_hash=${phoneHash(cleanPhone)} LIMIT 1`;
    if(rows.length === 0 || String(rows[0].name || "").trim() !== cleanName){
      return Response.json({ok:false, error:"이름과 휴대폰 번호가 일치하는 회원이 없습니다"}, {status:404});
    }
    const target = rows[0];
    const tempPassword = pick(LETTERS, 6) + pick(DIGITS, 4);
    // 1) 메일 발송이 먼저 성공해야 한다 (실패하면 비밀번호를 바꾸지 않는다)
    try{
      await sendMail({
        to: target.email,
        subject: "[Fixcut] 임시 비밀번호 안내",
        html: `<p>관리자 확인에 따라 임시 비밀번호가 발급되었습니다.</p><p>임시 비밀번호: <b style="font-size:18px">${tempPassword}</b></p><p>로그인 후 새 비밀번호를 설정해야 서비스를 이용할 수 있습니다. 본인이 요청하지 않았다면 고객센터로 알려 주세요.</p>`,
      });
    }catch(mailErr){
      console.error("reset-password mail", mailErr);
      return Response.json({ok:false, error:"메일 발송에 실패해 비밀번호를 바꾸지 않았습니다. 잠시 후 다시 시도해 주세요"}, {status:502});
    }
    // 2) 감사 기록 후 비밀번호 변경
    await writeAudit(v.sql, adminEmail, "reset_password", target.email, "임시 비밀번호 메일 발송 (이름·휴대폰 확인)");
    await v.sql`UPDATE users SET password=${hashPassword(tempPassword)}, must_change_pw=TRUE WHERE id=${target.id}`;
    return Response.json({ok:true, email: maskEmail(target.email)});
  }catch(e){
    console.error("reset-password", e);
    return Response.json({ok:false, error:"서버 오류가 발생했습니다"}, {status:500});
  }
}
