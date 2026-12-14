// Google Ads API 공용 헬퍼 — scripts/google-ads/*.mjs 가 같이 쓴다.
//
// 환경변수 (.env.local 또는 환경변수. 시크릿 쓰기는 사람이 직접):
//   GOOGLE_ADS_CLIENT_ID          Google Cloud OAuth 데스크톱 클라이언트 ID. 이 클라이언트를 만든 Cloud 프로젝트의
//                                 "접근 수준"(Test/Explorer/Basic)이 API 권한을 정한다 (2026-09-09부터. 개발자 토큰 폐지)
//   GOOGLE_ADS_CLIENT_SECRET      같은 클라이언트의 시크릿
//   GOOGLE_ADS_REFRESH_TOKEN      auth.mjs 로 받은 리프레시 토큰
//   GOOGLE_ADS_CUSTOMER_ID        광고 계정 고객 ID (326-035-9650 처럼 하이픈 있어도 된다)
//   GOOGLE_ADS_LOGIN_CUSTOMER_ID  선택. 관리자 계정(MCC)을 거쳐 들어갈 때 그 MCC의 고객 ID
//   GOOGLE_ADS_DEVELOPER_TOKEN    선택·구식. 2026-09-09 폐지돼 서버가 무시한다. 있으면 보내긴 하지만 없어도 된다
//   GOOGLE_ADS_API_VERSION        선택. 기본 v26 (2026-10 출시. 메이저는 1년 뒤 종료되니 그때 올린다)
//
// 토큰·시크릿은 헤더/본문으로만 보내고 로그·에러·장부 어디에도 남기지 않는다.
// 의존성 없음 (Node 20+ fetch). 표 출력·숫자 포맷은 meta-ads/lib.mjs 것을 그대로 쓴다.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export { printTable, fmtInt, fmtMoney, argv, flag, opt, positional } from "../meta-ads/lib.mjs";

export const ROOT = resolve(process.cwd());
export const HERE = dirname(fileURLToPath(import.meta.url));
export const LEDGER = join(HERE, "ledger.json");
const ENV_LOCAL = join(ROOT, ".env.local");

// ── .env.local 읽기 (dotenv 없이. meta-ads/lib.mjs 가 먼저 읽었으면 이미 들어가 있다) ──
if (existsSync(ENV_LOCAL)) {
  for (const line of (await readFile(ENV_LOCAL, "utf8")).split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const env = (k) => (process.env[k] || "").trim();
const DEVELOPER_TOKEN = env("GOOGLE_ADS_DEVELOPER_TOKEN");
const CLIENT_ID = env("GOOGLE_ADS_CLIENT_ID");
const CLIENT_SECRET = env("GOOGLE_ADS_CLIENT_SECRET");
const REFRESH_TOKEN = env("GOOGLE_ADS_REFRESH_TOKEN");
export const VERSION = env("GOOGLE_ADS_API_VERSION") || "v26";
export const HOST = "googleads.googleapis.com";
/** 고객 ID는 숫자만. "326-035-9650" → "3260359650" */
export const digits = (s) => String(s || "").replace(/\D/g, "");
export const CUSTOMER_ID = digits(env("GOOGLE_ADS_CUSTOMER_ID")) || undefined;
export const LOGIN_CUSTOMER_ID = digits(env("GOOGLE_ADS_LOGIN_CUSTOMER_ID")) || undefined;
export const fmtCustomerId = (id) => (digits(id).length === 10 ? digits(id).replace(/(\d{3})(\d{3})(\d{4})/, "$1-$2-$3") : String(id || "-"));

export const HELP_ENV =
  "GOOGLE_ADS_CLIENT_ID · GOOGLE_ADS_CLIENT_SECRET · GOOGLE_ADS_REFRESH_TOKEN · GOOGLE_ADS_CUSTOMER_ID 를 .env.local에 넣을 것 — 받는 법은 scripts/google-ads/README.md";

/** OAuth 클라이언트 ID·시크릿만 있는지 (auth.mjs 용). 없으면 빠진 이름을 돌려준다. */
export function missingClient() {
  const m = [];
  if (!CLIENT_ID) m.push("GOOGLE_ADS_CLIENT_ID");
  if (!CLIENT_SECRET) m.push("GOOGLE_ADS_CLIENT_SECRET");
  return m;
}
export const oauthClient = () => ({ clientId: CLIENT_ID, clientSecret: CLIENT_SECRET });

/** API를 부르기 전에. 하나라도 없으면 한 줄 안내하고 종료. */
export function needAuth() {
  const missing = missingClient();
  if (!REFRESH_TOKEN) missing.push("GOOGLE_ADS_REFRESH_TOKEN");
  if (!CUSTOMER_ID) missing.push("GOOGLE_ADS_CUSTOMER_ID");
  if (missing.length === 4) { console.error(`구글 애즈 API 설정이 없다 — ${HELP_ENV}`); process.exit(1); }
  if (missing.length) { console.error(`${missing.join("·")} 없음 — 나머지는 있다. 받는 법은 scripts/google-ads/README.md`); process.exit(1); }
}

// ── 시크릿 가리기. 에러 본문이나 URL에 섞여 나와도 밖으로 안 나가게. ──
let accessToken = "";
export function redact(s) {
  if (typeof s !== "string") return s;
  let out = s;
  for (const [val, name] of [[DEVELOPER_TOKEN, "DEVELOPER_TOKEN"], [CLIENT_SECRET, "CLIENT_SECRET"], [REFRESH_TOKEN, "REFRESH_TOKEN"], [accessToken, "ACCESS_TOKEN"]]) {
    if (val && val.length >= 8) out = out.split(val).join(`<GOOGLE_ADS_${name}>`);
  }
  return out.replace(/ya29\.[\w.-]+/g, "<ACCESS_TOKEN>").replace(/1\/\/0[\w-]{20,}/g, "<REFRESH_TOKEN>");
}

// ── OAuth: 리프레시 토큰 → 액세스 토큰 (약 1시간짜리. 프로세스 안에서만 들고 있는다) ──
export const SCOPE = "https://www.googleapis.com/auth/adwords";
export async function tokenRequest(params) {
  let res;
  try {
    res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
    });
  } catch (err) {
    throw new Error(redact(`OAuth 토큰 요청 → 네트워크 오류: ${err.message}`));
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const hint = {
      invalid_grant: "리프레시 토큰이 만료·철회됐거나 다른 클라이언트로 받은 것이다. node scripts/google-ads/auth.mjs 로 다시 받을 것. (테스트 모드 OAuth 앱은 7일마다 만료된다 → README)",
      invalid_client: "클라이언트 ID·시크릿이 틀렸다.",
      unauthorized_client: "데스크톱 앱 유형 클라이언트가 아니거나 리다이렉트가 안 맞는다.",
    }[json.error];
    throw new Error(redact(`OAuth ${json.error || res.status}: ${json.error_description || ""}${hint ? ` — ${hint}` : ""}`));
  }
  return json;
}
export async function getAccessToken() {
  if (accessToken) return accessToken;
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: REFRESH_TOKEN });
  accessToken = t.access_token;
  return accessToken;
}

// ── API 에러. 구글이 준 GoogleAdsFailure를 풀어서 사람이 읽을 수 있게. ──
export class AdsApiError extends Error {
  constructor(method, path, status, body) {
    const e = body?.error || body || {};
    const failures = (e.details || []).flatMap((d) => d.errors || []);
    const lines = failures.map((f) => {
      const code = Object.entries(f.errorCode || {}).map(([k, v]) => `${k}.${v}`).join(",");
      const loc = (f.location?.fieldPathElements || []).map((p) => p.fieldName + (p.index !== undefined ? `[${p.index}]` : "")).join(".");
      return `  - ${code}${loc ? ` @ ${loc}` : ""}: ${f.message}${f.trigger?.stringValue ? ` (값: ${f.trigger.stringValue})` : ""}`;
    });
    const reqId = (e.details || []).find((d) => d.requestId)?.requestId;
    super(redact([`${method} ${path} → ${e.status || ""} ${e.message || `HTTP ${status}`}`.trim(), ...lines, reqId ? `  request-id ${reqId}` : ""].filter(Boolean).join("\n")));
    this.name = "AdsApiError";
    this.status = status;
    this.body = body;
    this.failures = failures;
  }
}

/** REST 한 번. path 는 "customers/123/googleAds:searchStream" 처럼 버전 뒤 경로. */
export async function api(method, path, body) {
  const url = `https://${HOST}/${VERSION}/${path}`;
  const headers = {
    authorization: `Bearer ${await getAccessToken()}`,
    "content-type": "application/json",
  };
  if (DEVELOPER_TOKEN) headers["developer-token"] = DEVELOPER_TOKEN; // 2026-09 폐지. 서버가 무시하지만 있으면 보낸다 (나중 메이저에서 거부되면 .env.local에서 지울 것)
  if (LOGIN_CUSTOMER_ID) headers["login-customer-id"] = LOGIN_CUSTOMER_ID;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (err) {
    throw new Error(redact(`${method} ${path} → 네트워크 오류: ${err.message}`));
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: redact(text) }; }
  if (!res.ok) throw new AdsApiError(method, path, res.status, Array.isArray(json) ? json[0] : json);
  return json;
}

/** GAQL. searchStream 은 청크 배열로 오니 results 를 한 배열로 합쳐 준다. */
export async function gaql(query, customerId = CUSTOMER_ID) {
  const chunks = await api("POST", `customers/${customerId}/googleAds:searchStream`, { query });
  return (Array.isArray(chunks) ? chunks : [chunks]).flatMap((c) => c.results || []);
}

/** 여러 mutate 를 한 요청으로 (원자적: 하나 실패하면 전부 안 만들어진다). 임시 리소스명 customers/X/campaignBudgets/-1 꼴을 쓸 수 있다. */
export async function mutateAll(operations, { validateOnly = false, customerId = CUSTOMER_ID } = {}) {
  return api("POST", `customers/${customerId}/googleAds:mutate`, { mutateOperations: operations, partialFailure: false, validateOnly });
}

/** 접근 가능한 고객 ID 목록 (로그인한 구글 계정 기준). 고객 ID를 모를 때. */
export async function listAccessibleCustomers() {
  const r = await api("GET", "customers:listAccessibleCustomers");
  return (r.resourceNames || []).map((n) => n.replace("customers/", ""));
}

// ── 돈: 마이크로(1/1,000,000) ↔ 통화 단위. KRW 계정이면 1,000,000 micros = 1원 ──
export const fromMicros = (m) => (m === undefined || m === null ? undefined : Number(m) / 1_000_000);
export const toMicros = (n) => (n === undefined || n === null ? undefined : String(Math.round(Number(n) * 1_000_000)));
export const money = (micros, cur = "") => (micros === undefined || micros === null ? "-" : `${Number(fromMicros(micros)).toLocaleString("ko-KR", { maximumFractionDigits: cur === "KRW" || !cur ? 0 : 2 })}${cur ? ` ${cur}` : ""}`);

/** 결과 객체에서 "campaign.primaryStatus" 식 경로로 꺼내기 */
export const pick = (o, path) => path.split(".").reduce((x, k) => (x === undefined || x === null ? undefined : x[k]), o);

// ── 장부 (생성된 개체 리소스명 기록. 토큰·시크릿은 절대 안 들어간다) ──
export async function readLedger() {
  if (!existsSync(LEDGER)) return [];
  try { return JSON.parse(await readFile(LEDGER, "utf8")); } catch { return []; }
}
export async function writeLedger(entries) {
  await writeFile(LEDGER, JSON.stringify(entries, null, 2) + "\n");
}

// ── 상수: 위치·언어 (스펙에 코드로 적으면 리소스명으로 바꿔 준다) ──
// geoTargetConstants 는 https://developers.google.com/google-ads/api/data/geotargets 에서 더 찾을 수 있다.
export const GEO = { KR: 2410, JP: 2392, US: 2840, TW: 2158, VN: 2704 };
// languageConstants: https://developers.google.com/google-ads/api/data/codes-formats#languages
export const LANG = { ko: 1012, en: 1000, ja: 1005, zh_TW: 1018, vi: 1040 };

/** primary_status_reasons 를 한국어 한 줄로. 모르는 값은 그대로. */
export const STATUS_REASON_KO = {
  CAMPAIGN_REMOVED: "캠페인 삭제됨", CAMPAIGN_PAUSED: "캠페인 일시중지", CAMPAIGN_PENDING: "시작일 전", CAMPAIGN_ENDED: "종료일 지남",
  CAMPAIGN_DRAFT: "초안", BIDDING_STRATEGY_MISCONFIGURED: "입찰 전략 설정 오류", BIDDING_STRATEGY_LIMITED: "입찰 전략 제한(타깃 CPA가 낮거나 예산 부족)",
  BIDDING_STRATEGY_LEARNING: "입찰 전략 학습 중", BIDDING_STRATEGY_CONSTRAINED: "입찰 전략 제약(입찰가 한도)", BUDGET_CONSTRAINED: "예산 제약",
  BUDGET_MISCONFIGURED: "예산 설정 오류", SEARCH_VOLUME_LIMITED: "검색량 부족", AD_GROUPS_PAUSED: "광고그룹 전부 일시중지", NO_AD_GROUPS: "광고그룹 없음",
  KEYWORDS_PAUSED: "키워드 일시중지", NO_KEYWORDS: "키워드 없음", AD_GROUP_ADS_PAUSED: "광고 전부 일시중지", NO_AD_GROUP_ADS: "광고 없음",
  HAS_ADS_LIMITED_BY_POLICY: "일부 광고 정책 제한", HAS_ADS_DISAPPROVED: "일부 광고 비승인", MOST_ADS_UNDER_REVIEW: "광고 대부분 검토 중",
  MISSING_LEAD_FORM_EXTENSION: "리드 양식 없음", MISSING_CALL_EXTENSION: "전화 확장 없음", LEAD_FORM_EXTENSION_UNDER_REVIEW: "리드 양식 검토 중",
  LEAD_FORM_EXTENSION_DISAPPROVED: "리드 양식 비승인", CALL_EXTENSION_UNDER_REVIEW: "전화 확장 검토 중", CALL_EXTENSION_DISAPPROVED: "전화 확장 비승인",
  NO_MOBILE_APPLICATION_AD_GROUP_CRITERIA: "앱 타깃 없음", CAMPAIGN_GROUP_PAUSED: "캠페인 그룹 일시중지", CAMPAIGN_GROUP_ALL_GROUP_BUDGETS_ENDED: "그룹 예산 종료",
  APP_NOT_RELEASED: "앱이 스토어에 공개 안 됨", APP_PARTIALLY_RELEASED: "앱이 일부 지역에만 공개", HAS_ASSET_GROUPS_DISAPPROVED: "자산 그룹 비승인",
  HAS_ASSET_GROUPS_LIMITED_BY_POLICY: "자산 그룹 정책 제한", MOST_ASSET_GROUPS_UNDER_REVIEW: "자산 그룹 검토 중", NO_ASSET_GROUPS: "자산 그룹 없음",
  ASSET_GROUPS_PAUSED: "자산 그룹 일시중지", CUSTOMER_SUSPENDED: "계정 정지됨(결제·정책·인증 문제. 구글 애즈 화면 상단 알림 확인)",
  ACCOUNT_SUSPENDED: "계정 정지됨", ACCOUNT_CANCELED: "계정 해지됨", BILLING_PENDING: "결제 설정 안 됨/검토 중",
  AD_GROUP_AD_DISAPPROVED: "광고 비승인", AD_GROUP_AD_UNDER_REVIEW: "광고 검토 중", AD_GROUP_AD_POLICY_LIMITED: "광고 정책 제한",
  UNKNOWN: "알 수 없음", UNSPECIFIED: "미지정",
};
export const reasonKo = (r) => STATUS_REASON_KO[r] ? `${r}(${STATUS_REASON_KO[r]})` : r;
