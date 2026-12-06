import Doc from "../legal/Doc.js";

export const metadata = { title: "개인정보 처리방침 · Fixcut" };

export default function Privacy(){
  return (
    <Doc title="개인정보 처리방침" updated="2026년 12월 6일">
      <section>
        <h2 className="font-black text-[16px]">1. 수집하는 개인정보</h2>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>회원 정보: 이름, 휴대폰 번호, 이메일, 비밀번호(해시로만 저장)</li>
          <li>진단 정보: 통신·OTT·대출·예금·연금 입력값과 진단 결과 (암호화하여 저장)</li>
          <li>포인트와 추천 기록: 추천 코드, 추천 관계, 포인트 내역</li>
          <li>서비스 이용 기록: 요청 제한을 위한 기록, 가입 시 IP의 해시값(원본 IP는 저장하지 않음)</li>
          <li>선택 정보: 금리 알림 수신 여부, 가족 합산 연결 정보</li>
          <li>문의 기록: 앱에서 보낸 문의·건의·버그 신고 내용과 가입 이메일</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">2. 이용 목적</h2>
        <p className="mt-2">회원 식별과 로그인, 진단 결과 저장, 포인트 적립과 열람 제공, 금리 변화 알림 발송, 부정 가입과 추천 남용 방지, 고객 문의 응대에 사용합니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">3. 보관 기간</h2>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>회원 정보와 진단 기록: 회원 탈퇴 시까지. 탈퇴 후 지체 없이 삭제합니다.</li>
          <li>문의·건의 내용: 회원 탈퇴 또는 삭제 요청 시 함께 삭제합니다. 문의 내용에 포함된 정보는 답변에 필요한 범위에서만 씁니다.</li>
          <li>가입 IP의 해시값: 가입일로부터 90일. 이후 자동 삭제합니다.</li>
          <li>요청 제한 기록: 1일. 이후 자동 삭제합니다.</li>
          <li>관계 법령에 따라 보관이 필요한 기록은 해당 기간만큼 보관합니다.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">4. 개인정보 파기 방법</h2>
        <p className="mt-2">보관 기간이 지나거나 삭제 요청·회원 탈퇴가 확인되면, 해당 정보를 데이터베이스에서 복구할 수 없는 방식으로 삭제합니다. 데이터베이스 업체의 백업과 기록은 업체가 정한 기간이 지난 뒤 함께 삭제됩니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">5. 안전성 확보조치</h2>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>비밀번호는 복호화할 수 없는 해시(scrypt)로만 저장하며 원문은 보관하지 않습니다.</li>
          <li>진단 정보는 암호화하여 저장합니다.</li>
          <li>웹사이트와 서버 사이의 통신은 HTTPS로 암호화합니다.</li>
          <li>관리자 계정은 2단계 인증(OTP)을 사용하며, 관리자 처리 내역은 감사 기록으로 남깁니다.</li>
          <li>IP 주소는 원문 대신 해시값만 보관하고, 일정 기간이 지나면 삭제합니다.</li>
          <li>개인정보에 접근할 수 있는 권한은 업무에 필요한 범위로 제한합니다.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">6. 처리 위탁</h2>
        <p className="mt-2">서비스 운영을 위해 아래 업체에 개인정보 처리를 위탁합니다.</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Vercel: 웹사이트 호스팅</li>
          <li>Neon: 데이터베이스 저장</li>
          <li>Resend: 인증 메일과 알림 메일 발송</li>
          <li>호스팅케이알: 도메인과 DNS 관리</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">7. 제3자 제공</h2>
        <p className="mt-2">회원의 개인정보를 제3자에게 제공하지 않습니다. 제공이 필요한 경우 사전에 별도로 동의를 받습니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">8. 이용자의 권리</h2>
        <p className="mt-2">회원은 언제든지 개인정보를 조회, 수정, 삭제할 수 있고 회원 탈퇴를 요청할 수 있습니다. 설정 화면에서 직접 하거나 앱 안의 「문의·건의·버그 신고」로 요청해 주세요.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">9. 개인정보 보호책임자</h2>
        <p className="mt-2">책임자: 박현용 · 연락처: 앱 설정 › 문의·건의·버그 신고</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">10. 개인정보의 국외 이전</h2>
        <p className="mt-2">서비스 운영을 위해 아래와 같이 개인정보를 국외로 이전합니다.</p>
        <div className="mt-3 border rounded-xl overflow-hidden text-[12px]">
          <div className="grid grid-cols-4 bg-black/5 font-bold"><div className="p-2">이전받는 자</div><div className="p-2">이전 항목</div><div className="p-2">목적</div><div className="p-2">서버 위치 · 보관</div></div>
          <div className="grid grid-cols-4 border-t"><div className="p-2">Resend (Resend Inc.)</div><div className="p-2">이메일 주소, 발송 메일 내용(인증번호 포함)</div><div className="p-2">인증·알림 메일 발송</div><div className="p-2">도쿄 리전 (ap-northeast-1) · 발송 로그 보관 기간은 Resend 개인정보 정책에 따름</div></div>
          <div className="grid grid-cols-4 border-t"><div className="p-2">Vercel</div><div className="p-2">접속 로그 등 서비스 이용 과정에서 생성되는 요청 정보</div><div className="p-2">웹사이트 호스팅</div><div className="p-2">싱가포르 (sin1) · 로그 보관 정책에 따름</div></div>
          <div className="grid grid-cols-4 border-t"><div className="p-2">Neon</div><div className="p-2">회원 정보, 진단 기록(암호화 저장)</div><div className="p-2">데이터 저장</div><div className="p-2">싱가포르 (aws-ap-southeast-1) · 회원 탈퇴 시까지</div></div>
        </div>
        <p className="mt-3">이전 방법은 네트워크를 통한 전송입니다. 이전된 정보는 위 보관 기간 또는 회원 탈퇴 시까지 보관하며, 이후 지체 없이 파기합니다. 이용자는 국외 이전을 원하지 않는 경우 회원 가입을 하지 않을 수 있으며, 가입 후에는 탈퇴로 이전을 중단할 수 있습니다.</p>
      </section>
    </Doc>
  );
}
