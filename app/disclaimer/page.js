import Doc from "../legal/Doc.js";

export const metadata = { title: "면책 안내 · Fixcut" };

export default function Disclaimer(){
  return (
    <Doc title="면책 안내" updated="2026년 12월 6일">
      <p>Fixcut이 보여 주는 결과는 이해를 돕기 위한 참고 자료입니다.</p>
      <ul className="list-disc pl-5 space-y-2">
        <li>절약 금액, 금리 구간, 최저 금리는 입력값과 공개된 상품 정보를 바탕으로 계산하며, 실제 조건과 다를 수 있습니다.</li>
        <li>연말 세액공제 계산은 연금저축과 IRP 납입액만 반영한 예상치입니다. 부양가족, 다른 공제, 기납부 세액에 따라 실제 환급액은 달라지며, 최종 금액은 연말정산 결과로 확인하세요.</li>
        <li>이 서비스는 금융 상품의 가입, 변경, 해지를 권유하지 않으며 투자나 세무에 관한 자문을 제공하지 않습니다.</li>
        <li>중요한 결정은 금융기관, 세무사 등 전문가와 상담한 뒤 하시기 바랍니다.</li>
      </ul>
    </Doc>
  );
}
