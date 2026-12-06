import Doc from "../legal/Doc.js";

export const metadata = { title: "이용약관 · Fixcut" };

export default function Terms(){
  return (
    <Doc title="이용약관" updated="2026년 12월 6일">
      <section>
        <h2 className="font-black text-[16px]">제1조 (목적)</h2>
        <p className="mt-2">이 약관은 Fixcut(이하 "서비스")이 제공하는 고정비 절감 진단과 관련 기능의 이용 조건을 정합니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제2조 (회원가입)</h2>
        <p className="mt-2">회원은 이름, 휴대폰 번호, 이메일, 비밀번호를 입력하고 이 약관과 처리방침에 동의하여 가입합니다. 한 사람은 하나의 계정만 만들 수 있습니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제3조 (포인트)</h2>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>가입 보너스 500포인트는 이메일 인증과 첫 진단을 마친 뒤 확정됩니다.</li>
          <li>추천 보상은 추천인과 추천받은 사람이 각각 1,900포인트를 받으며, 추천받은 사람이 인증과 첫 진단을 마친 뒤 확정됩니다.</li>
          <li>확정된 포인트는 적립일로부터 12개월 동안 사용할 수 있고, 기간이 지나면 소멸합니다.</li>
          <li>포인트는 현금으로 환불하거나 양도할 수 없습니다.</li>
          <li>3,900포인트로 상세 결과를 30일 동안 열람할 수 있습니다.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제4조 (추천 보상의 보류와 회수)</h2>
        <p className="mt-2">서비스는 다음 경우 추천 보상을 보류하거나 회수할 수 있습니다.</p>
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li>추천인이 24시간 안에 많은 추천을 만든 경우</li>
          <li>추천인의 월 적립 상한(5명분)을 넘은 경우</li>
          <li>같은 IP에서 짧은 기간에 반복 가입한 경우</li>
          <li>그 밖에 부정한 방법으로 포인트를 얻은 것으로 확인된 경우</li>
        </ul>
        <p className="mt-2">보류된 보상은 운영자가 확인한 뒤 승인하거나 반려합니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제5조 (열람권)</h2>
        <p className="mt-2">열람권 1장은 사용일로부터 30일 동안 상세 결과를 볼 수 있는 권리입니다. 열람권은 현금으로 환불되지 않으며, 운영자가 지급한 열람권은 별도 안내에 따릅니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제6조 (계정 정지와 탈퇴)</h2>
        <p className="mt-2">서비스는 약관을 위반하거나 부정한 이용이 확인된 계정을 정지할 수 있습니다. 회원은 설정에서 언제든지 탈퇴할 수 있으며, 탈퇴 시 미사용 포인트는 소멸합니다.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제7조 (서비스의 성격과 면책)</h2>
        <p className="mt-2">서비스가 보여 주는 절감 금액, 금리 비교, 세액공제 계산은 입력값과 공개 자료를 바탕으로 한 참고용입니다. 금융 상품의 가입이나 해지를 권유하거나 세무 자문을 제공하지 않으며, 실제 결과는 달라질 수 있습니다. 자세한 내용은 면책 안내를 참고하세요.</p>
      </section>
      <section>
        <h2 className="font-black text-[16px]">제8조 (약관의 변경)</h2>
        <p className="mt-2">약관을 바꾸는 경우 시행일 7일 전에 서비스 화면에 공지합니다.</p>
      </section>
    </Doc>
  );
}
