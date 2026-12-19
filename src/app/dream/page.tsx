"use client";

// "다시 꾸는 꿈" — 티타AI가 미뤄둔 꿈을 묻는 채팅 (45+ 광고 전용 퍼널).
//
// 앱 회원용 꿈 인터뷰(bloomagain-korea functions/dream_interview.js)의 웹판이다.
// 질문은 백엔드(POST /api/v1/dream/web-turn)가 정한다 — 여기서는 보여주고 보내기만.
// 끝나면 "같은 꿈 또래가 티타에 있다" 카드와 앱 받기 버튼을 띄운다.
//
// 화면 원칙(45+):
//  · 글씨 18px 이상, 진한 글자/밝은 바탕. 줄간격 넉넉히.
//  · 보내기 버튼은 크게. 엔터는 줄바꿈 — 모바일 자판에서 실수로 보내지 않게.
//  · 글자 수 표시를 두지 않는다. "얼마나 써야 하나"를 고민하게 만들지 않으려고.
//  · 에러는 탓하지 않는 말로, 같은 글을 다시 보낼 수 있게.

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TITA, KOREAN_FONT_STACK } from "../_components/tita-brand";

// 이 페이지만 마루부리(layout.tsx의 --font-maruburi). 못 받으면 사이트 기본으로.
const DREAM_FONT = `var(--font-maruburi), ${KOREAN_FONT_STACK}`;
import { StoreDownloadButton, type StoreKind } from "../_components/StoreDownloadButton";
import { logAnalyticsEvent } from "@/lib/firebase";
import { trackPixel } from "@/lib/pixel";
import {
  DREAM_OPENING,
  getDreamSessionId,
  readUtm,
  sendDreamTurn,
  sendDreamAfter,
  sendDreamFeedback,
  requestHandoffCode,
  type DreamResult,
  type DreamStatus,
} from "./dream-api";

type Msg = { role: "assistant" | "user"; text: string };

// 2026-11-13 오후: 이름 질문을 뺐다 — 첫 말이 곧 제목의 질문이고, 보기 하나 누르면 대화가 시작된다.
// 첫 답은 눌러서도 할 수 있게 — 광고로 온 53명 중 첫 답을 한 분이 1명(1.9%)이었다(2026-11-13).
// 빈 입력칸에 꿈을 적는 게 가장 어려운 질문이라, 한 번 누르면 대화가 시작되게 한다.
// 2026-11-18: 인터뷰가 2턴(보기 하나 + 글 한 번)으로 줄었다(백엔드 MAX_TURNS). 광고 방문 236세션 중
// 10초 머문 분 94 → 보기 누른 분 19 → 끝까지 간 분 0(11/14~17). 보기는 테두리만 있어 예시 말풍선처럼
// 보였다 — 채운 버튼·왼쪽 정렬·"하나 골라 주세요"로. 미룬 사정·같이 할 사람은 결과 카드 아래 버튼 한 번으로.
// 누른 말은 그대로 회원 답으로 보낸다(서버는 글과 똑같이 다룬다). 그 뒤로는 자유롭게 쓴다.
// 꿈 보기는 우리 설문에서 사람들이 실제로 고른 것에서 왔다(/needs 300명·/enjoy, 2026-07~08):
// 함께라면 해 보고 싶은 것 1위 차 한 잔(24.3%)·2위 사는 얘기(19.6%)·취미(17.3%)·여행(15.3%),
// 가장 혼자라고 느낄 때 1위 "여행 가고 싶을 때"(28%). /enjoy 보기의 전시·공연·운동·산책도 담았다.
// 2026-11-21: 실제 방문자의 꿈에 그림·캘리그라피·굿즈 같은 '손으로 만들기'가 가장 많았는데 보기에 없었다
// (수채화는 '배워 보기' 안쪽에 숨어 있었다). 맨 앞에 둔다. 10초 머문 39명 중 첫 답 11명(28%) — 고를 게
// 자기 이야기처럼 보여야 누른다.
// 첫 말은 화면에서만 짧게 — 바로 위 제목이 같은 질문이라 말풍선이 그대로 되풀이하면 작은 휴대폰
// (갤럭시 S9+ 크기)에서 보기 버튼이 첫 화면 밖으로 밀렸다(2026-11-21). 서버 기록(OPENING)은 그대로다.
const OPENING_ON_SCREEN = "안녕하세요, 티타AI예요. 아래에서 하나 고르시거나 편하게 적어 주세요.";
const LEARN = "간단한 거 하나 배워 보기";
const DREAM_CHIPS = [
  "그림·손으로 뭔가 만들기",
  "같이 여행 가 보기",
  "걷기·등산",
  "전시·공연 보러 다니기",
  LEARN,
  "차 한잔하며 사는 얘기",
  "잘 모르겠어요",
] as const;
// "배워 보기"를 고른 분께 한 번 더 — 하루 이틀이면 맛볼 수 있는 것들.
const LEARN_CHIPS = [
  "휴대폰 사진 잘 찍기",
  "기타·우쿨렐레 코드 몇 개",
  "수채화·색연필 그림",
  "영어 한마디씩",
  "요리 한 가지 제대로",
  "직접 적을게요",
] as const;
const TYPE_OWN = "직접 적을게요";
const ALL_CHIPS = new Set<string>([...DREAM_CHIPS, ...LEARN_CHIPS]);
// '배워 보기' → 세부 보기는 화면에서만 고르고, 서버에는 한 답으로 보낸다(2026-11-21).
// 대화가 2턴이라 세부 보기를 따로 보내면 둘째 답을 써 버려, 진짜 바라는 것(core)을 못 묻고
// 결과 카드 없이 끝났다(운영 시험: "배워 보기" → "수채화" → 질문으로 끝, 카드 없음).
const learnAnswer = (what: string) => `${LEARN} — ${what}`;
const LEARN_BACK = "다른 거 고를게요";
type Failure = { reason: "network" | "limited" | "server"; pending: string | null };

// 광고 문구 A/B. ?v=b 로 들어오면 B. 어느 쪽이 대화를 끝까지 이끄는지 utm.v로 남긴다.
const HEADLINE = {
  a: "요즘 해 보고 싶은데 미뤄둔 거, 있으세요?",
  b: "꿈이 끝난 나이는 없어요.",
} as const;

const LOG_KEY = "dream_log";

// 새로고침해도 대화가 사라지지 않게 본인 브라우저 탭에만 둔다. 탭을 닫으면 사라진다.
function loadLog(): Msg[] {
  try {
    const raw = window.sessionStorage.getItem(LOG_KEY);
    const parsed = raw ? (JSON.parse(raw) as Msg[]) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => m && typeof m.text === "string") : [];
  } catch {
    return [];
  }
}

function saveLog(log: Msg[]) {
  try {
    window.sessionStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-30)));
  } catch {
    /* 저장이 막혀도 대화는 이어진다 */
  }
}

const FAIL_TEXT: Record<Failure["reason"], string> = {
  network: "연결이 잠깐 끊겼어요. 써 주신 말은 아래 칸에 그대로 있어요. 다시 보내 볼까요?",
  limited: "잠깐 이야기가 몰렸어요. 조금 뒤에 다시 보내 주세요.",
  server: "잠깐 문제가 생겼어요. 조금 뒤에 다시 보내 주세요.",
};

export default function DreamPage() {
  const [variant, setVariant] = useState<"a" | "b" | null>(null);
  const [log, setLog] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [status, setStatus] = useState<DreamStatus>("active");
  const [done, setDone] = useState(false);
  // 끝난 대화의 결과 카드(오늘 찾은 마음 · 이번 주 첫걸음). 요약이 실패하면 없다.
  const [result, setResult] = useState<DreamResult | null>(null);
  // "오늘 대화 어떠셨어요?" — 고르기 → (선택) 한마디 → 고맙습니다.
  const [fbRating, setFbRating] = useState<"good" | "ok" | "bad" | null>(null);
  const [fbComment, setFbComment] = useState("");
  const [fbSent, setFbSent] = useState(false);
  // 결과 카드 아래 한 질문 — 같이 할 또래가 있으면 더 쉬울지(인터뷰에서 뺀 together 주제). 버튼 한 번.
  const [afterPeer, setAfterPeer] = useState<boolean | null>(null);
  // 떠나보낸 사람·슬픔을 말한 대화면 끝 질문 둘(같이 할 또래·오늘 어떠셨어요)을 띄우지 않는다(2026-12-19).
  const [grief, setGrief] = useState(false);
  // 이어가기 코드 — 앱 가입 후 '티타 문의'에 보내면 오늘 찾은 첫걸음을 티타AI가 이어서 챙긴다.
  const [handoff, setHandoff] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // '앱 받기'를 눌러 코드를 자동으로 복사해 둔 뒤(돌아와서 보면 안내가 바뀌어 있다).
  const [autoCopied, setAutoCopied] = useState(false);
  // 대화 중 앱 받기 카드 — 이 메시지(log 인덱스) 바로 아래에 붙는다. null이면 안 보임.
  // 두 번째 답을 한 뒤 저절로 한 번 뜨고, 머리의 "앱 받기"를 누르면 그 자리에 뜬다.
  const [appCardAt, setAppCardAt] = useState<number | null>(null);
  // '배워 보기'를 눌러 세부 보기를 고르는 중(아직 서버에 안 보냄).
  const [learnPick, setLearnPick] = useState(false);
  const appCardDismissed = useRef(false);
  const appCardShown = useRef(false);
  const appCardRef = useRef<HTMLDivElement>(null);

  const sidRef = useRef<string>("");
  const utmRef = useRef<Record<string, string>>({});
  const hpRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const doneLogged = useRef(false);
  const started = useRef(false);

  const finish = useCallback((st: DreamStatus, turn: number, fresh: boolean) => {
    setDone(true);
    setStatus(st);
    // 새로고침으로 이미 끝난 대화를 다시 열었을 때(fresh=false)는 두 번 세지 않는다.
    if (doneLogged.current || !fresh) return;
    doneLogged.current = true;
    // 위기로 끝난 대화는 광고 쪽(Meta)에 아무 신호도 보내지 않는다. 그 사람을
    // "완주자" 청중에 넣어 광고를 다시 띄우는 일은 없어야 한다. GA에도 끝난 방식만
    // 거칠게(완주/그만) 남기고 위기는 남기지 않는다 — 건강에 관한 신호라서.
    if (st === "crisis") return;
    logAnalyticsEvent("dream_done", { turn, ended: st === "stopped" ? "stopped" : "completed" });
    trackPixel("DreamDone", { turn }, true);
  }, []);

  const turnOnce = useCallback(
    async (message: string | null) => {
      setWaiting(true);
      setFailure(null);
      const res = await sendDreamTurn({
        sessionId: sidRef.current,
        message,
        utm: utmRef.current,
        hp: hpRef.current?.value ?? "",
      });
      setWaiting(false);
      if (!res.ok) {
        setFailure({ reason: res.reason, pending: message });
        // 보낸 글을 입력칸에 되돌려 둔다. 길게 쓴 이야기를 연결 문제로 잃게 하지 않으려고.
        if (message !== null) setInput((prev) => prev || message);
        return;
      }
      setLog((prev) => {
        const next: Msg[] = [...prev];
        if (message !== null) next.push({ role: "user", text: message });
        // 첫 말을 다시 받았을 때(새로고침) 같은 말을 두 번 쌓지 않는다.
        const last = next[next.length - 1];
        if (!(message === null && last?.role === "assistant" && last.text === res.reply)) {
          next.push({ role: "assistant", text: res.reply });
        }
        saveLog(next);
        // 두 번째 답에 대한 티타AI 말 아래에 앱 카드를 한 번 띄운다. 한두 번은 이야기를
        // 나눈 뒤라 "왜 앱인지"가 보이고, 그보다 늦으면 중간에 떠난 분은 못 본다.
        // 대화는 그대로 이어 갈 수 있다(입력칸은 그대로).
        // 답 두 번 + 그중 하나는 직접 쓴 말일 때 한 번만. 보기만 두 번 눌러도
        // (배워 보기→사진) 진짜 대화가 막 시작될 때라 카드가 끼어들면 안 된다.
        const userMsgs = next.filter((m) => m.role === "user");
        const typed = userMsgs.filter((m) => !ALL_CHIPS.has(m.text) && !m.text.startsWith(`${LEARN} — `)).length;
        if (message !== null && userMsgs.length >= 2 && typed >= 1 && !res.done &&
            !appCardDismissed.current && !appCardShown.current) {
          appCardShown.current = true;
          setAppCardAt(next.length - 1);
        }
        return next;
      });
      if (message !== null) {
        // 몇 번째 답인지만. 글 내용은 절대 분석 도구로 보내지 않는다.
        logAnalyticsEvent("dream_turn", { turn: res.turn });
        trackPixel("DreamTurn", { turn: res.turn }, true);
      } else if (res.turn === 0 && !res.done) {
        logAnalyticsEvent("dream_start", { variant: utmRef.current.v ?? "a" });
        trackPixel("DreamStart", { variant: utmRef.current.v ?? "a" }, true);
      }
      if (res.done) {
        if (res.result) setResult(res.result);
        setGrief(res.grief === true);
        finish(res.status, res.turn, message !== null);
      }
    },
    [finish],
  );

  // 10초 넘게 화면을 본 분을 센다(글 내용 없음). 광고로 와서 바로 나간 분과
  // 읽고도 답하지 않은 분을 가르려고 — 리포트의 webFunnel.stayed10.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (document.visibilityState !== "visible" || !sidRef.current) return;
      logAnalyticsEvent("dream_view_10s", { variant: utmRef.current.v ?? "a" });
      void sendDreamTurn({ sessionId: sidRef.current, message: null, utm: utmRef.current, hp: "", seen: true });
    }, 10_000);
    return () => window.clearTimeout(t);
  }, []);

  // 첫 말 받기. 정적 내보내기라 주소·세션은 마운트 뒤에야 읽을 수 있다.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const { variant: v, utm } = readUtm();
    utmRef.current = utm;
    sidRef.current = getDreamSessionId();
    const restored = loadLog();
    // 마운트 뒤 한 번 정하는 값들이라 이펙트 안에서 상태를 맞춘다.
    /* eslint-disable react-hooks/set-state-in-effect */
    setVariant(v);
    if (restored.length) {
      setLog(restored);
    } else {
      // 첫 말은 기다리지 않고 바로 띄운다(DREAM_OPENING 주석 참고).
      const first: Msg[] = [{ role: "assistant", text: DREAM_OPENING }];
      setLog(first);
      saveLog(first);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    // 뒤에서 조용히 서버를 깨운다(세션 생성 + 냉시동 흡수). 화면은 이걸 기다리지 않고,
    // 실패해도 아무것도 안 띄운다 — 첫 답을 보낼 때 다시 시도된다.
    void sendDreamTurn({
      sessionId: sidRef.current,
      message: null,
      utm: utmRef.current,
      hp: hpRef.current?.value ?? "",
    }).then((res) => {
      if (res.ok && res.turn === 0 && !res.done && !restored.length) {
        logAnalyticsEvent("dream_start", { variant: utmRef.current.v ?? "a" });
        trackPixel("DreamStart", { variant: utmRef.current.v ?? "a" }, true);
      }
      // 끝난 대화를 새로고침으로 다시 열었으면 끝 화면(결과·앱 받기)을 다시 보여 준다. 두 번 세지는 않는다.
      if (res.ok && res.done && restored.length) {
        if (res.result) setResult(res.result);
        setGrief(res.grief === true);
        finish(res.status, res.turn, false);
      }
    });
  }, []);

  // 끝까지 간 대화에만 이어가기 코드를 받아 둔다(세션당 하나라 새로고침해도 같은 코드).
  useEffect(() => {
    if (!done || status !== "completed" || handoff) return;
    let alive = true;
    void requestHandoffCode(sidRef.current).then((c) => {
      if (alive && c) setHandoff(c);
    });
    return () => {
      alive = false;
    };
  }, [done, status, handoff]);

  async function copyHandoff() {
    if (!handoff) return;
    try {
      await navigator.clipboard.writeText(handoff);
    } catch {
      /* 복사가 막혀도 코드는 화면에 크게 보인다 */
    }
    setCopied(true);
    logAnalyticsEvent("dream_handoff_copy", {});
    setTimeout(() => setCopied(false), 2500);
  }

  // 새 말이 오면 아래로. 큰 글씨라 화면 밖으로 밀리기 쉽다.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [log, waiting, failure, done]);

  // 쓰는 만큼 칸이 커진다(최대 6줄쯤). 길게 쓰는 분이 쓴 걸 다시 볼 수 있게.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    // scrollHeight에는 테두리(위아래 2px씩)가 빠져 있다. 그대로 높이로 주면 글이
    // 4px 넘쳐서 빈칸인데도 스크롤 막대가 생겼다(2026-11-12 휴대폰 확인).
    // 테두리만큼 더하고, 최대 높이에 닿기 전까지는 스크롤 막대를 숨긴다.
    const border = ta.offsetHeight - ta.clientHeight;
    const want = ta.scrollHeight + border;
    ta.style.height = `${Math.min(want, 220)}px`;
    ta.style.overflowY = want > 220 ? "auto" : "hidden";
  }, [input]);

  function send() {
    const text = input.trim();
    if (!text || waiting || done) return;
    setInput("");
    const first = log.every((m) => m.role !== "user");
    if (learnPick && first) {
      setLearnPick(false);
      void turnOnce(learnAnswer(text));
      return;
    }
    void turnOnce(text);
  }

  // 빠른 답 — 첫 질문(꿈)과, '배워 보기'를 고른 다음 한 번만 보인다.
  const userCount = log.filter((m) => m.role === "user").length;
  const lastIsAi = log.length > 0 && log[log.length - 1].role === "assistant";
  const chips: readonly string[] =
    !done && !waiting && !failure && lastIsAi && !input.trim()
      ? userCount === 0
        ? learnPick
          ? [...LEARN_CHIPS, LEARN_BACK]
          : DREAM_CHIPS
        : []
      : [];

  function onChip(label: string) {
    logAnalyticsEvent("dream_chip", { step: learnPick ? "learn" : "dream", label });
    if (label === TYPE_OWN) {
      taRef.current?.focus();
      return;
    }
    if (label === LEARN_BACK) {
      setLearnPick(false);
      return;
    }
    if (userCount === 0 && label === LEARN) {
      setLearnPick(true);
      return;
    }
    if (learnPick) {
      setLearnPick(false);
      void turnOnce(learnAnswer(label));
      return;
    }
    void turnOnce(label);
  }

  function retry() {
    if (!failure) return;
    // 첫 말을 못 받았으면 첫 말부터, 아니면 입력칸에 되돌려 둔 글을 보낸다(고쳐 썼으면 고친 글).
    if (failure.pending === null) {
      void turnOnce(null);
      return;
    }
    const text = input.trim() || failure.pending;
    setInput("");
    void turnOnce(text);
  }

  function sendFeedback(rating: "good" | "ok" | "bad", comment?: string) {
    // 고르는 순간 한 번 보내고(창을 닫아도 남게), 한마디를 쓰면 같은 세션 줄을 고친다.
    void sendDreamFeedback({ sessionId: sidRef.current, rating, comment });
    if (comment === undefined) logAnalyticsEvent("dream_feedback", { rating });
  }

  function onStoreClick(store: StoreKind, source: string) {
    // where: 대화 중(dream_mid)인지 끝(dream_result)인지 — 어디서 받는지 봐야 자리를 고친다.
    logAnalyticsEvent("dream_download", { store, where: source });
    trackPixel("DreamDownload", { store, where: source }, true);
    // 우리 리포트에도 남긴다(코드 받음 → 앱 받기 → 앱에서 연결, 어디서 끊기는지).
    void sendDreamTurn({ sessionId: sidRef.current, message: null, utm: utmRef.current, hp: "", store: true });
    // 누르는 순간 코드를 복사해 둔다 — 가입 뒤 '티타 문의'에 붙여 넣기만 하면 되게.
    // 사용자 제스처(클릭) 안이라 클립보드 쓰기가 허용된다. 실패해도 이동은 막지 않는다.
    if (handoff) {
      try {
        void navigator.clipboard?.writeText(handoff).catch(() => {});
      } catch {
        /* 복사가 막혀도 코드는 화면에 크게 보인다 */
      }
      setAutoCopied(true);
    }
  }

  function openAppCard() {
    appCardDismissed.current = false;
    setAppCardAt(log.length - 1);
    logAnalyticsEvent("dream_app_card_open", { turn: log.filter((m) => m.role === "user").length });
    requestAnimationFrame(() =>
      appCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  function closeAppCard() {
    appCardDismissed.current = true;
    setAppCardAt(null);
  }

  // ── 스타일 ────────────────────────────────────────────────────────────
  const bubbleBase: React.CSSProperties = {
    maxWidth: "88%",
    padding: "14px 18px",
    fontSize: 18,
    lineHeight: 1.75,
    letterSpacing: "-0.2px",
    whiteSpace: "pre-wrap",
    wordBreak: "keep-all",
    overflowWrap: "anywhere",
    margin: 0,
  };
  const aiBubble: React.CSSProperties = {
    ...bubbleBase,
    alignSelf: "flex-start",
    background: TITA.white,
    color: TITA.ink,
    border: `1.5px solid ${TITA.sage}`,
    borderRadius: "6px 20px 20px 20px",
  };
  const userBubble: React.CSSProperties = {
    ...bubbleBase,
    alignSelf: "flex-end",
    background: TITA.forest,
    color: TITA.cream,
    borderRadius: "20px 6px 20px 20px",
  };
  const bigBtn: React.CSSProperties = {
    fontFamily: DREAM_FONT,
    fontSize: 18,
    fontWeight: 700,
    borderRadius: 999,
    border: "none",
    cursor: "pointer",
  };

  return (
    <main
      style={{
        minHeight: "100dvh",
        background: TITA.cream,
        fontFamily: DREAM_FONT,
        color: TITA.ink,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <style>{`
        @keyframes dreamDot { 0%, 80%, 100% { opacity: .25; transform: translateY(0) }
                              40% { opacity: 1; transform: translateY(-4px) } }
        .dream-dot { width: 9px; height: 9px; border-radius: 50%; background: ${TITA.forestMid};
                     display: inline-block; animation: dreamDot 1.2s infinite ease-in-out; }
        .dream-ta:focus { outline: 3px solid ${TITA.camel}; outline-offset: 1px; }
        @media (prefers-reduced-motion: reduce) { .dream-dot { animation: none; opacity: .7 } }
        /* 아주 작은 화면(아이폰 SE 등)에선 예시 한 줄을 접는다 — 보기 버튼이 첫 화면에 남는 게 먼저다. */
        @media (max-height: 620px) { .dream-example { display: none } }
      `}</style>

      <div style={{ width: "100%", maxWidth: 560, padding: "24px 18px 0", flex: 1 }}>
        {/* 머리 — 광고 문구 */}
        <header style={{ marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              textDecoration: "none",
              color: TITA.forest,
              fontSize: 17,
              fontWeight: 700,
            }}
          >
            <span
              style={{
                background: TITA.forest,
                color: TITA.cream,
                borderRadius: 10,
                padding: "4px 9px",
                fontSize: 15,
              }}
            >
              티타
            </span>
            다시 꾸는 꿈
          </Link>
          {/* 대화 중에도 언제든 앱으로. 끝난 뒤엔 아래 큰 카드가 있으니 숨긴다. */}
          {!done && (
            <button
              type="button"
              onClick={openAppCard}
              style={{
                fontFamily: DREAM_FONT,
                fontSize: 16,
                fontWeight: 700,
                color: TITA.forest,
                background: TITA.white,
                border: `1.5px solid ${TITA.forest}`,
                borderRadius: 999,
                padding: "9px 16px",
                minHeight: 44,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              앱 받기
            </button>
          )}
          </div>
          {/* 문구가 정해지기 전(마운트 전)엔 자리만 잡는다 — A가 B로 바뀌며 깜빡이지 않게. */}
          <h1
            style={{
              margin: "16px 0 8px",
              minHeight: 74,
              fontSize: 27,
              lineHeight: 1.4,
              letterSpacing: "-0.6px",
              fontWeight: 700,
              color: TITA.forestDeep,
              wordBreak: "keep-all",
            }}
          >
            {variant ? HEADLINE[variant] : ""}
          </h1>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.7, color: TITA.ink }}>
            1분, 가입 없이. 하나 고르고 한 번만 답하면 이렇게 정리해 드려요.
          </p>
          {/* 무엇을 받는지 예시 한 줄(2026-11-21). 10초 머문 분 중 첫 답이 28%뿐 — 왜 답하는지가 보이게.
              카드 대신 한 줄로: 휴대폰 첫 화면에서 보기 버튼을 밀어내지 않도록. */}
          <p
            aria-label="끝나면 받는 정리 예시"
            className="dream-example"
            style={{
              margin: "8px 0 0",
              padding: "8px 12px",
              borderRadius: 12,
              background: TITA.surface,
              fontSize: 15,
              lineHeight: 1.6,
              color: TITA.forestDeep,
              wordBreak: "keep-all",
            }}
          >
            예) 진짜 바라는 것 <b>몰입하는 시간</b> · 첫걸음 <b>문구점에서 색연필 골라 보기</b>
          </p>
        </header>

        {/* 대화 */}
        <section
          aria-label="티타AI와 나누는 대화"
          aria-live="polite"
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          {log.map((m, i) => (
            <Fragment key={i}>
              <p style={m.role === "assistant" ? aiBubble : userBubble}>
                {i === 0 && m.text === DREAM_OPENING ? OPENING_ON_SCREEN : m.text}
              </p>
              {i === appCardAt && !done && (
                <div
                  ref={appCardRef}
                  style={{
                    background: TITA.surface,
                    border: `1.5px solid ${TITA.forest}`,
                    borderRadius: 20,
                    padding: "18px 18px 16px",
                    textAlign: "center",
                  }}
                >
                  <p style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 700, lineHeight: 1.5, color: TITA.forestDeep, wordBreak: "keep-all" }}>
                    같은 꿈을 가진 또래가 티타에 있어요
                  </p>
                  <p style={{ margin: "0 0 14px", fontSize: 16.5, lineHeight: 1.65, color: TITA.ink, wordBreak: "keep-all" }}>
                    앱에서 또래를 만나 같이 시작해 보세요.
                    <br />
                    여기 이야기는 그대로 이어 가셔도 돼요.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <StoreDownloadButton
                      source="dream_mid"
                      label="티타 앱 받기 (무료)"
                      onStoreClick={onStoreClick}
                      style={{ fontSize: 17, padding: "15px 26px", minWidth: 220 }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={closeAppCard}
                    style={{
                      display: "block",
                      margin: "10px auto 0",
                      fontFamily: DREAM_FONT,
                      fontSize: 16,
                      color: TITA.forestMid,
                      background: "none",
                      border: "none",
                      textDecoration: "underline",
                      textUnderlineOffset: 3,
                      padding: "10px 12px",
                      cursor: "pointer",
                    }}
                  >
                    이야기 계속할게요
                  </button>
                </div>
              )}
            </Fragment>
          ))}

          {chips.length > 0 && (
            <div role="group" aria-label="눌러서 답하기" style={{ marginTop: 4 }}>
              {/* 버튼답게 — 채운 색, 왼쪽 정렬, 할 일 한 줄. 테두리만 있는 알약은 '예시 말풍선'으로 읽혔다. */}
              <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: TITA.forestMid }}>
                {learnPick ? "무엇을 배워 볼까요? 하나 골라 주세요" : "하나 골라 주세요"}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-start" }}>
                {chips.map((c) => {
                  const soft = c === TYPE_OWN || c === "잘 모르겠어요" || c === LEARN_BACK;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChip(c)}
                      style={{
                        ...bigBtn,
                        fontSize: 17,
                        fontWeight: 700,
                        minHeight: 48,
                        padding: "10px 16px",
                        background: soft ? TITA.surface : TITA.forest,
                        color: soft ? TITA.forestDeep : TITA.cream,
                        border: soft ? `1.5px solid ${TITA.sage}` : "none",
                        boxShadow: soft ? "none" : "0 4px 12px rgba(31,78,61,0.22)",
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}


          {waiting && (
            <div
              style={{ ...aiBubble, display: "flex", gap: 7, alignItems: "center", padding: "18px 20px" }}
              role="status"
            >
              <span className="dream-dot" />
              <span className="dream-dot" style={{ animationDelay: ".15s" }} />
              <span className="dream-dot" style={{ animationDelay: ".3s" }} />
              <span style={{ position: "absolute", left: -9999 }}>티타AI가 답을 쓰고 있어요</span>
            </div>
          )}

          {failure && (
            <div
              role="alert"
              style={{
                background: TITA.surface,
                border: `1.5px solid ${TITA.camel}`,
                borderRadius: 18,
                padding: "16px 18px",
              }}
            >
              <p style={{ margin: "0 0 12px", fontSize: 17, lineHeight: 1.7 }}>
                {FAIL_TEXT[failure.reason]}
              </p>
              <button
                type="button"
                onClick={retry}
                style={{ ...bigBtn, padding: "14px 26px", background: TITA.forest, color: TITA.cream }}
              >
                다시 보내기
              </button>
            </div>
          )}
        </section>

        {/* 끝 — 위기로 끝났으면 상담 전화만. 그 아래에 앱 홍보를 두지 않는다. */}
        {done && status === "crisis" && (
          <div
            style={{
              marginTop: 22,
              background: TITA.white,
              border: `2px solid ${TITA.forest}`,
              borderRadius: 20,
              padding: "20px 18px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <a href="tel:109" style={{ ...bigBtn, display: "block", textAlign: "center", padding: "16px", background: TITA.forest, color: TITA.cream, textDecoration: "none" }}>
              자살예방상담전화 109 걸기
            </a>
            <a href="tel:15770199" style={{ ...bigBtn, display: "block", textAlign: "center", padding: "16px", background: TITA.surface, color: TITA.forestDeep, textDecoration: "none", border: `1.5px solid ${TITA.forest}` }}>
              정신건강상담전화 1577-0199 걸기
            </a>
          </div>
        )}

        {/* 결과 카드 — 대화에서 찾은 '진짜 바라는 것'과 이번 주 첫걸음. 캡처해 두기 좋게 한 장으로. */}
        {done && status === "completed" && result && (
          <div
            style={{
              marginTop: 22,
              background: TITA.forest,
              color: TITA.cream,
              borderRadius: 22,
              padding: "22px 20px",
            }}
          >
            <p style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: TITA.sage }}>
              오늘 티타AI와 찾은 것
            </p>
            {result.core_want && (
              <>
                <p style={{ margin: "0 0 4px", fontSize: 15, color: TITA.sage }}>진짜 바라는 것</p>
                <p style={{ margin: "0 0 16px", fontSize: 21, lineHeight: 1.5, fontWeight: 700, wordBreak: "keep-all" }}>
                  {result.core_want}
                </p>
              </>
            )}
            {result.first_step && (
              <>
                <p style={{ margin: "0 0 4px", fontSize: 15, color: TITA.sage }}>이번 주 첫걸음</p>
                <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55, fontWeight: 700, wordBreak: "keep-all" }}>
                  {result.first_step}
                </p>
              </>
            )}
          </div>
        )}

        {/* 한 질문 — 인터뷰를 2턴으로 줄이며 뺀 '같이 할 사람'. 버튼 한 번이면 끝. 이 답이 피봇 핵심 가설(wants_peer)이다. */}
        {done && status === "completed" && !grief && (
          <div
            style={{
              marginTop: 18,
              background: TITA.white,
              border: `1.5px solid ${TITA.sage}`,
              borderRadius: 20,
              padding: "18px 18px",
              textAlign: "center",
            }}
          >
            {afterPeer !== null ? (
              <p style={{ margin: 0, fontSize: 17, color: TITA.forestDeep, fontWeight: 700 }}>
                {afterPeer ? "그러시군요. 아래에서 같이 할 분을 찾아보세요." : "알겠어요. 혼자 시작하는 것도 좋은 걸음이에요."}
              </p>
            ) : (
              <>
                <p style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 700, color: TITA.forestDeep, wordBreak: "keep-all" }}>
                  하나만 더요. 같이 할 또래가 있으면 더 쉬울까요?
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  {([
                    [true, "같이 하면 좋겠어요"],
                    [false, "혼자가 편해요"],
                  ] as const).map(([v, label]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setAfterPeer(v);
                        logAnalyticsEvent("dream_after", { wants_peer: v ? "yes" : "no" });
                        void sendDreamAfter({ sessionId: sidRef.current, wantsPeer: v });
                      }}
                      style={{
                        ...bigBtn,
                        fontSize: 17,
                        padding: "12px 20px",
                        minHeight: 52,
                        background: v ? TITA.forest : TITA.surface,
                        color: v ? TITA.cream : TITA.forestDeep,
                        border: v ? "none" : `1.5px solid ${TITA.sage}`,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {done && status !== "crisis" && (
          <div
            style={{
              marginTop: 22,
              background: TITA.white,
              border: `2px solid ${TITA.forest}`,
              borderRadius: 22,
              padding: "24px 20px",
              textAlign: "center",
            }}
          >
            <p
              style={{
                margin: "0 0 10px",
                fontSize: 23,
                lineHeight: 1.45,
                fontWeight: 700,
                letterSpacing: "-0.5px",
                color: TITA.forestDeep,
                wordBreak: "keep-all",
              }}
            >
              {/* 같은 꿈 갈래에 '또래 찾기'를 동의한 회원 수(백엔드 dream_peers, 2026-11-24). 85%가 "같이 하면
                  좋겠어요"인데 앱 받기는 6명 중 1명 — "정말 있나"를 숫자로 보여 준다. 5명 미만이면 숫자 없이. */}
              {result?.peers?.n ? (
                <>
                  &lsquo;{result.peers.label}&rsquo; 꿈을 가진 또래가
                  <br />
                  지금 티타에 <span style={{ color: TITA.forest, textDecoration: "underline", textDecorationColor: TITA.camel, textUnderlineOffset: 6 }}>{result.peers.n}명</span> 있어요
                </>
              ) : result?.peers ? (
                <>
                  &lsquo;{result.peers.label}&rsquo; 꿈을 가진 또래가
                  <br />
                  티타에 모이고 있어요
                </>
              ) : (
                <>
                  이 꿈, 같이 할 또래가
                  <br />
                  티타에 있어요
                </>
              )}
            </p>
            <p style={{ margin: "0 0 14px", fontSize: 17, lineHeight: 1.7, color: TITA.ink, wordBreak: "keep-all" }}>
              45세 이상, 본인인증을 마친 또래만 모여요.
              <br />
              같은 꿈을 가진 분과 천천히 시작해 보세요.
            </p>
            {/* 가입까지 몇 걸음인지 미리 보여 준다 — "어려울까 봐"에서 많이 멈춘다. */}
            <ol
              style={{
                listStyle: "none",
                margin: "0 auto 18px",
                padding: "12px 16px",
                maxWidth: 320,
                textAlign: "left",
                background: TITA.surface,
                borderRadius: 14,
                fontSize: 16,
                lineHeight: 1.9,
                color: TITA.ink,
              }}
            >
              <li>① 앱 받기 (무료)</li>
              <li>② 휴대폰 본인인증으로 가입 — 1~2분</li>
              {handoff ? (
                <li>③ &lsquo;티타 문의&rsquo;에 코드 붙여 넣기</li>
              ) : (
                <li>③ 같은 꿈 또래와 인사 나누기</li>
              )}
            </ol>
            {handoff && (
              <div
                style={{
                  margin: "0 auto 18px",
                  maxWidth: 320,
                  border: `2px dashed ${TITA.forest}`,
                  borderRadius: 16,
                  padding: "14px 12px",
                }}
              >
                <p style={{ margin: "0 0 6px", fontSize: 15, color: TITA.forestMid }}>이어가기 코드 (30일 동안 써요)</p>
                <p
                  style={{
                    margin: "0 0 10px",
                    fontSize: 28,
                    fontWeight: 700,
                    letterSpacing: "2px",
                    color: TITA.forestDeep,
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                  }}
                >
                  {handoff}
                </p>
                <button
                  type="button"
                  onClick={copyHandoff}
                  style={{ ...bigBtn, fontSize: 16, padding: "10px 22px", background: TITA.surface, color: TITA.forest, border: `1.5px solid ${TITA.forest}` }}
                >
                  {copied || autoCopied ? "복사해 뒀어요" : "코드 복사"}
                </button>
                <p style={{ margin: "10px 0 0", fontSize: 14, color: TITA.forestMid, wordBreak: "keep-all" }}>
                  {autoCopied
                    ? "코드를 복사해 뒀어요. 가입하신 뒤 ‘티타 문의’에 붙여 넣기만 하시면 돼요. "
                    : "아래 ‘앱 받기’를 누르면 코드가 저절로 복사돼요. "}
                  오늘 찾은 첫걸음을 티타AI가 이어서 챙기고, 일주일 뒤 &ldquo;해 보셨어요?&rdquo; 하고 여쭤봐요.
                </p>
              </div>
            )}
            {/* /needs 등과 같은 다운로드 버튼 — 인앱 브라우저·기기 오감지 처리가 다 들어 있다. */}
            <StoreDownloadButton
              source="dream_result"
              playReferrer={handoff ? `utm_source=dream&utm_content=${handoff}` : undefined}
              label="티타에서 또래 찾기 (무료)"
              onStoreClick={onStoreClick}
              style={{ fontSize: 18, padding: "18px 28px", minWidth: 240, boxShadow: "0 10px 26px rgba(31,78,61,0.28)" }}
            />
          </div>
        )}

        {/* 대화 뒤 피드백 — 앱 받기 아래에 작게. 고르면 바로 저장되고, 한마디는 선택. */}
        {done && status !== "crisis" && !grief && (
          <div
            style={{
              marginTop: 18,
              background: TITA.white,
              border: `1.5px solid ${TITA.sage}`,
              borderRadius: 20,
              padding: "18px 18px",
              textAlign: "center",
            }}
          >
            {fbSent ? (
              <p style={{ margin: 0, fontSize: 17, color: TITA.forestDeep, fontWeight: 700 }}>
                들려주셔서 고맙습니다. 더 좋은 대화로 고쳐 갈게요.
              </p>
            ) : (
              <>
                <p style={{ margin: "0 0 12px", fontSize: 17, fontWeight: 700, color: TITA.forestDeep }}>
                  오늘 티타AI와의 대화, 어떠셨어요?
                </p>
                <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                  {([
                    ["good", "좋았어요"],
                    ["ok", "그저 그래요"],
                    ["bad", "별로였어요"],
                  ] as const).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={fbRating === k}
                      onClick={() => {
                        setFbRating(k);
                        sendFeedback(k);
                      }}
                      style={{
                        ...bigBtn,
                        fontSize: 16,
                        padding: "12px 18px",
                        minHeight: 48,
                        background: fbRating === k ? TITA.forest : TITA.white,
                        color: fbRating === k ? TITA.cream : TITA.forest,
                        border: `1.5px solid ${TITA.forest}`,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {fbRating && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (fbComment.trim()) sendFeedback(fbRating, fbComment);
                      setFbSent(true);
                    }}
                    style={{ marginTop: 14 }}
                  >
                    <label htmlFor="dream-fb" style={{ display: "block", fontSize: 15, color: TITA.forestMid, marginBottom: 8 }}>
                      {fbRating === "good" ? "어떤 점이 좋으셨어요? (선택)" : "무엇이 아쉬우셨어요? (선택)"}
                    </label>
                    <textarea
                      id="dream-fb"
                      rows={2}
                      maxLength={500}
                      value={fbComment}
                      onChange={(e) => setFbComment(e.target.value)}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        fontFamily: DREAM_FONT,
                        fontSize: 17,
                        lineHeight: 1.6,
                        border: `1.5px solid ${TITA.sage}`,
                        borderRadius: 14,
                        padding: "10px 14px",
                        resize: "none",
                      }}
                    />
                    <button
                      type="submit"
                      style={{ ...bigBtn, marginTop: 10, fontSize: 16, padding: "12px 24px", background: TITA.forest, color: TITA.cream }}
                    >
                      {fbComment.trim() ? "보내기" : "괜찮아요"}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        )}

        <div ref={endRef} style={{ height: 8 }} />
      </div>

      {/* 입력 — 화면 아래에 붙여 둔다. 끝나면 치운다. */}
      {!done && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          style={{
            position: "sticky",
            bottom: 0,
            width: "100%",
            background: TITA.cream,
            borderTop: `1px solid ${TITA.sage}`,
            display: "flex",
            justifyContent: "center",
            padding: "12px 18px calc(12px + env(safe-area-inset-bottom))",
          }}
        >
          <div style={{ width: "100%", maxWidth: 560, display: "flex", gap: 10, alignItems: "flex-end" }}>
            {/* 숨은 칸 — 사람은 보지도 채우지도 않는다. 채워져 오면 백엔드가 봇으로 본다. */}
            <input
              ref={hpRef}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              defaultValue=""
              style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }}
            />
            <label htmlFor="dream-input" style={{ position: "absolute", left: -9999 }}>
              티타AI에게 보낼 말
            </label>
            <textarea
              id="dream-input"
              ref={taRef}
              className="dream-ta"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // 컴퓨터에서는 Ctrl/⌘+Enter로도 보낸다. 그냥 Enter는 줄바꿈.
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="편하게 적어 주세요"
              disabled={waiting && log.length === 0}
              style={{
                flex: 1,
                resize: "none",
                fontFamily: DREAM_FONT,
                fontSize: 18,
                lineHeight: 1.6,
                color: TITA.ink,
                background: TITA.white,
                border: `2px solid ${TITA.forest}`,
                borderRadius: 18,
                padding: "13px 16px",
                minHeight: 58,
                maxHeight: 220,
                overflowY: "hidden",
                boxSizing: "border-box",
              }}
            />
            <button
              type="submit"
              disabled={waiting || !input.trim()}
              style={{
                ...bigBtn,
                minWidth: 88,
                minHeight: 58,
                padding: "0 20px",
                background: waiting || !input.trim() ? TITA.mutedSoft : TITA.forest,
                color: TITA.cream,
                cursor: waiting || !input.trim() ? "default" : "pointer",
              }}
            >
              보내기
            </button>
          </div>
        </form>
      )}

      <p
        style={{
          width: "100%",
          maxWidth: 560,
          margin: 0,
          padding: "14px 18px 22px",
          fontSize: 17,
          lineHeight: 1.65,
          // muted(#6B7D6E)는 크림 바탕에서 대비가 4.5:1에 못 미친다. 45+ 화면이라 한 단계 진하게.
          color: TITA.forestMid,
        }}
      >
        언제든 &lsquo;그만&rsquo;이라고 하시면 멈춰요. 전화번호·주소는 쓰지 않으셔도 돼요.{" "}
        티타AI가 답해요. 나눈 이야기는 서비스를 고치는 데만 쓰고, 이름은 요약·분석에 넣지 않으며, 90일 뒤 지워요.{" "}
        {/* 비회원에게서 글을 받는 페이지라 처리방침으로 가는 길을 바로 옆에 둔다. */}
        <Link
          href="/privacy/"
          style={{ color: TITA.forest, textDecoration: "underline", textUnderlineOffset: 3 }}
        >
          개인정보 처리방침
        </Link>
      </p>
    </main>
  );
}
