#!/usr/bin/env node
// 구글 애즈 앱 캠페인 생성 — 스펙 JSON 하나로 예산 → 캠페인 → 위치·언어 → 광고그룹 → (이미지 자산) → 앱 광고를 한 요청에 만든다.
// 한 요청(googleAds:mutate)이라 중간 실패가 없다: 하나라도 틀리면 아무것도 안 만들어진다.
// 만드는 것 전부 PAUSED. 켜는 건 대표가 구글 애즈 화면에서 눈으로 확인한 뒤 직접.
//
//   node scripts/google-ads/create.mjs --dry-run scripts/google-ads/specs/example.json   # 보낼 mutate 요청만 출력 (토큰 불필요)
//   node scripts/google-ads/create.mjs --validate scripts/google-ads/specs/example.json  # 구글에 검증만 시킨다 (validateOnly, 만들지 않음)
//   node scripts/google-ads/create.mjs scripts/google-ads/specs/example.json             # 실제 생성 → ledger.json 기록
//
// 스펙 파일 모양 (specs/example.json 참고):
//   currency   계정 통화. 다르면 중단 (예산이 통째로 틀어지는 걸 막는다)
//   campaign   { name, daily_budget(통화 단위), target_cpa(설치당 목표, 통화 단위), app_id, app_store, goal, locations[], languages[], start_date?, end_date? }
//   ad_group   { name }
//   ad         { headlines[2..5, 각 30자], descriptions[1..5, 각 90자], images[](레포 안 파일 또는 https URL), youtube_videos[](영상 ID) }
// 앱 캠페인은 연령·성별·관심사 타깃을 받지 않는다. 위치·언어만. 나이는 문구로 거른다.
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import { CUSTOMER_ID, GEO, LANG, fmtCustomerId, flag, gaql, mutateAll, needAuth, positional, readLedger, toMicros, writeLedger } from "./lib.mjs";

const DRY = flag("dry-run");
const VALIDATE = flag("validate");
const specPath = positional()[0];
if (!specPath) { console.error("사용법: node scripts/google-ads/create.mjs [--dry-run|--validate] <스펙.json>"); process.exit(1); }
const S = JSON.parse(await readFile(resolve(specPath), "utf8"));
for (const k of ["campaign", "ad_group", "ad"]) if (!S[k] || typeof S[k] !== "object") { console.error(`스펙에 "${k}" 가 없다.`); process.exit(1); }

// ── 스펙 검증 (구글이 거절할 걸 미리 잡는다) ──────────────────────────────
const errors = [];
const C = S.campaign, G = S.ad_group, A = S.ad;
if (!C.name) errors.push("campaign.name 없음");
if (!(Number(C.daily_budget) > 0)) errors.push("campaign.daily_budget 은 양수 (통화 단위)");
if (!C.app_id) errors.push("campaign.app_id 없음 (예: com.bloomagain.bloomagain)");
const appStore = C.app_store || "GOOGLE_APP_STORE";
if (!["GOOGLE_APP_STORE", "APPLE_APP_STORE"].includes(appStore)) errors.push("campaign.app_store 는 GOOGLE_APP_STORE | APPLE_APP_STORE");
const goal = C.goal || "OPTIMIZE_INSTALLS_TARGET_INSTALL_COST";
const GOALS = ["OPTIMIZE_INSTALLS_TARGET_INSTALL_COST", "OPTIMIZE_INSTALLS_WITHOUT_TARGET_INSTALL_COST", "OPTIMIZE_IN_APP_CONVERSIONS_TARGET_INSTALL_COST", "OPTIMIZE_IN_APP_CONVERSIONS_TARGET_CONVERSION_COST"];
if (!GOALS.includes(goal)) errors.push(`campaign.goal 은 ${GOALS.join(" | ")}`);
const needsTcpa = goal.endsWith("_COST");
if (needsTcpa && !(Number(C.target_cpa) > 0)) errors.push(`goal ${goal} 에는 campaign.target_cpa(설치당 목표 비용, 통화 단위)가 필요하다`);
if (Number(C.daily_budget) > 0 && Number(C.target_cpa) > 0 && Number(C.daily_budget) < 10 * Number(C.target_cpa))
  console.error(`주의: 일 예산(${C.daily_budget})이 target_cpa(${C.target_cpa})의 10배 미만이다. 구글은 앱 캠페인에 tCPA 10배 이상을 권한다. 모자라면 노출이 거의 안 난다.\n`);
const locs = C.locations ?? ["KR"], langs = C.languages ?? ["ko"];
const geoOf = (x) => (/^\d+$/.test(String(x)) ? String(x) : GEO[String(x).toUpperCase()]);
const langOf = (x) => (/^\d+$/.test(String(x)) ? String(x) : LANG[String(x)]);
for (const l of locs) if (!geoOf(l)) errors.push(`locations "${l}" 모름 — 국가 코드(${Object.keys(GEO).join(",")}) 또는 geoTargetConstant 숫자`);
for (const l of langs) if (!langOf(l)) errors.push(`languages "${l}" 모름 — ${Object.keys(LANG).join(",")} 또는 languageConstant 숫자`);
for (const k of ["age_min", "age_max", "genders", "gender", "interests", "audiences"]) if (C[k] !== undefined || G[k] !== undefined) errors.push(`"${k}": 앱 캠페인은 연령·성별·관심사 타깃을 받지 않는다. 지울 것`);
if (!G.name) errors.push("ad_group.name 없음");
const heads = A.headlines || [], descs = A.descriptions || [], imgs = A.images || [], vids = A.youtube_videos || [];
if (heads.length < 2 || heads.length > 5) errors.push(`ad.headlines 는 2~5개 (지금 ${heads.length})`);
if (descs.length < 1 || descs.length > 5) errors.push(`ad.descriptions 는 1~5개 (지금 ${descs.length})`);
heads.forEach((h, i) => { if ([...h].length > 30) errors.push(`headlines[${i}] 30자 초과 (${[...h].length}자): ${h}`); });
descs.forEach((d, i) => { if ([...d].length > 90) errors.push(`descriptions[${i}] 90자 초과 (${[...d].length}자)`); });
const EMOJI = /\p{Extended_Pictographic}/u;
[...heads, ...descs].forEach((t) => { if (EMOJI.test(t)) errors.push(`이모지 금지: ${t}`); });
if (imgs.length > 20) errors.push("ad.images 는 20개까지");
imgs.forEach((p) => { if (!/^https?:\/\//.test(p) && !existsSync(resolve(p))) errors.push(`이미지 파일이 없다: ${p}`); });
if (errors.length) { console.error("스펙 오류:\n" + errors.map((e) => `  - ${e}`).join("\n")); process.exit(1); }

// ── 통화 확인. 드라이런은 스펙 값으로, 실제는 계정에서 읽어 비교 ────────────
if (!S.currency) {
  const msg = "스펙에 currency 가 없다. 계정 통화(KRW 예상)를 적을 것 — micros 환산은 통화와 무관하지만 '8000'이 원인지 달러인지 사람이 헷갈리는 걸 막는다.";
  if (DRY) console.error(`주의: ${msg}\n`); else { console.error(msg); process.exit(1); }
}
let currency = S.currency || "KRW";
if (!DRY) {
  needAuth();
  const [row] = await gaql("SELECT customer.descriptive_name, customer.currency_code, customer.status FROM customer");
  currency = row?.customer?.currencyCode;
  if (S.currency !== currency) { console.error(`스펙의 currency(${S.currency})와 계정 통화(${currency})가 다르다. 스펙을 고칠 것.`); process.exit(1); }
  console.log(`광고 계정  ${row.customer.descriptiveName} (${fmtCustomerId(CUSTOMER_ID)}) · ${currency} · ${row.customer.status}\n`);
}

// ── mutate 요청 조립. 임시 리소스명(-1, -2, ...)으로 한 요청 안에서 서로 참조 ──
const cid = CUSTOMER_ID || "<GOOGLE_ADS_CUSTOMER_ID>";
let tmp = 0;
const rn = (kind) => `customers/${cid}/${kind}/${--tmp}`;
const ops = [];
const budgetRN = rn("campaignBudgets");
ops.push({ campaignBudgetOperation: { create: {
  resourceName: budgetRN, name: `${C.name} 예산`, amountMicros: toMicros(C.daily_budget), deliveryMethod: "STANDARD",
  explicitlyShared: false, // 앱 캠페인은 공유 예산 불가
} } });
const campaignRN = rn("campaigns");
ops.push({ campaignOperation: { create: {
  resourceName: campaignRN, name: C.name, status: "PAUSED",
  advertisingChannelType: "MULTI_CHANNEL", advertisingChannelSubType: "APP_CAMPAIGN",
  campaignBudget: budgetRN,
  appCampaignSetting: { appId: C.app_id, appStore: appStore, biddingStrategyGoalType: goal },
  ...(needsTcpa ? { targetCpa: { targetCpaMicros: toMicros(C.target_cpa) } } : { maximizeConversions: {} }),
  // v26 부터 start_date/end_date 가 start_date_time/end_date_time 으로 바뀌었다 (계정 시간대 기준). 쓸 일 있으면 --validate 로 먼저 확인.
  ...(C.start_date ? { startDateTime: C.start_date } : {}),
  ...(C.end_date ? { endDateTime: C.end_date } : {}),
} } });
for (const l of locs) ops.push({ campaignCriterionOperation: { create: { campaign: campaignRN, location: { geoTargetConstant: `geoTargetConstants/${geoOf(l)}` } } } });
for (const l of langs) ops.push({ campaignCriterionOperation: { create: { campaign: campaignRN, language: { languageConstant: `languageConstants/${langOf(l)}` } } } });
const adGroupRN = rn("adGroups");
ops.push({ adGroupOperation: { create: { resourceName: adGroupRN, name: G.name, campaign: campaignRN, status: "PAUSED" } } });

// 이미지는 자산으로 먼저 올린다 (base64). URL 이면 받아서 올린다 — 구글은 URL 을 직접 안 받는다.
const imageAssets = [];
for (const p of imgs) {
  const assetRN = rn("assets");
  let data;
  if (DRY) data = `<base64: ${p}>`;
  else {
    const bytes = /^https?:\/\//.test(p) ? Buffer.from(await (await fetch(p)).arrayBuffer()) : await readFile(resolve(p));
    data = bytes.toString("base64");
  }
  ops.push({ assetOperation: { create: { resourceName: assetRN, name: `${C.name} · ${basename(p)}`, type: "IMAGE", imageAsset: { data } } } });
  imageAssets.push({ asset: assetRN });
}
const videoAssets = [];
for (const v of vids) {
  const assetRN = rn("assets");
  ops.push({ assetOperation: { create: { resourceName: assetRN, name: `${C.name} · youtube ${v}`, type: "YOUTUBE_VIDEO", youtubeVideoAsset: { youtubeVideoId: v } } } });
  videoAssets.push({ asset: assetRN });
}
ops.push({ adGroupAdOperation: { create: {
  adGroup: adGroupRN, status: "PAUSED",
  ad: { appAd: {
    headlines: heads.map((text) => ({ text })), descriptions: descs.map((text) => ({ text })),
    ...(imageAssets.length ? { images: imageAssets } : {}), ...(videoAssets.length ? { youtubeVideos: videoAssets } : {}),
  } },
} } });

const body = { mutateOperations: ops, partialFailure: false, validateOnly: VALIDATE };
console.log(`── POST customers/${cid}/googleAds:mutate  (${ops.length}개 작업, 한 요청)`);
console.log(JSON.stringify(body, (k, v) => (k === "data" && !DRY ? `<base64 ${v.length}자>` : v), 2));
console.log(`\n예산: ${C.daily_budget} ${currency}/일 → ${toMicros(C.daily_budget)} micros${needsTcpa ? ` · 타깃 CPA ${C.target_cpa} ${currency} → ${toMicros(C.target_cpa)} micros` : ""}`);
console.log(`타깃: 위치 ${locs.join(",")} · 언어 ${langs.join(",")} · 연령·성별 없음(앱 캠페인은 못 건다)`);

if (DRY) { console.log("\n--dry-run: API 를 부르지 않았다. 위 요청이 그대로 나간다 (status 전부 PAUSED)."); process.exit(0); }

// ── 실제 호출. 한 요청이라 성공이면 전부, 실패면 아무것도. ─────────────────
try {
  const res = await mutateAll(ops, { validateOnly: VALIDATE });
  if (VALIDATE) { console.log("\n--validate: 구글이 요청을 통과시켰다. 만들지는 않았다. 같은 명령에서 --validate 를 빼면 실제로 만든다."); process.exit(0); }
  const names = (res.mutateOperationResponses || []).map((r) => Object.values(r)[0]?.resourceName).filter(Boolean);
  const find = (kind) => names.filter((n) => n.includes(`/${kind}/`));
  const idOf = (n) => (n || "").split("/").pop().split("~").pop();
  const entry = {
    created_at: new Date().toISOString(), spec: basename(specPath), customer_id: fmtCustomerId(CUSTOMER_ID), currency, name: C.name, status: "PAUSED",
    daily_budget: C.daily_budget, target_cpa: C.target_cpa,
    campaign_budget: find("campaignBudgets")[0], campaign: find("campaigns")[0], campaign_id: idOf(find("campaigns")[0]),
    campaign_criteria: find("campaignCriteria"), ad_group: find("adGroups")[0], assets: find("assets"), ad_group_ad: find("adGroupAds")[0],
  };
  const ledger = await readLedger(); ledger.push(entry); await writeLedger(ledger);
  console.log(`\n캠페인     ${entry.campaign} (ID ${entry.campaign_id})`);
  console.log(`예산       ${entry.campaign_budget}`);
  console.log(`광고그룹   ${entry.ad_group}`);
  for (const a of entry.assets) console.log(`자산       ${a}`);
  console.log(`광고       ${entry.ad_group_ad}`);
  console.log(`\n전부 PAUSED 로 만들었다. scripts/google-ads/ledger.json 에 적어 뒀다.
구글 애즈 화면에서 예산·타깃 CPA·소재 미리보기·정책 검토 상태 확인 뒤 직접 켤 것: https://ads.google.com/aw/campaigns  (계정 ${fmtCustomerId(CUSTOMER_ID)})
켜도 처음 며칠은 학습 기간이라 노출이 들쑥날쑥하다.`);
} catch (err) {
  console.error(`\n실패: ${err.message}`);
  console.error("한 요청이라 아무것도 만들어지지 않았다. 위 오류를 고친 뒤 다시 돌리면 된다 (--validate 로 먼저 확인해도 된다).");
  process.exit(1);
}
