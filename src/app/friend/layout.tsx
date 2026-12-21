import type { Metadata } from "next";

// 친구 초대 링크 착지(2026-12-21). 회원마다 ?c=코드가 붙는 개인 링크라 검색에는 안 올린다.
// canonical은 그래도 자기 주소로 둔다(루트 layout 기본값 "/"를 물면 홈과 같은 문서가 된다).
export const metadata: Metadata = {
  alternates: { canonical: "/friend/" },
  robots: { index: false, follow: true },
  title: "친구가 티타에 초대했어요 | 45세 이상 또래 친구 앱",
  description:
    "45세 이상 또래끼리 미술관·찻집에 같이 다니는 앱 티타. 모두 본인인증을 하고, 기본 기능은 무료예요.",
  openGraph: {
    title: "친구가 티타에 같이 가자고 했어요",
    description: "45세 이상 또래끼리 미술관·찻집에 같이 다니는 앱. 모두 본인인증, 기본 무료.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
