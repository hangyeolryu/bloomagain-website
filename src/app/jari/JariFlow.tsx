"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { TITA, KOREAN_FONT_STACK } from "../_components/tita-brand";
import { StoreDownloadButton } from "../_components/StoreDownloadButton";
import { logAnalyticsEvent } from "@/lib/firebase";
import { trackPixel } from "@/lib/pixel";

// 자리 고르기 → 연락처 남기기 → 끝. 세 화면이 한 컴포넌트 안에서 바뀐다.
//
// 자리 목록은 /titatime과 같은 공개 엔드포인트(/api/v1/titatime/sessions)를
// 읽는다. 그쪽 응답에는 신청하신 분들의 이름·사진이 들어 있는데 여기서는
// 쓰지 않는다 — 광고로 처음 온 분께 모르는 사람 얼굴을 보여 줄 이유가 없고,
// 신청자 본인도 바깥 랜딩에 얼굴이 뜨는 걸 바라지 않을 것이다. 인원수와
// 연령대만 쓴다.
//
// 신청은 백엔드 웹 문의 엔드포인트(/api/v1/gyeol/contact → web_contact_messages)에
// 싣는다. 어드민 "웹 문의함"에 source "jari"로 들어오고, 대표가 문자로 회신한다.
// 새 컬렉션·새 엔드포인트를 만들지 않은 이유: 백엔드 배포 없이 오늘 시작할 수
// 있고, 연락처가 들어가는 컬렉션을 하나로 유지하는 쪽이 개인정보 관리에 낫다.
//
// 픽셀 이벤트(광고 최적화·리타게팅용):
//   JariView(자리가 보였다) → JariPick(자리를 골랐다) → Lead + JariApply(신청 완료)
// 메타 캠페인은 표준 Lead 이벤트로 최적화한다. 커스텀 이벤트는 청중 만들기용.

type SessionStatus = "open" | "almost" | "closed" | "planning";

interface Session {
  id: string;
  cardTitle?: string | null;
  dateLabel: string;
  district: string;
  venue?: string | null;
  activity?: string | null;
  region?: string | null;
  description?: string | null;
  costNote?: string | null;
  status: SessionStatus;
  signupCount?: number;
  interestCount?: number;
  spotsLeft?: number | null;
  capacity?: number | null;
  startAt?: string | null;
  members?: { ageBand?: string | null }[];
  hostName?: string | null;
}

const AGE_BANDS: { value: string; label: string }[] = [
  { value: "45-49", label: "45~49세" },
  { value: "50-54", label: "50~54세" },
  { value: "55-59", label: "55~59세" },
  { value: "60-64", label: "60~64세" },
  { value: "65plus", label: "65세 이상" },
  { value: "under45", label: "45세 미만이에요" },
];

// 자리가 하나도 없을 때 "다음 자리 알림" 신청에서 묻는 동네. /enjoy의 district
// 보기를 큰 덩어리로 묶은 것 — 어디에 자리를 열지 정하는 데 쓴다.
const AREAS: { value: string; label: string }[] = [
  { value: "seoul_gangnam", label: "서울 강남·서초·송파" },
  { value: "seoul_center", label: "서울 종로·중구·용산" },
  { value: "seoul_west", label: "서울 마포·서대문·영등포·강서" },
  { value: "seoul_north", label: "서울 노원·도봉·강북·성북" },
  { value: "seoul_east", label: "서울 성동·광진·동대문·강동" },
  { value: "gg_south", label: "성남·용인·수원·안양" },
  { value: "gg_north", label: "고양·파주·의정부·구리" },
  { value: "incheon", label: "인천·부천·김포" },
  { value: "other", label: "그 밖의 지역" },
];

function isOpen(s: Session) {
  return s.status === "open" || s.status === "almost";
}

function ageSummary(s: Session): string | null {
  const bands = (s.members || []).map((m) => m.ageBand).filter(Boolean) as string[];
  if (!bands.length) return null;
  const uniq = [...new Set(bands)];
  return uniq.slice(0, 2).join(" · ") + (uniq.length > 2 ? " 등" : "");
}

function firstLine(text?: string | null): string {
  if (!text) return "";
  return text.split("\n").map((l) => l.trim()).filter(Boolean)[0] || "";
}

export function JariFlow() {
  // null = 로딩 중. 정적 내보내기라 첫 렌더는 항상 로딩 상태로 나간다.
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [picked, setPicked] = useState<Session | null>(null);
  // 자리가 없을 때 "다음 자리 알림" 모드
  const [notifyMode, setNotifyMode] = useState(false);
  const [done, setDone] = useState<null | "applied" | "notify" | "under45">(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    let backendUrl = process.env.NEXT_PUBLIC_BLOOMAGAIN_BACKEND_URL;
    // 개발 서버에서만: ?backend=http://localhost:3011 로 읽는 곳을 바꾼다.
    // 운영 백엔드는 localhost 출처를 CORS로 막아서, 로컬에서 자리 카드를
    // 눈으로 확인하려면 CORS 헤더를 붙이는 읽기 전용 프록시를 거쳐야 한다.
    // 프로덕션 빌드에서는 이 분기가 통째로 빠진다.
    if (process.env.NODE_ENV !== "production") {
      const q = new URLSearchParams(window.location.search).get("backend");
      if (q && /^https?:\/\/localhost(:\d+)?$/.test(q)) backendUrl = q;
    }
    if (!backendUrl) {
      setSessions([]);
      return;
    }
    let cancelled = false;
    fetch(`${backendUrl.replace(/\/$/, "")}/api/v1/titatime/sessions`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => {
        if (cancelled) return;
        const items: Session[] = Array.isArray(j?.items) ? j.items : [];
        const open = items
          .filter(isOpen)
          .sort((a, b) => String(a.startAt || "").localeCompare(String(b.startAt || "")));
        setSessions(open);
        logAnalyticsEvent("jari_view", { open_count: open.length });
        trackPixel("JariView", { open_count: open.length }, true);
      })
      .catch(() => {
        if (!cancelled) setSessions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function pick(s: Session) {
    setPicked(s);
    logAnalyticsEvent("jari_pick", { session_id: s.id, activity: s.activity ?? "" });
    trackPixel("JariPick", { session_id: s.id, activity: s.activity ?? "" }, true);
    // 폼으로 시선을 옮긴다. 모바일에서 카드가 길면 폼이 화면 밖에 있다.
    setTimeout(() => {
      document.getElementById("jari-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  // ── 완료 화면 ──────────────────────────────────────────────────────────
  if (done === "under45") {
    return (
      <Card>
        <p style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800, color: TITA.forestDeep }}>
          티타 자리는 45세 이상만 모여요
        </p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: TITA.muted }}>
          또래끼리 편하게 만나는 자리라 연령을 지키고 있어요. 부모님이나 주변 45세 이상 분께
          이 페이지를 전해 주시면 고맙겠습니다.
        </p>
      </Card>
    );
  }
  if (done === "applied" && picked) {
    return (
      <Card>
        <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: TITA.forestMid }}>
          신청을 받았어요. 앱에서 본인인증만 남았어요
        </p>
        <p style={{ margin: "0 0 10px", fontSize: 21, fontWeight: 800, color: TITA.forestDeep, lineHeight: 1.35 }}>
          {picked.cardTitle || picked.dateLabel}
        </p>
        <p style={{ margin: "0 0 18px", fontSize: 16, lineHeight: 1.7, color: TITA.muted }}>
          하루 전에 몇 분 오시는지, 어디서 만나는지 문자로 안내해 드릴게요. 궁금한 게 생기면 그
          문자에 답장하시면 됩니다.
        </p>
        <div
          style={{
            borderTop: `1px dashed ${TITA.sage}`,
            paddingTop: 16,
          }}
        >
          <p style={{ margin: "0 0 10px", fontSize: 15.5, lineHeight: 1.65, color: TITA.ink }}>
            웹에서는 나이를 확인할 수 없어서, 앱에서 본인인증을 하셔야 모임 대화방에 초대돼요.
            티타 앱에 가입해 인증하시고, 이 자리를 앱에서 한 번 더 신청해 주세요.
          </p>
          <StoreDownloadButton
            source="jari_done"
            label="티타 앱 받기"
            onStoreClick={(store) => trackPixel("AppDownloadClick", { source: "jari_done", store }, true)}
          />
        </div>
      </Card>
    );
  }
  if (done === "notify") {
    return (
      <Card>
        <p style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800, color: TITA.forestDeep }}>
          다음 자리가 열리면 문자로 알려 드릴게요
        </p>
        <p style={{ margin: "0 0 16px", fontSize: 16, lineHeight: 1.7, color: TITA.muted }}>
          말씀하신 동네 가까이에 자리가 생기면 먼저 알려 드려요. 웹에서는 나이를
          확인할 수 없어서, 앱에서 본인인증을 하셔야 모임 대화방에 초대돼요. 미리 해 두시면 자리가 열릴 때 바로 신청하실 수 있어요.
        </p>
        <StoreDownloadButton
          source="jari_notify_done"
          label="티타 앱 받기"
          onStoreClick={(store) => trackPixel("AppDownloadClick", { source: "jari_notify_done", store }, true)}
        />
      </Card>
    );
  }

  // ── 로딩 ────────────────────────────────────────────────────────────────
  if (sessions === null) {
    return (
      <Card>
        <p style={{ margin: 0, fontSize: 16, color: TITA.muted }}>이번 주 자리를 불러오고 있어요…</p>
      </Card>
    );
  }

  // ── 자리가 없을 때: 다음 자리 알림 ───────────────────────────────────────
  if (sessions.length === 0 || notifyMode) {
    return (
      <>
        <Card>
          <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: TITA.forestMid }}>
            {sessions.length === 0 ? "지금은 모집 중인 자리가 없어요" : "다음 자리 알림"}
          </p>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.65, color: TITA.ink }}>
            다음 자리를 편성하고 있어요. 가까운 동네와 연락처를 남겨 주시면 자리가 열릴 때 먼저
            문자로 알려 드릴게요.
          </p>
        </Card>
        <ApplyForm
          mode="notify"
          onDone={(kind) => setDone(kind)}
          onBack={sessions.length ? () => setNotifyMode(false) : undefined}
        />
      </>
    );
  }

  // ── 자리 목록 + (고르면) 신청 폼 ─────────────────────────────────────────
  return (
    <>
      <p
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: TITA.muted,
          margin: "0 0 12px",
          letterSpacing: "-0.2px",
        }}
      >
        지금 모집 중인 자리 {sessions.length}곳
      </p>
      <div style={{ display: "grid", gap: 12 }}>
        {sessions.map((s) => {
          const on = picked?.id === s.id;
          const going = (s.signupCount ?? 0) + (s.hostName ? 1 : 0);
          const ages = ageSummary(s);
          const isExpanded = expanded === s.id;
          return (
            <div
              key={s.id}
              style={{
                background: TITA.white,
                border: `2px solid ${on ? TITA.forest : TITA.sage}`,
                borderRadius: 16,
                padding: "16px 16px 14px",
                boxShadow: on ? `0 0 0 4px ${TITA.sage}` : "none",
                transition: "border-color .15s",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: TITA.forestMid }}>
                  {s.dateLabel}
                </p>
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    padding: "3px 9px",
                    borderRadius: 999,
                    background: s.status === "almost" ? "#F6E9DA" : "#E7F0EA",
                    color: s.status === "almost" ? "#9A6B33" : TITA.forest,
                    whiteSpace: "nowrap",
                  }}
                >
                  {s.status === "almost" ? "마감 임박" : "모집 중"}
                </span>
              </div>
              <p
                style={{
                  margin: "6px 0 6px",
                  fontSize: 19,
                  fontWeight: 800,
                  lineHeight: 1.35,
                  letterSpacing: "-0.5px",
                  color: TITA.forestDeep,
                }}
              >
                {s.cardTitle || `${s.activity || "티타 자리"} · ${s.district}`}
              </p>
              <p style={{ margin: "0 0 8px", fontSize: 15, color: TITA.muted, lineHeight: 1.6 }}>
                {s.venue || s.district}
                {s.region ? ` · ${s.region}` : ""}
              </p>
              <p
                style={{
                  margin: "0 0 10px",
                  fontSize: 15.5,
                  lineHeight: 1.65,
                  color: TITA.ink,
                  whiteSpace: isExpanded ? "pre-line" : "normal",
                }}
              >
                {isExpanded ? s.description : firstLine(s.description)}
              </p>
              {s.description && s.description.includes("\n") && (
                <button
                  type="button"
                  onClick={() => setExpanded(isExpanded ? null : s.id)}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    marginBottom: 10,
                    fontSize: 14.5,
                    color: TITA.forestMid,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: KOREAN_FONT_STACK,
                    whiteSpace: isExpanded ? "normal" : "nowrap",
                  }}
                >
                  {isExpanded ? "접기" : "자세히 보기"}
                </button>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <Chip>{going > 0 ? `지금 ${going}명 가요` : "첫 신청자를 기다려요"}</Chip>
                {ages && <Chip>{ages}</Chip>}
                {s.costNote && <Chip>{s.costNote.split(".")[0]}</Chip>}
              </div>
              <button type="button" onClick={() => pick(s)} style={primaryBtn(on)}>
                {on ? "이 자리로 할게요" : "이 자리 갈게요"}
              </button>
            </div>
          );
        })}
      </div>

      <p style={{ margin: "14px 0 0", fontSize: 14.5, color: TITA.muted, lineHeight: 1.6, textAlign: "center" }}>
        맞는 자리가 없으세요?{" "}
        <button
          type="button"
          onClick={() => setNotifyMode(true)}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            color: TITA.forestMid,
            fontWeight: 700,
            fontSize: 14.5,
            cursor: "pointer",
            fontFamily: KOREAN_FONT_STACK,
            textDecoration: "underline",
          }}
        >
          다음 자리 알림 받기
        </button>
      </p>

      {picked && (
        <ApplyForm mode="apply" session={picked} onDone={(kind) => setDone(kind)} />
      )}
    </>
  );
}

// ── 신청 폼 ───────────────────────────────────────────────────────────────

function ApplyForm({
  mode,
  session,
  onDone,
  onBack,
}: {
  mode: "apply" | "notify";
  session?: Session;
  onDone: (kind: "applied" | "notify" | "under45") => void;
  onBack?: () => void;
}) {
  const [nick, setNick] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [area, setArea] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const phoneDigits = phone.replace(/\D/g, "");
  const phoneOk = /^01[016789]\d{7,8}$/.test(phoneDigits);
  const ready =
    nick.trim().length >= 1 &&
    phoneOk &&
    age !== "" &&
    (mode === "apply" || area !== "") &&
    agree;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    if (age === "under45") {
      logAnalyticsEvent("jari_under45", {});
      trackPixel("NeedsUnderage", {}, true);
      onDone("under45");
      return;
    }
    setBusy(true);
    setErr(null);
    const backendUrl = process.env.NEXT_PUBLIC_BLOOMAGAIN_BACKEND_URL;
    const ageLabel = AGE_BANDS.find((a) => a.value === age)?.label ?? age;
    const areaLabel = AREAS.find((a) => a.value === area)?.label ?? area;
    const message =
      mode === "apply" && session
        ? `[자리 신청] ${session.cardTitle || session.dateLabel} · ${session.district} · 연령대 ${ageLabel} · 세션 ${session.id}`
        : `[다음 자리 알림] 동네 ${areaLabel} · 연령대 ${ageLabel}`;
    try {
      if (!backendUrl) throw new Error("backend not configured");
      const res = await fetch(`${backendUrl.replace(/\/$/, "")}/api/v1/gyeol/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nick.trim().slice(0, 40),
          contact: phoneDigits,
          message,
          source: mode === "apply" ? "jari" : "jari_notify",
          referrer: typeof document !== "undefined" ? document.referrer || null : null,
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || j?.ok === false) throw new Error("submit failed");
    } catch {
      setBusy(false);
      setErr("지금은 신청이 안 들어갔어요. 잠시 뒤에 한 번만 더 눌러 주세요.");
      return;
    }
    if (mode === "apply" && session) {
      logAnalyticsEvent("jari_apply", { session_id: session.id, age_band: age });
      trackPixel("Lead", { content_name: session.cardTitle || session.id, content_category: "jari" });
      trackPixel("JariApply", { session_id: session.id, age_band: age }, true);
      onDone("applied");
    } else {
      logAnalyticsEvent("jari_notify", { area, age_band: age });
      trackPixel("Lead", { content_name: "next_seat", content_category: "jari_notify" });
      trackPixel("JariNotify", { area, age_band: age }, true);
      onDone("notify");
    }
  }

  return (
    <form
      id="jari-form"
      onSubmit={submit}
      style={{
        marginTop: 20,
        background: TITA.white,
        border: `1px solid ${TITA.sage}`,
        borderRadius: 16,
        padding: "18px 16px 16px",
        scrollMarginTop: 16,
      }}
    >
      {mode === "apply" && session ? (
        <>
          <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: TITA.forestMid }}>
            고른 자리
          </p>
          <p style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 800, color: TITA.forestDeep, lineHeight: 1.4 }}>
            {session.cardTitle || `${session.dateLabel} · ${session.district}`}
          </p>
        </>
      ) : (
        <p style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 800, color: TITA.forestDeep }}>
          다음 자리 알림 받기
        </p>
      )}

      <Field label="부르고 싶은 호칭">
        <input
          type="text"
          value={nick}
          onChange={(e) => setNick(e.target.value)}
          placeholder="예: 은영, 정원 언니, 미소"
          maxLength={40}
          autoComplete="nickname"
          style={inputStyle}
        />
      </Field>
      <Field label="휴대폰 번호" hint="안내 문자를 보내 드릴 번호예요">
        <input
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="010-0000-0000"
          autoComplete="tel"
          style={inputStyle}
        />
      </Field>
      <Field label="연령대">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {AGE_BANDS.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => setAge(a.value)}
              style={choiceStyle(age === a.value)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </Field>
      {mode === "notify" && (
        <Field label="가까운 동네">
          <select value={area} onChange={(e) => setArea(e.target.value)} style={{ ...inputStyle, appearance: "auto" }}>
            <option value="">골라 주세요</option>
            {AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>
      )}

      <label
        style={{
          display: "flex",
          gap: 10,
          alignItems: "flex-start",
          fontSize: 14.5,
          lineHeight: 1.6,
          color: TITA.muted,
          margin: "6px 0 14px",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          style={{ width: 20, height: 20, marginTop: 2, accentColor: TITA.forest }}
        />
        <span>
          자리 안내 문자를 받기 위해 호칭·휴대폰 번호·연령대를 수집하는 데 동의해요. 안내가 끝나면
          지우고, 다른 데 쓰지 않아요.{" "}
          <a href="/privacy/" target="_blank" rel="noreferrer" style={{ color: TITA.forestMid }}>
            개인정보처리방침
          </a>
        </span>
      </label>

      {err && (
        <p style={{ margin: "0 0 10px", fontSize: 14.5, color: "#9A4B33", lineHeight: 1.6 }}>{err}</p>
      )}

      {mode === "apply" && (
        <p style={{ margin: "0 0 10px", fontSize: 14.5, lineHeight: 1.6, color: TITA.ink }}>
          웹에서는 나이를 확인할 수 없어서, 신청 뒤에 앱에서 본인인증을 하셔야 모임 대화방에 초대돼요.
        </p>
      )}

      <button type="submit" disabled={!ready || busy} style={{ ...primaryBtn(true), opacity: ready && !busy ? 1 : 0.45 }}>
        {busy ? "보내는 중…" : mode === "apply" ? "신청하기" : "알림 받기"}
      </button>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          style={{
            display: "block",
            margin: "10px auto 0",
            background: "none",
            border: "none",
            color: TITA.muted,
            fontSize: 14.5,
            cursor: "pointer",
            fontFamily: KOREAN_FONT_STACK,
          }}
        >
          자리 목록으로 돌아가기
        </button>
      )}
    </form>
  );
}

// ── 작은 조각들 ────────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: TITA.white,
        border: `1px solid ${TITA.sage}`,
        borderRadius: 16,
        padding: "20px 18px",
      }}
    >
      {children}
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        fontSize: 13.5,
        fontWeight: 700,
        padding: "4px 10px",
        borderRadius: 999,
        background: TITA.surface,
        color: TITA.ink,
      }}
    >
      {children}
    </span>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: TITA.ink }}>
        {label}
        {hint && <span style={{ fontWeight: 500, color: TITA.muted, marginLeft: 8, fontSize: 13.5 }}>{hint}</span>}
      </p>
      {children}
    </div>
  );
}

const inputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  fontSize: 17,
  padding: "13px 14px",
  borderRadius: 12,
  border: `1.5px solid ${TITA.sage}`,
  background: TITA.cream,
  color: TITA.ink,
  fontFamily: KOREAN_FONT_STACK,
  outline: "none",
};

function choiceStyle(on: boolean): CSSProperties {
  return {
    fontSize: 15.5,
    fontWeight: 700,
    padding: "12px 10px",
    borderRadius: 12,
    border: `1.5px solid ${on ? TITA.forest : TITA.sage}`,
    background: on ? TITA.forest : TITA.cream,
    color: on ? TITA.cream : TITA.ink,
    cursor: "pointer",
    fontFamily: KOREAN_FONT_STACK,
  };
}

function primaryBtn(strong: boolean): CSSProperties {
  return {
    width: "100%",
    fontSize: 17,
    fontWeight: 800,
    padding: "14px 16px",
    borderRadius: 12,
    border: "none",
    background: strong ? TITA.forest : TITA.forestMid,
    color: TITA.cream,
    cursor: "pointer",
    fontFamily: KOREAN_FONT_STACK,
    letterSpacing: "-0.3px",
  };
}
