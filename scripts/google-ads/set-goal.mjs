#!/usr/bin/env node
// 앱 캠페인의 입찰 목표(설치 ↔ 앱 안 행동)와 최적화할 전환 액션, 목표 전환 단가를 스펙대로 바꾼다.
// 소재·예산·상태는 건드리지 않는다. 전환 액션은 켜고 분류만 바꿀 수 있다(파이어베이스에서 들어온 전환은 API로 새로 못 만든다 —
// GA4에서 주요 이벤트로 켜면 애즈에 HIDDEN으로 들어오고, 그걸 여기서 ENABLED로 올린다).
//
//   node scripts/google-ads/set-goal.mjs --dry-run  scripts/google-ads/specs/goal-2026-12.json   # 보낼 요청만 (토큰 불필요)
//   node scripts/google-ads/set-goal.mjs --validate scripts/google-ads/specs/goal-2026-12.json   # 지금 설정과 비교해 보여 주고, 구글에 검증만
//   node scripts/google-ads/set-goal.mjs --apply    scripts/google-ads/specs/goal-2026-12.json   # 실제 반영. 켜져 있는 캠페인이면 바로 바뀌고 학습이 다시 시작된다
//
// 스펙: { campaign_id, goal_type, target_cpa_krw, conversion_actions: [{ id, status?, category? }] }
//   goal_type: OPTIMIZE_INSTALLS_TARGET_INSTALL_COST | OPTIMIZE_IN_APP_CONVERSIONS_TARGET_CONVERSION_COST | OPTIMIZE_IN_APP_CONVERSIONS_TARGET_INSTALL_COST …
//   conversion_actions 에 적은 액션이 캠페인이 최적화할 전환(selective_optimization)의 최종 목록이 된다.
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { CUSTOMER_ID, flag, fmtCustomerId, gaql, money, mutateAll, needAuth, positional, readLedger, toMicros, writeLedger } from "./lib.mjs";

const DRY = flag("dry-run"), VALIDATE = flag("validate"), APPLY = flag("apply");
if ([DRY, VALIDATE, APPLY].filter(Boolean).length !== 1) { console.error("--dry-run | --validate | --apply 중 하나를 고를 것"); process.exit(1); }
const specPath = positional()[0];
if (!specPath) { console.error("사용법: node scripts/google-ads/set-goal.mjs --dry-run|--validate|--apply <스펙.json>"); process.exit(1); }
const S = JSON.parse(await readFile(resolve(specPath), "utf8"));

const GOALS = ["OPTIMIZE_INSTALLS_TARGET_INSTALL_COST", "OPTIMIZE_INSTALLS_WITHOUT_TARGET_INSTALL_COST", "OPTIMIZE_IN_APP_CONVERSIONS_TARGET_INSTALL_COST",
  "OPTIMIZE_IN_APP_CONVERSIONS_TARGET_CONVERSION_COST", "OPTIMIZE_RETURN_ON_ADVERTISING_SPEND", "OPTIMIZE_PRE_REGISTRATION_CONVERSION_VOLUME"];
const errors = [];
if (!/^\d+$/.test(String(S.campaign_id || ""))) errors.push("campaign_id 는 숫자 캠페인 ID");
if (!GOALS.includes(S.goal_type)) errors.push(`goal_type 은 ${GOALS.join(" | ")} 중 하나`);
if (!(Number(S.target_cpa_krw) > 0)) errors.push("target_cpa_krw 는 0보다 큰 원 단위 숫자");
const acts = S.conversion_actions || [];
if (!acts.length) errors.push("conversion_actions 를 하나 이상");
acts.forEach((a, i) => { if (!/^\d+$/.test(String(a.id || ""))) errors.push(`conversion_actions[${i}].id 는 숫자`); });
if (errors.length) { console.error("스펙 오류:\n" + errors.map((e) => `  - ${e}`).join("\n")); process.exit(1); }

const cid = CUSTOMER_ID || "<GOOGLE_ADS_CUSTOMER_ID>";
const caRN = (id) => `customers/${cid}/conversionActions/${id}`;
let before;
if (!DRY) {
  needAuth();
  const [row] = await gaql(`SELECT campaign.name, campaign.status, campaign.bidding_strategy_type, campaign.target_cpa.target_cpa_micros,
    campaign.app_campaign_setting.bidding_strategy_goal_type, campaign.selective_optimization.conversion_actions, campaign_budget.amount_micros
    FROM campaign WHERE campaign.id = ${S.campaign_id}`);
  if (!row) { console.error(`캠페인 ${S.campaign_id} 를 못 찾았다 (계정 ${fmtCustomerId(CUSTOMER_ID)}).`); process.exit(1); }
  before = row;
  const c = row.campaign;
  console.log(`캠페인 ${S.campaign_id} · ${c.name} · ${c.status} · 일 예산 ${money(row.campaignBudget?.amountMicros, "KRW")}`);
  console.log(`  입찰 목표: ${c.appCampaignSetting?.biddingStrategyGoalType} → ${S.goal_type}`);
  console.log(`  목표 단가: ${money(c.targetCpa?.targetCpaMicros, "KRW")} → ${Number(S.target_cpa_krw).toLocaleString("ko-KR")} KRW`);
  const cur = c.selectiveOptimization?.conversionActions || [], next = acts.map((a) => caRN(a.id));
  console.log(`  최적화 전환: ${cur.length} → ${next.length}`);
  for (const x of cur.filter((x) => !next.includes(x))) console.log(`    - ${x}`);
  for (const x of next.filter((x) => !cur.includes(x))) console.log(`    + ${x}`);
  const ids = acts.map((a) => a.id).join(",");
  const rows = await gaql(`SELECT conversion_action.id, conversion_action.name, conversion_action.status, conversion_action.category,
    conversion_action.primary_for_goal, conversion_action.firebase_settings.event_name FROM conversion_action WHERE conversion_action.id IN (${ids})`);
  for (const a of acts) {
    const r = rows.find((x) => String(x.conversionAction.id) === String(a.id))?.conversionAction;
    if (!r) { console.error(`전환 액션 ${a.id} 가 계정에 없다.`); process.exit(1); }
    console.log(`  전환 액션 ${a.id} · ${r.name} · ${r.status}${a.status && a.status !== r.status ? ` → ${a.status}` : ""} · ${r.category}${a.category && a.category !== r.category ? ` → ${a.category}` : ""}${r.primaryForGoal ? "" : " · (보조 액션: 입찰에 안 쓰인다)"}`);
  }
  const budget = Number(row.campaignBudget?.amountMicros || 0) / 1e6;
  if (budget && budget < Number(S.target_cpa_krw) * 10) console.log(`\n  참고: 일 예산 ${budget.toLocaleString("ko-KR")}원이 목표 단가의 10배(${(S.target_cpa_krw * 10).toLocaleString("ko-KR")}원) 미만이다. 구글은 앱 캠페인에 그 이상을 권하고, 모자라면 노출을 아낀다.`);
  console.log();
}

const ops = [];
for (const a of acts) {
  const update = { resourceName: caRN(a.id) }; const mask = [];
  if (a.status) { update.status = a.status; mask.push("status"); }
  if (a.category) { update.category = a.category; mask.push("category"); }
  if (mask.length) ops.push({ conversionActionOperation: { updateMask: mask.join(","), update } });
}
ops.push({ campaignOperation: {
  updateMask: "app_campaign_setting.bidding_strategy_goal_type,selective_optimization.conversion_actions,target_cpa.target_cpa_micros",
  update: { resourceName: `customers/${cid}/campaigns/${S.campaign_id}`,
    appCampaignSetting: { biddingStrategyGoalType: S.goal_type },
    selectiveOptimization: { conversionActions: acts.map((a) => caRN(a.id)) },
    targetCpa: { targetCpaMicros: toMicros(S.target_cpa_krw) } },
} });

console.log(`── POST customers/${cid}/googleAds:mutate  (${ops.length}개 작업, 한 요청${VALIDATE ? ", validateOnly" : ""})`);
console.log(JSON.stringify({ mutateOperations: ops, partialFailure: false, validateOnly: VALIDATE }, null, 2));
if (DRY) { console.log("\n--dry-run: API 를 부르지 않았다."); process.exit(0); }

try {
  await mutateAll(ops, { validateOnly: VALIDATE });
  if (VALIDATE) { console.log("\n--validate: 구글이 요청을 통과시켰다. 바꾸지는 않았다. 반영하려면 --apply."); process.exit(0); }
  const entry = {
    created_at: new Date().toISOString(), type: "set_goal", spec: basename(specPath), customer_id: fmtCustomerId(CUSTOMER_ID), campaign_id: String(S.campaign_id),
    campaign: before.campaign.name, goal_type: { from: before.campaign.appCampaignSetting?.biddingStrategyGoalType, to: S.goal_type },
    target_cpa_krw: { from: Number(before.campaign.targetCpa?.targetCpaMicros || 0) / 1e6, to: Number(S.target_cpa_krw) },
    conversion_actions: { from: before.campaign.selectiveOptimization?.conversionActions || [], to: acts },
  };
  const ledger = await readLedger(); ledger.push(entry); await writeLedger(ledger);
  console.log(`\n반영됐다. 캠페인 ${S.campaign_id} 의 입찰 목표를 바꿨다. scripts/google-ads/ledger.json 에 적어 뒀다.`);
  console.log("학습이 다시 시작된다(보통 1~2주). 확인: node scripts/google-ads/status.mjs");
} catch (err) {
  console.error(`\n실패: ${err.message}`);
  console.error("한 요청이라 아무것도 바뀌지 않았다. 위 오류를 고친 뒤 다시.");
  process.exit(1);
}
