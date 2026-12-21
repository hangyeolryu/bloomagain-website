"use client";

// 친구 초대 착지 — 앱 마이페이지 '친구에게 티타 알려주기'가 보내는 링크(2026-12-21).
// 주소: /friend/?c=TF-XXXXXX
//
// 코드는 /dream 이어가기와 같은 길로 앱까지 간다.
//   · 안드로이드: Play 링크 referrer=utm_source=invite&utm_content=코드 → 앱이 첫 실행에 읽는다.
//   · 아이폰: '앱 받기'를 누르는 순간 코드를 복사 → 앱이 가입 직후 한 번 클립보드를 본다.
// 코드 말고는 아무것도 싣지 않는다(초대한 분 이름도 안 보여 준다 — 링크는 단톡방에도 간다).
// 연결은 받은 분이 본인인증을 마친 뒤 서버(bloomagain-korea functions/invites.js)가 한다.

import { useEffect, useState } from "react";
import { TITA, KOREAN_FONT_STACK } from "../_components/tita-brand";
import { StoreDownloadButton } from "../_components/StoreDownloadButton";
import { logAnalyticsEvent } from "@/lib/firebase";

const CODE_RE = /TF-[2-9A-HJ-NP-Z]{6}/;

export default function FriendInvitePage() {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("c") ?? "";
    const m = CODE_RE.exec(raw.toUpperCase());
    setCode(m ? m[0] : null);
    try {
      logAnalyticsEvent("friend_invite_view", { has_code: m ? 1 : 0 });
    } catch {
      /* 집계 실패는 무시 */
    }
  }, []);

  function onStoreClick() {
    // 사용자 제스처(클릭) 안이라 클립보드 쓰기가 허용된다. 실패해도 이동은 막지 않는다.
    if (!code) return;
    try {
      void navigator.clipboard?.writeText(code).catch(() => {});
    } catch {
      /* 복사가 막혀도 안드로이드는 referrer로 간다 */
    }
  }

  const points = [
    "45세 이상만 가입해요",
    "모두 본인인증을 거쳐요",
    "소개팅 앱이 아니에요 — 또래끼리 같이 다녀요",
    "기본 기능은 무료예요",
  ];

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-6 py-16"
      style={{ backgroundColor: TITA.cream, fontFamily: KOREAN_FONT_STACK, color: TITA.ink, wordBreak: "keep-all" }}
    >
      <div style={{ width: "100%", maxWidth: 440 }}>
        <p style={{ fontSize: 17, color: TITA.forestMid, fontWeight: 700, marginBottom: 12 }}>
          친구분이 보낸 초대예요
        </p>
        <h1 style={{ fontSize: 27, lineHeight: 1.35, fontWeight: 800, marginBottom: 16 }}>
          티타에서 같이
          <br />
          미술관도 가고 차도 마셔요
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.7, marginBottom: 28 }}>
          티타는 45세 이상 또래끼리 미술관·찻집·공방에 같이 다니는 앱이에요. 혼자 가기 애매했던 곳,
          여기 분들이랑 같이 가 보세요.
        </p>
        <ul style={{ listStyle: "none", padding: 0, margin: "0 0 32px" }}>
          {points.map((p) => (
            <li
              key={p}
              style={{
                fontSize: 17,
                lineHeight: 1.6,
                padding: "12px 0",
                borderBottom: "1px solid #E5DED2",
              }}
            >
              {p}
            </li>
          ))}
        </ul>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <StoreDownloadButton
            source="friend_invite"
            label="티타 앱 받기 (무료)"
            playReferrer={code ? `utm_source=invite&utm_content=${code}` : undefined}
            onStoreClick={onStoreClick}
            style={{ fontSize: 18, padding: "16px 28px", minWidth: 240 }}
          />
        </div>
        {code && (
          <p style={{ fontSize: 16, lineHeight: 1.6, textAlign: "center", marginTop: 20, color: "#4F5C51" }}>
            앱을 받고 본인인증까지 마치면 초대해 준 친구분께 알려 드려요.
          </p>
        )}
      </div>
    </main>
  );
}
