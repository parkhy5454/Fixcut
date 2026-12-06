// 파트너(대출 리드) 기능 스위치. 대출모집인 등록과 제3자 제공 검토가 끝나기 전까지 기본적으로 꺼져 있다.
// 켜려면 Vercel 환경 변수 PARTNER_ENABLED=true 를 설정한다.
export const PARTNER_ENABLED = process.env.PARTNER_ENABLED === "true";
export function partnerOff(){
  return Response.json({ ok:false, error:"준비 중인 기능입니다" }, { status:503 });
}
