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
          <li>가입 IP의 해시값: 가입일로부터 90일. 이후 자동 삭제합니다.</li>
          <li>요청 제한 기록: 1일. 이후 자동 삭제합니다.</li>
          <li>관계 법령에 따라 보관이 필요한 기록은 해당 기간만큼 보관합니다.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">4. 처리 위탁</h2>
        <p className="mt-2">서비스 운영을 위해 아래 업체에 개인정보 처리를 위탁합니다.</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>Vercel: 웹사이트 호스팅</li>
          <li>Neon: 데이터베이스 저장</li>
          <li>Resend: 인증 메일과 알림 메일 발송</li>
          <li>호스팅케이알: 도메인과 DNS 관리</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">5. 제3자 제공</h2>
        <p className="mt-2">회원의 개인정보를 제3자에게 제공하지 않습니다. 제공이 필요한 경우 사전에 별도로 동의를 받습니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">6. 이용자의 권리</h2>
        <p className="mt-2">회원은 언제든지 개인정보를 조회, 수정, 삭제할 수 있고 회원 탈퇴를 요청할 수 있습니다. 설정 화면에서 직접 하거나 support@fixcut.kr로 요청해 주세요.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">7. 개인정보 보호책임자</h2>
        <p className="mt-2">책임자: [성명] · 연락처: support@fixcut.kr</p>
      </section>
    </Doc>
  );
}
