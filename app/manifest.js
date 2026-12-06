// 홈 화면 추가(PWA) 시 이름·색·아이콘. 아이콘은 public/ 에 있는 PNG를 쓴다.
export default function manifest(){
  return {
    name: "Fixcut - 고정비 절감 진단",
    short_name: "Fixcut",
    description: "통신·OTT·대출·예금·연금 고정비를 진단하고 절감 방법을 확인하세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFD23F",
    theme_color: "#FFD23F",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
