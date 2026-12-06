// 약관·처리방침 페이지 공통 틀
export default function Doc({ title, updated, children }){
  return (
    <main className="min-h-screen bg-[#FFF9E6] text-[#1A1A1A]">
      <div className="max-w-[720px] mx-auto px-[16px] py-8">
        <a href="/" className="text-[12px] font-bold text-black/70 underline">← Fixcut으로 돌아가기</a>
        <h1 className="text-[24px] font-black mt-4">{title}</h1>
        <div className="text-[12px] text-black/70 mt-1">시행일: {updated}</div>
        <div className="mt-6 space-y-5 text-[14px] leading-relaxed">{children}</div>
        <div className="mt-10 border-t pt-4 text-[12px] text-black/70">
          상호: (주)카이저솔루션 · 대표자: 박현용 · 사업자등록번호: 217-81-35654 · 주소: 경기도 남양주시 순화궁로 272, 519호(별내동, 동광비즈타워) · 문의: 앱 설정 › 문의·건의·버그 신고
        </div>
      </div>
    </main>
  );
}
