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
          운영자: [상호명] · 대표자: [대표자명] · 사업자등록번호: [000-00-00000] · 주소: [사업장 주소] · 문의: support@fixcut.kr
        </div>
      </div>
    </main>
  );
}
