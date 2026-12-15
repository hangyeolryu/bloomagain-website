import type { Metadata } from "next";

// /jari — "이번 주 티타 자리" 신청 랜딩. 메타 광고(리드 목표)의 전용 착지점.
//
// 왜 설문이 아니라 자리인가(2026-12-15 집계):
//  · /enjoy는 11월 이후 도착 247명 중 67%가 첫 질문에서 떠났고, /dream은
//    28일간 시작 550 → 완료 26 → 다운로드 4였다. 질문으로 여는 랜딩은 끝났다.
//  · 반면 날짜·장소·호스트가 박힌 자리(퇴근 후 미술관 3·5·4명, 수원 화성 4명,
//    숲속 저녁 연주 4명)는 찼다. 사람들이 원하는 건 활동이 아니라 "같이 갈 자리"다.
//  · 탈퇴 사유 1위가 "앱이 비어 있다"(40%)라, 앱을 먼저 받게 하면 거기서 막힌다.
//    여기서는 자리를 먼저 고르고, 연락처만 남기면 티타가 문자로 안내한다.
//    앱 설치는 신청이 끝난 뒤에 권한다.
export const metadata: Metadata = {
  // 루트 layout의 canonical "/"을 그대로 두면 광고 착지 페이지가 스스로
  // "홈의 중복"이라고 선언해 색인이 안 된다(/enjoy에서 겪은 일).
  alternates: { canonical: "/jari/" },
  title: "이번 주 티타 자리 — 날짜 정해진 자리, 앱 없이 신청 | 티타",
  description:
    "45세 이상만 모이는 자리. 전시 보고 차 한잔, 토요일 오후 2시 선릉처럼 날짜와 장소가 정해져 있어요. 앱 설치 없이 연락처만 남기면 티타가 문자로 안내해 드립니다.",
  openGraph: {
    title: "이번 주 티타 자리 — 날짜 정해진 자리, 앱 없이 신청",
    description:
      "45세 이상만. 전시 보고 차 한잔. 날짜와 장소가 정해져 있어 고르기만 하면 돼요.",
    siteName: "티타",
    locale: "ko_KR",
    type: "website",
  },
};

export default function JariLayout({ children }: { children: React.ReactNode }) {
  return children;
}
