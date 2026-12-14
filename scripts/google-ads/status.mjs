#!/usr/bin/env node
// 구글 애즈 현황 — 읽기 전용. 아무것도 바꾸지 않는다.
// 1차 목적: 캠페인이 ENABLED 인데 지출·노출이 0인 이유를 찾는 것. campaign.primary_status 와 primary_status_reasons,
// 계정 상태, 결제 설정, 광고·자산의 승인 상태를 한 화면에 모은다.
//
//   node scripts/google-ads/status.mjs                     # 계정 · 결제 · 캠페인(서빙 상태·사유) · 광고그룹 · 앱 광고 자산 · 최근 30일 성과
//   node scripts/google-ads/status.mjs --days 7            # 최근 7일
//   node scripts/google-ads/status.mjs --level ad_group    # 성과를 광고그룹 단위로 (campaign | ad_group | asset)
//   node scripts/google-ads/status.mjs --level asset       # 자산(제목·설명·이미지)별 노출·클릭·설치
//   node scripts/google-ads/status.mjs --all               # 삭제(REMOVED)된 것까지
//   node scripts/google-ads/status.mjs --accounts          # 로그인한 구글 계정이 접근 가능한 고객 ID 목록 (고객 ID 모를 때)
//   node scripts/google-ads/status.mjs --query "SELECT campaign.id FROM campaign"   # GAQL 직접
//
// 필요: 개발자 토큰 · OAuth 클라이언트 · 리프레시 토큰 · 고객 ID — scripts/google-ads/README.md
import {
  CUSTOMER_ID, GEO, LANG, fmtCustomerId, fmtInt, flag, fromMicros, gaql, listAccessibleCustomers, money, needAuth, opt, pick, printTable, reasonKo,
} from "./lib.mjs";

needAuth();

const DAYS = Math.max(1, parseInt(opt("days", "30"), 10) || 30);
const LEVEL = opt("level", "campaign");
if (!["campaign", "ad_group", "asset"].includes(LEVEL)) { console.error("--level 은 campaign | ad_group | asset"); process.exit(1); }
const INCLUDE_ALL = flag("all");
const RAW = opt("query", "");

try {
  if (flag("accounts")) {
    const ids = await listAccessibleCustomers();
    console.log("접근 가능한 고객 ID:");
    for (const id of ids) console.log(`  ${fmtCustomerId(id)}`);
    console.log("\n광고 계정이면 GOOGLE_ADS_CUSTOMER_ID 에, 관리자 계정(MCC)이면 GOOGLE_ADS_LOGIN_CUSTOMER_ID 에 넣는다.");
    process.exit(0);
  }
  if (RAW) {
    const rows = await gaql(RAW);
    console.log(JSON.stringify(rows, null, 2));
    console.log(`\n${rows.length}행`);
    process.exit(0);
  }

  const notRemoved = (field) => (INCLUDE_ALL ? "" : ` WHERE ${field}.status != 'REMOVED'`);
  const findings = []; // 지출 0 원인 후보. 마지막에 모아서 보여 준다.

  // ── 1. 계정 ──────────────────────────────────────────────────────────
  const [cust] = await gaql(`SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.status,
    customer.manager, customer.test_account, customer.auto_tagging_enabled FROM customer`);
  const c = cust?.customer || {};
  const CUR = c.currencyCode || "";
  const TZ = c.timeZone || "Asia/Seoul";
  console.log(`광고 계정  ${c.descriptiveName || "-"} (${fmtCustomerId(CUSTOMER_ID)})`);
  console.log(`상태       ${c.status || "-"}${c.manager ? " · 관리자 계정" : ""}${c.testAccount ? " · 테스트 계정" : ""}`);
  console.log(`통화       ${CUR} · 시간대 ${TZ}`);
  if (c.status && c.status !== "ENABLED") findings.push(`계정 상태가 ${c.status} 다. 정지(SUSPENDED)면 결제·정책·광고주 인증 문제. 구글 애즈 화면 상단 빨간 알림과 메일을 확인할 것.`);
  if (c.testAccount) findings.push("테스트 계정이라 광고가 실제로 나가지 않는다.");

  // ── 2. 결제 ──────────────────────────────────────────────────────────
  try {
    const bills = await gaql(`SELECT billing_setup.id, billing_setup.status, billing_setup.start_date_time, billing_setup.end_date_time,
      billing_setup.payments_account_info.payments_account_name, billing_setup.payments_account_info.payments_profile_name FROM billing_setup`);
    if (!bills.length) { console.log("결제       설정 없음"); findings.push("결제 설정(billing_setup)이 하나도 없다. 구글 애즈 → 결제 → 결제 수단 등록이 먼저다."); }
    else for (const b of bills.map((r) => r.billingSetup)) {
      console.log(`결제       ${b.status} · ${b.paymentsAccountInfo?.paymentsAccountName || "-"} / ${b.paymentsAccountInfo?.paymentsProfileName || "-"} · ${(b.startDateTime || "").slice(0, 10)}${b.endDateTime ? ` ~ ${b.endDateTime.slice(0, 10)}` : ""}`);
      if (b.status !== "APPROVED") findings.push(`결제 설정이 ${b.status} 상태다 (APPROVED 가 아니면 광고가 안 나간다).`);
    }
    if (bills.length) console.log("           (선결제 잔액은 API 에 없다. 결제가 APPROVED 여도 잔액 ₩0이면 광고가 안 나간다 → 화면 결제 → 요약)");
  } catch (err) { console.log(`결제       (조회 못 함: ${err.message.split("\n")[0]})`); }
  try {
    const ab = await gaql(`SELECT account_budget.status, account_budget.approved_spending_limit_type, account_budget.approved_spending_limit_micros,
      account_budget.amount_served_micros, account_budget.approved_start_date_time, account_budget.approved_end_date_time FROM account_budget`);
    for (const r of ab.map((x) => x.accountBudget)) {
      const lim = r.approvedSpendingLimitType === "INFINITE" ? "한도 없음" : money(r.approvedSpendingLimitMicros, CUR);
      console.log(`계정 예산  ${r.status} · ${lim} · 집행 ${money(r.amountServedMicros, CUR)}`);
      if (r.approvedSpendingLimitType !== "INFINITE" && Number(r.amountServedMicros || 0) >= Number(r.approvedSpendingLimitMicros || 0)) findings.push("계정 예산 한도를 다 썼다.");
    }
  } catch { /* 계정 예산은 월별 인보이스 계정에만 있다. 없으면 그냥 넘어간다. */ }
  console.log();

  // ── 3. 캠페인 ────────────────────────────────────────────────────────
  const camps = (await gaql(`SELECT campaign.id, campaign.name, campaign.status, campaign.serving_status, campaign.primary_status, campaign.primary_status_reasons,
    campaign.advertising_channel_type, campaign.advertising_channel_sub_type, campaign.bidding_strategy_type, campaign.target_cpa.target_cpa_micros,
    campaign.maximize_conversions.target_cpa_micros, campaign.app_campaign_setting.app_id, campaign.app_campaign_setting.app_store,
    campaign.app_campaign_setting.bidding_strategy_goal_type, campaign.start_date_time, campaign.end_date_time, campaign_budget.amount_micros, campaign_budget.delivery_method
    FROM campaign${notRemoved("campaign")} ORDER BY campaign.id`)).map((r) => ({ ...r.campaign, budget: r.campaignBudget || {} }));
  const kind = (k) => (k.advertisingChannelType === "MULTI_CHANNEL" && (k.advertisingChannelSubType || "").startsWith("APP_CAMPAIGN") ? `앱(${k.appCampaignSetting?.appStore === "GOOGLE_APP_STORE" ? "Android" : k.appCampaignSetting?.appStore || "?"})` : `${k.advertisingChannelType}${k.advertisingChannelSubType && k.advertisingChannelSubType !== "UNSPECIFIED" ? "/" + k.advertisingChannelSubType : ""}`);
  const bid = (k) => {
    const t = k.targetCpa?.targetCpaMicros || k.maximizeConversions?.targetCpaMicros;
    return `${k.biddingStrategyType || "-"}${t ? ` tCPA ${money(t, CUR)}` : ""}`;
  };
  console.log(`캠페인 ${camps.length}개`);
  printTable(
    camps.map((k) => ({
      id: k.id, name: k.name, status: k.status, primary: k.primaryStatus || "-", kind: kind(k),
      budget: k.budget.amountMicros ? `${money(k.budget.amountMicros, CUR)}/일` : "-", bid: bid(k), period: `${(k.startDateTime || "").slice(0, 10)}${k.endDateTime && !k.endDateTime.startsWith("2037-12-30") ? `~${k.endDateTime.slice(0, 10)}` : ""}`,
    })),
    [{ key: "id", label: "ID" }, { key: "name", label: "이름" }, { key: "status", label: "상태" }, { key: "primary", label: "서빙" }, { key: "kind", label: "종류" }, { key: "budget", label: "예산", right: true }, { key: "bid", label: "입찰" }, { key: "period", label: "기간" }],
  );
  // 서빙 상태 사유 — 이게 핵심. 캠페인마다 한 줄씩.
  for (const k of camps) {
    const reasons = k.primaryStatusReasons || [];
    const line = `  ${k.name}: primary_status ${k.primaryStatus || "-"} · serving_status ${k.servingStatus || "-"}${reasons.length ? ` · 사유 ${reasons.map(reasonKo).join(", ")}` : " · 사유 없음"}`;
    console.log(line);
    if (k.status === "ENABLED" && k.primaryStatus && !["ELIGIBLE", "LEARNING"].includes(k.primaryStatus)) findings.push(`캠페인 "${k.name}" 서빙 상태 ${k.primaryStatus}: ${reasons.map(reasonKo).join(", ") || "사유 미제공"}`);
    if (k.status === "ENABLED" && k.servingStatus === "SUSPENDED") findings.push(`캠페인 "${k.name}" serving_status SUSPENDED: 결제 잔액 소진(또는 계정 예산 종료)으로 서빙이 멈춘 상태. 충전되면 자동으로 풀린다.`);
    if (k.status === "ENABLED" && k.appCampaignSetting && k.budget.amountMicros && k.targetCpa?.targetCpaMicros && Number(k.budget.amountMicros) < 10 * Number(k.targetCpa.targetCpaMicros))
      findings.push(`캠페인 "${k.name}" 일 예산(${money(k.budget.amountMicros, CUR)})이 타깃 CPA(${money(k.targetCpa.targetCpaMicros, CUR)})의 10배 미만이다. 구글은 앱 캠페인에 tCPA의 10배 이상을 권하고 모자라면 노출을 거의 안 낸다.`);
  }
  console.log();

  // 위치·언어
  const crit = await gaql(`SELECT campaign.id, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.location.geo_target_constant,
    campaign_criterion.language.language_constant FROM campaign_criterion WHERE campaign_criterion.type IN ('LOCATION', 'LANGUAGE')${INCLUDE_ALL ? "" : " AND campaign.status != 'REMOVED'"}`);
  const geoName = Object.fromEntries(Object.entries(GEO).map(([k, v]) => [String(v), k]));
  const geoIds = [...new Set(crit.filter((r) => r.campaignCriterion.type === "LOCATION").map((r) => (r.campaignCriterion.location?.geoTargetConstant || "").split("/").pop()).filter(Boolean))];
  if (geoIds.length) try {
    for (const r of await gaql(`SELECT geo_target_constant.id, geo_target_constant.name, geo_target_constant.target_type FROM geo_target_constant WHERE geo_target_constant.id IN (${geoIds.join(",")})`))
      geoName[r.geoTargetConstant.id] = `${r.geoTargetConstant.name}(${r.geoTargetConstant.targetType})`;
  } catch { /* 이름 못 찾으면 ID 로 보여 준다 */ }
  const langName = Object.fromEntries(Object.entries(LANG).map(([k, v]) => [String(v), k]));
  const byCamp = {};
  for (const r of crit) {
    const cc = r.campaignCriterion; const id = r.campaign.id;
    byCamp[id] ||= { loc: [], lang: [] };
    if (cc.type === "LOCATION") { const g = (cc.location?.geoTargetConstant || "").split("/").pop(); byCamp[id].loc.push(`${cc.negative ? "-" : ""}${geoName[g] || g}`); }
    if (cc.type === "LANGUAGE") { const l = (cc.language?.languageConstant || "").split("/").pop(); byCamp[id].lang.push(langName[l] || l); }
  }
  for (const k of camps) {
    const t = byCamp[k.id] || { loc: [], lang: [] };
    console.log(`  ${k.name}: 위치 ${t.loc.join(",") || "전체"} · 언어 ${t.lang.join(",") || "전체"}`);
  }
  console.log();

  // ── 4. 광고그룹 ──────────────────────────────────────────────────────
  const groups = (await gaql(`SELECT ad_group.id, ad_group.name, ad_group.status, ad_group.type, ad_group.primary_status, ad_group.primary_status_reasons, campaign.id, campaign.name
    FROM ad_group${notRemoved("ad_group")} ORDER BY ad_group.id`)).map((r) => ({ ...r.adGroup, campaign: r.campaign.name }));
  console.log(`광고그룹 ${groups.length}개`);
  printTable(
    groups.map((g) => ({ id: g.id, name: g.name, status: g.status, primary: g.primaryStatus || "-", reasons: (g.primaryStatusReasons || []).map(reasonKo).join(", "), campaign: g.campaign })),
    [{ key: "id", label: "ID" }, { key: "name", label: "이름" }, { key: "status", label: "상태" }, { key: "primary", label: "서빙" }, { key: "reasons", label: "사유" }, { key: "campaign", label: "캠페인" }],
  );
  console.log();

  // ── 5. 광고 (앱 광고면 제목·설명·이미지·승인 상태) ──────────────────────
  const ads = await gaql(`SELECT ad_group_ad.ad.id, ad_group_ad.ad.name, ad_group_ad.ad.type, ad_group_ad.status, ad_group_ad.primary_status, ad_group_ad.primary_status_reasons,
    ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status, ad_group_ad.policy_summary.policy_topic_entries, ad_group_ad.ad_strength,
    ad_group_ad.ad.app_ad.headlines, ad_group_ad.ad.app_ad.descriptions, ad_group_ad.ad.app_ad.images, ad_group_ad.ad.app_ad.youtube_videos,
    ad_group.name, campaign.name FROM ad_group_ad${notRemoved("ad_group_ad")} ORDER BY ad_group_ad.ad.id`);
  console.log(`광고 ${ads.length}개`);
  printTable(
    ads.map((r) => {
      const a = r.adGroupAd;
      return { id: a.ad.id, type: a.ad.type, status: a.status, primary: a.primaryStatus || "-", approval: a.policySummary?.approvalStatus || "-", review: a.policySummary?.reviewStatus || "-", strength: a.adStrength || "-", group: r.adGroup.name };
    }),
    [{ key: "id", label: "ID" }, { key: "type", label: "종류" }, { key: "status", label: "상태" }, { key: "primary", label: "서빙" }, { key: "approval", label: "승인" }, { key: "review", label: "검토" }, { key: "strength", label: "강도" }, { key: "group", label: "광고그룹" }],
  );
  for (const r of ads) {
    const a = r.adGroupAd;
    const reasons = (a.primaryStatusReasons || []).map(reasonKo);
    if (reasons.length) console.log(`  광고 ${a.ad.id} 사유: ${reasons.join(", ")}`);
    for (const t of a.policySummary?.policyTopicEntries || []) {
      console.log(`  광고 ${a.ad.id} 정책: ${t.type} · ${t.topic}${(t.evidences || []).length ? ` · 근거 ${JSON.stringify(t.evidences).slice(0, 200)}` : ""}`);
      if (["PROHIBITED", "LIMITED", "FULLY_LIMITED"].includes(t.type)) findings.push(`광고 ${a.ad.id} 정책 ${t.type}: ${t.topic}`);
    }
    if (a.policySummary?.approvalStatus && !["APPROVED", "APPROVED_LIMITED"].includes(a.policySummary.approvalStatus)) findings.push(`광고 ${a.ad.id} 승인 상태 ${a.policySummary.approvalStatus} (검토 ${a.policySummary.reviewStatus || "-"})`);
    if (a.ad.appAd) {
      const ap = a.ad.appAd;
      console.log(`  광고 ${a.ad.id} 제목 ${ap.headlines?.length || 0}: ${(ap.headlines || []).map((h) => h.text).join(" | ")}`);
      console.log(`  광고 ${a.ad.id} 설명 ${ap.descriptions?.length || 0}: ${(ap.descriptions || []).map((h) => h.text).join(" | ")}`);
      console.log(`  광고 ${a.ad.id} 이미지 ${ap.images?.length || 0} · 영상 ${ap.youtubeVideos?.length || 0}`);
    }
  }
  console.log();

  // 자산별 승인 상태 (ad_group_ad_asset_view: 앱 광고 지원. 안 되면 asset.policy_summary 로)
  let assetRows = [];
  try {
    assetRows = await gaql(`SELECT ad_group_ad_asset_view.field_type, ad_group_ad_asset_view.enabled, ad_group_ad_asset_view.performance_label,
      ad_group_ad_asset_view.policy_summary,
      asset.id, asset.type, asset.text_asset.text, asset.image_asset.full_size.url, asset.image_asset.full_size.width_pixels, asset.image_asset.full_size.height_pixels,
      asset.youtube_video_asset.youtube_video_id, ad_group_ad.ad.id FROM ad_group_ad_asset_view${INCLUDE_ALL ? "" : " WHERE ad_group_ad.status != 'REMOVED'"}`);
    console.log(`광고 자산 ${assetRows.length}개 (ad_group_ad_asset_view)`);
    printTable(
      assetRows.map((r) => {
        const v = r.adGroupAdAssetView, s = r.asset;
        const what = s.textAsset?.text || (s.imageAsset ? `${s.imageAsset.fullSize?.widthPixels}x${s.imageAsset.fullSize?.heightPixels} ${s.imageAsset.fullSize?.url || ""}` : s.youtubeVideoAsset?.youtubeVideoId || "-");
        return { ad: r.adGroupAd.ad.id, field: v.fieldType, asset: s.id, what, approval: v.policySummary?.approvalStatus || "-", review: v.policySummary?.reviewStatus || "-", perf: v.performanceLabel || "-", on: v.enabled === false ? "꺼짐" : "" };
      }),
      [{ key: "ad", label: "광고" }, { key: "field", label: "종류" }, { key: "asset", label: "자산 ID" }, { key: "what", label: "내용" }, { key: "approval", label: "승인" }, { key: "review", label: "검토" }, { key: "perf", label: "성과" }, { key: "on", label: "" }],
    );
    for (const r of assetRows) for (const t of r.adGroupAdAssetView.policySummary?.policyTopicEntries || []) {
      console.log(`  자산 ${r.asset.id} 정책: ${t.type} · ${t.topic}`);
      if (["PROHIBITED", "LIMITED", "FULLY_LIMITED"].includes(t.type)) findings.push(`자산 ${r.asset.id} 정책 ${t.type}: ${t.topic} (${r.asset.textAsset?.text || r.adGroupAdAssetView.fieldType})`);
    }
  } catch (err) {
    console.log(`광고 자산 뷰 조회 못 함 (${err.message.split("\n")[0]}) → asset.policy_summary 로 대신`);
    const rows = await gaql(`SELECT asset.id, asset.type, asset.text_asset.text, asset.policy_summary.approval_status, asset.policy_summary.review_status, asset.policy_summary.policy_topic_entries FROM asset`);
    printTable(
      rows.filter((r) => r.asset.textAsset?.text || r.asset.policySummary?.approvalStatus).map((r) => ({ id: r.asset.id, type: r.asset.type, text: r.asset.textAsset?.text || "", approval: r.asset.policySummary?.approvalStatus || "-", review: r.asset.policySummary?.reviewStatus || "-" })),
      [{ key: "id", label: "자산 ID" }, { key: "type", label: "종류" }, { key: "text", label: "내용" }, { key: "approval", label: "승인" }, { key: "review", label: "검토" }],
    );
  }
  console.log();

  // ── 6. 성과 ──────────────────────────────────────────────────────────
  const ymd = (d) => d.toLocaleDateString("sv-SE", { timeZone: TZ });
  const until = new Date();
  const since = new Date(until.getTime() - (DAYS - 1) * 86400_000);
  const range = `segments.date BETWEEN '${ymd(since)}' AND '${ymd(until)}'`;
  const METRICS = "metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions, metrics.all_conversions";
  const from = { campaign: `campaign.id, campaign.name FROM campaign WHERE ${range}${INCLUDE_ALL ? "" : " AND campaign.status != 'REMOVED'"}`,
    ad_group: `ad_group.id, ad_group.name, campaign.name FROM ad_group WHERE ${range}${INCLUDE_ALL ? "" : " AND ad_group.status != 'REMOVED'"}`,
    asset: `asset.id, ad_group_ad_asset_view.field_type, asset.text_asset.text, asset.image_asset.full_size.url, campaign.name FROM ad_group_ad_asset_view WHERE ${range}` }[LEVEL];
  const perf = await gaql(`SELECT ${from.split(" FROM ")[0]}, ${METRICS} FROM ${from.split(" FROM ")[1]}`);
  // 같은 개체가 날짜 없이 한 행으로 온다 (segments.date 를 SELECT 안 했으니 합산). 혹시 쪼개져 오면 합친다.
  const agg = new Map();
  for (const r of perf) {
    const key = LEVEL === "campaign" ? r.campaign.id : LEVEL === "ad_group" ? r.adGroup.id : `${r.asset.id}:${r.adGroupAdAssetView.fieldType}`;
    const name = LEVEL === "campaign" ? r.campaign.name : LEVEL === "ad_group" ? `${r.adGroup.name} (${r.campaign.name})`
      : `${r.adGroupAdAssetView.fieldType} · ${r.asset.textAsset?.text || r.asset.imageAsset?.fullSize?.url || r.asset.id}`;
    const m = r.metrics || {};
    const a = agg.get(key) || { name, cost: 0, imp: 0, clk: 0, conv: 0, all: 0 };
    a.cost += Number(m.costMicros || 0); a.imp += Number(m.impressions || 0); a.clk += Number(m.clicks || 0); a.conv += Number(m.conversions || 0); a.all += Number(m.allConversions || 0);
    agg.set(key, a);
  }
  const rows = [...agg.values()].sort((x, y) => y.cost - x.cost);
  const tot = rows.reduce((t, r) => ({ cost: t.cost + r.cost, imp: t.imp + r.imp, clk: t.clk + r.clk, conv: t.conv + r.conv, all: t.all + r.all }), { cost: 0, imp: 0, clk: 0, conv: 0, all: 0 });
  const row = (r) => ({
    name: r.name, cost: money(r.cost, CUR), imp: fmtInt(r.imp), clk: fmtInt(r.clk), ctr: r.imp ? (r.clk / r.imp * 100).toFixed(2) + "%" : "-",
    conv: r.conv ? r.conv.toFixed(1) : "0", cpa: r.conv ? money(r.cost / r.conv, CUR) : "-", all: r.all ? r.all.toFixed(1) : "0",
  });
  console.log(`최근 ${DAYS}일 (${ymd(since)} ~ ${ymd(until)}, ${TZ}) · ${LEVEL} 단위 · 통화 ${CUR}`);
  printTable([...rows.map(row), ...(rows.length ? [row({ ...tot, name: "합계" })] : [])], [
    { key: "name", label: { campaign: "캠페인", ad_group: "광고그룹", asset: "자산" }[LEVEL] }, { key: "cost", label: "지출", right: true }, { key: "imp", label: "노출", right: true },
    { key: "clk", label: "클릭", right: true }, { key: "ctr", label: "CTR", right: true }, { key: "conv", label: "전환", right: true }, { key: "cpa", label: "전환당", right: true }, { key: "all", label: "모든전환", right: true },
  ]);
  if (!rows.length) console.log("  (이 기간에 집행된 것이 없다)");
  if (camps.some((k) => k.status === "ENABLED") && tot.imp === 0) findings.push(`켜진 캠페인이 있는데 최근 ${DAYS}일 노출이 0이다. 위 서빙 상태 사유·결제·승인 상태를 볼 것.`);

  // 전환 액션별 분해 (전환이 있을 때만 의미 있다)
  if (tot.all > 0) {
    const conv = await gaql(`SELECT campaign.name, segments.conversion_action_name, segments.conversion_action_category, metrics.conversions, metrics.all_conversions, metrics.conversions_value
      FROM campaign WHERE ${range} AND metrics.all_conversions > 0`);
    console.log(`\n전환 액션별`);
    printTable(
      conv.map((r) => ({ campaign: r.campaign.name, action: r.segments.conversionActionName, cat: r.segments.conversionActionCategory, conv: Number(r.metrics.conversions || 0).toFixed(1), all: Number(r.metrics.allConversions || 0).toFixed(1) })),
      [{ key: "campaign", label: "캠페인" }, { key: "action", label: "전환 액션" }, { key: "cat", label: "분류" }, { key: "conv", label: "전환", right: true }, { key: "all", label: "모든전환", right: true }],
    );
  }

  // ── 7. 진단 요약 ─────────────────────────────────────────────────────
  console.log(`\n진단 (지출 0 원인 후보)`);
  if (!findings.length) console.log("  API 로 보이는 걸림돌은 없다. 그래도 노출이 0이면 선결제 잔액(구글 애즈 → 결제 → 요약. 이 계정은 수동 결제라 잔액 ₩0이면 멈춘다)을 먼저 보고, 다음으로 광고주 인증과 앱의 Play 스토어 한국 공개 여부. 잔액·인증 상태는 API 로 안 나온다.");
  for (const f of findings) console.log(`  - ${f}`);
  console.log(`\n구글 애즈 화면: https://ads.google.com/aw/overview  (계정 ${fmtCustomerId(CUSTOMER_ID)})`);
} catch (err) {
  console.error(`\n실패: ${err.message}`);
  const first = err.failures?.[0]?.errorCode || {};
  if (first.authenticationError === "NOT_ADS_USER") console.error("→ 승인한 구글 계정이 구글 애즈 사용자가 아니다. 구글 애즈에 로그인하는 그 계정으로 auth.mjs 를 다시.");
  if (first.authorizationError === "CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION" || first.authorizationError === "ACTION_NOT_PERMITTED" || first.authorizationError === "DEVELOPER_TOKEN_NOT_APPROVED")
    console.error("→ OAuth 클라이언트를 만든 Cloud 프로젝트의 접근 수준이 아직 Test 다. 실제 계정은 Explorer 이상이어야 한다: https://console.cloud.google.com/google/ads-apis/overview 에서 'Upgrade access level' → Apply (README 3번).");
  if (first.authorizationError === "USER_PERMISSION_DENIED") console.error("→ 이 구글 계정에 고객 ID 접근 권한이 없거나, MCC 를 거쳐야 하면 GOOGLE_ADS_LOGIN_CUSTOMER_ID 가 필요하다.");
  if (first.authorizationError === "DEVELOPER_TOKEN_PROHIBITED") console.error("→ 구식 개발자 토큰이 걸린다. .env.local 에서 GOOGLE_ADS_DEVELOPER_TOKEN 을 지울 것 (2026-09 폐지).");
  if (first.authorizationError === "CUSTOMER_NOT_ENABLED") console.error("→ 광고 계정이 활성 상태가 아니다 (해지·정지). 구글 애즈 화면 확인.");
  if (first.queryError) console.error("→ GAQL 필드 이름이 이 API 버전과 안 맞을 수 있다. GOOGLE_ADS_API_VERSION 을 확인.");
  process.exit(1);
}
