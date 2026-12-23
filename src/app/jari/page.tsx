import Link from "next/link";
import { TITA, KOREAN_FONT_STACK } from "../_components/tita-brand";
import { JariFlow } from "./JariFlow";

// /jari — 이번 주 티타 자리. 설문 없이 자리부터 보여주고, 고르면 연락처를 남긴다.
// 자리 데이터는 어드민(Firestore meetup_sessions)에서 세팅한 것을 백엔드 공개
// 엔드포인트로 읽는다. 날짜를 코드에 박지 않는다 — 어드민에서 게시만 바꾸면 된다.

const HOW = [
  { n: "1", t: "자리를 고르세요", d: "날짜·장소·무엇을 하는지 다 정해져 있어요. 마음에 드는 자리 하나만 고르면 됩니다." },
  { n: "2", t: "연락처를 남기세요", d: "부르고 싶은 호칭과 휴대폰 번호, 연령대만 적으시면 돼요." },
  { n: "3", t: "앱에서 본인인증하세요", d: "웹에서는 나이를 확인할 수 없어서, 앱에서 본인인증을 하셔야 모임 대화방에 초대돼요. 인증하시고 앱에서 같은 자리를 신청해 주세요." },
  { n: "4", t: "티타가 문자로 안내해요", d: "하루 전에 몇 분 오시는지, 어디서 만나는지 문자로 알려 드려요." },
];

const PROMISE = [
  "본인인증을 마친 45세 이상만 모이는 자리예요. 어린 사람들 틈에 끼실 일은 없어요.",
  "밝은 시간대, 공개된 장소에서만 열어요.",
  "돈·투자·물건 판매 이야기는 하지 않기로 해요.",
  "연락처는 서로 주고받지 않으셔도 돼요. 티타가 중간에서 안내합니다.",
  "말이 없어도 괜찮아요. 볼 것이 있는 자리라 대화가 저절로 생겨요.",
];

export default function JariPage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        background: `linear-gradient(170deg, ${TITA.cream} 0%, ${TITA.surface} 100%)`,
        fontFamily: KOREAN_FONT_STACK,
        color: TITA.ink,
        display: "flex",
        justifyContent: "center",
        padding: "36px 20px 64px",
      }}
    >
      <div style={{ maxWidth: 520, width: "100%" }}>
        {/* Hero */}
        <header style={{ textAlign: "center", marginBottom: 28 }}>
          <p
            style={{
              color: TITA.forestMid,
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: "-0.3px",
              margin: "0 0 10px",
            }}
          >
            45세 이상 · 날짜 정해진 자리 · 본인인증한 분들만
          </p>
          <h1
            style={{
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: "-1.2px",
              lineHeight: 1.3,
              color: TITA.forestDeep,
              margin: "0 0 14px",
            }}
          >
            이번 주,
            <br />
            같이 갈 자리가 있어요
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.7, color: TITA.muted, margin: 0 }}>
            전시 보고 차 한잔. 성곽길 한 바퀴.
            <br />
            <b style={{ color: TITA.ink }}>고르기만 하면</b> 티타가 문자로 안내해요.
          </p>
        </header>

        {/* 자리 목록 → 신청 */}
        <JariFlow />

        {/* 어떻게 진행되나 */}
        <section style={{ marginTop: 44, marginBottom: 40 }}>
          <h2
            style={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: "-0.6px",
              color: TITA.forestDeep,
              margin: "0 0 16px",
            }}
          >
            이렇게 진행돼요
          </h2>
          <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
            {HOW.map((h) => (
              <li
                key={h.n}
                style={{
                  display: "flex",
                  gap: 14,
                  background: TITA.white,
                  border: `1px solid ${TITA.sage}`,
                  borderRadius: 14,
                  padding: "14px 16px",
                }}
              >
                <div
                  style={{
                    flex: "0 0 32px",
                    height: 32,
                    borderRadius: 10,
                    background: TITA.forest,
                    color: TITA.cream,
                    fontWeight: 800,
                    fontSize: 16,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {h.n}
                </div>
                <div>
                  <p style={{ margin: "2px 0 4px", fontSize: 17, fontWeight: 700 }}>{h.t}</p>
                  <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.65, color: TITA.muted }}>{h.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 자리의 약속 */}
        <section style={{ marginBottom: 40 }}>
          <h2
            style={{
              fontSize: 21,
              fontWeight: 800,
              letterSpacing: "-0.6px",
              color: TITA.forestDeep,
              margin: "0 0 14px",
            }}
          >
            이 자리의 약속
          </h2>
          <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8 }}>
            {PROMISE.map((p) => (
              <li key={p} style={{ fontSize: 16, lineHeight: 1.65, color: TITA.ink }}>
                {p}
              </li>
            ))}
          </ul>
        </section>

        {/* 티타가 뭔가요 */}
        <section
          style={{
            background: TITA.white,
            border: `1px solid ${TITA.sage}`,
            borderRadius: 16,
            padding: "18px 18px 16px",
            marginBottom: 32,
          }}
        >
          <p style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 800, color: TITA.forestDeep }}>
            티타는요
          </p>
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.7, color: TITA.muted }}>
            45세 이상만 본인인증을 거쳐 들어오는 또래 모임 앱이에요. 데이팅 앱이 아니에요.
            매주 서울·경기에서 전시, 산책, 차 한잔 자리를 열고, 결이 맞는 셋넷이 함께 가요.
            여기서 자리를 먼저 고르시고, 앱에서 본인인증을 하고 같은 자리를 신청하시면 그날 함께하실
            분들의 대화방에 초대돼요.
          </p>
        </section>

        <footer style={{ textAlign: "center", fontSize: 13, color: TITA.mutedSoft, lineHeight: 1.8 }}>
          <Link href="/" style={{ color: TITA.muted, textDecoration: "none" }}>
            티타 홈
          </Link>
          {" · "}
          <Link href="/privacy/" style={{ color: TITA.muted, textDecoration: "none" }}>
            개인정보처리방침
          </Link>
          {" · "}
          <Link href="/titatime/" style={{ color: TITA.muted, textDecoration: "none" }}>
            동네 티타임
          </Link>
          <br />
          (주)이프이프 · 티타
        </footer>
      </div>
    </main>
  );
}
