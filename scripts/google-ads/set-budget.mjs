#!/usr/bin/env node
// 캠페인의 일 예산을 바꾼다. 소재·입찰·상태는 건드리지 않는다.
// 구글은 하루에 일 예산의 2배까지 쓸 수 있고, 한 달 합계는 일 예산 × 30.4 를 넘기지 않는다.
//
//   node scripts/google-ads/set-budget.mjs --dry-run  <캠페인ID> <원/일>   # 보낼 요청만 (토큰 불필요)
//   node scripts/google-ads/set-budget.mjs --validate <캠페인ID> <원/일>   # 지금 예산과 비교해 보여 주고, 구글에 검증만
//   node scripts/google-ads/set-budget.mjs --apply    <캠페인ID> <원/일>   # 실제 반영. 켜져 있는 캠페인이면 바로 적용
import { CUSTOMER_ID, flag, fmtCustomerId, gaql, money, mutateAll, needAuth, positional, readLedger, toMicros, writeLedger } from "./lib.mjs";

const DRY = flag("dry-run"), VALIDATE = flag("validate"), APPLY = flag("apply");
if ([DRY, VALIDATE, APPLY].filter(Boolean).length !== 1) { console.error("--dry-run | --validate | --apply 중 하나를 고를 것"); process.exit(1); }
const [campaignId, krw] = positional();
if (!/^\d+$/.test(String(campaignId || "")) || !(Number(krw) > 0)) {
  console.error("사용법: node scripts/google-ads/set-budget.mjs --dry-run|--validate|--apply <캠페인ID> <원/일>"); process.exit(1);
}
const daily = Number(krw);
if (daily !== Math.round(daily)) { console.error("원 단위 정수로"); process.exit(1); }

const cid = CUSTOMER_ID || "<GOOGLE_ADS_CUSTOMER_ID>";
let before, budgetRN = `customers/${cid}/campaignBudgets/<예산ID>`;
if (!DRY) {
  needAuth();
  const [row] = await gaql(`SELECT campaign.name, campaign.status, campaign.target_cpa.target_cpa_micros, campaign_budget.resource_name,
    campaign_budget.amount_micros, campaign_budget.explicitly_shared FROM campaign WHERE campaign.id = ${campaignId}`);
  if (!row) { console.error(`캠페인 ${campaignId} 를 못 찾았다 (계정 ${fmtCustomerId(CUSTOMER_ID)}).`); process.exit(1); }
  before = row; budgetRN = row.campaignBudget.resourceName;
  if (row.campaignBudget.explicitlyShared) { console.error("공유 예산이다. 다른 캠페인도 같이 바뀌니 여기서는 안 바꾼다."); process.exit(1); }
  const tcpa = Number(row.campaign.targetCpa?.targetCpaMicros || 0) / 1e6;
  console.log(`캠페인 ${campaignId} · ${row.campaign.name} · ${row.campaign.status}`);
  console.log(`  일 예산: ${money(row.campaignBudget.amountMicros, "KRW")} → ${daily.toLocaleString("ko-KR")} KRW`);
  console.log(`  하루 최대 ${(daily * 2).toLocaleString("ko-KR")}원, 한 달 최대 약 ${Math.round(daily * 30.4).toLocaleString("ko-KR")}원`);
  if (tcpa && daily < tcpa * 10) console.log(`  참고: 목표 단가 ${tcpa.toLocaleString("ko-KR")}원의 10배(${(tcpa * 10).toLocaleString("ko-KR")}원) 미만이다. 구글은 앱 캠페인에 그 이상을 권한다.`);
  console.log();
}

const ops = [{ campaignBudgetOperation: { updateMask: "amount_micros", update: { resourceName: budgetRN, amountMicros: toMicros(daily) } } }];
console.log(`── POST customers/${cid}/googleAds:mutate  (1개 작업${VALIDATE ? ", validateOnly" : ""})`);
console.log(JSON.stringify({ mutateOperations: ops, partialFailure: false, validateOnly: VALIDATE }, null, 2));
if (DRY) { console.log("\n--dry-run: API 를 부르지 않았다."); process.exit(0); }

try {
  await mutateAll(ops, { validateOnly: VALIDATE });
  if (VALIDATE) { console.log("\n--validate: 구글이 요청을 통과시켰다. 바꾸지는 않았다. 반영하려면 --apply."); process.exit(0); }
  const entry = {
    created_at: new Date().toISOString(), type: "set_budget", customer_id: fmtCustomerId(CUSTOMER_ID), campaign_id: String(campaignId),
    campaign: before.campaign.name, campaign_budget: budgetRN,
    daily_budget_krw: { from: Number(before.campaignBudget.amountMicros || 0) / 1e6, to: daily },
  };
  const ledger = await readLedger(); ledger.push(entry); await writeLedger(ledger);
  console.log(`\n반영됐다. 캠페인 ${campaignId} 일 예산 ${daily.toLocaleString("ko-KR")}원. scripts/google-ads/ledger.json 에 적어 뒀다.`);
  console.log("확인: node scripts/google-ads/status.mjs");
} catch (err) {
  console.error(`\n실패: ${err.message}`);
  process.exit(1);
}
