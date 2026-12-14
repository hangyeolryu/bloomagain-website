#!/usr/bin/env node
// 기존 앱 광고의 자산(제목·설명·이미지·영상)을 스펙대로 갈아끼운다. 캠페인·광고그룹·입찰은 건드리지 않는다.
// 새 광고를 만드는 게 아니라 같은 광고를 고치는 것이라 캠페인 학습이 유지된다.
//
//   node scripts/google-ads/update-ad.mjs --dry-run  scripts/google-ads/specs/update-2026-12.json   # 보낼 요청만 (토큰 불필요)
//   node scripts/google-ads/update-ad.mjs --validate scripts/google-ads/specs/update-2026-12.json   # 지금 광고와 비교해 보여 주고, 구글에 검증만 (validateOnly)
//   node scripts/google-ads/update-ad.mjs --apply    scripts/google-ads/specs/update-2026-12.json   # 실제 반영. 켜져 있는 광고면 바로 바뀐다
//
// 스펙: { ad_id, headlines[2..5], descriptions[1..5], images[0..20], youtube_videos[0..20] }
//   images / youtube_videos 항목은 "asset:기존자산ID" (그대로 둠) 또는 새 파일 경로·https URL / 유튜브 영상 ID (새로 올림).
//   여기 적은 목록이 최종 목록이다. 안 적은 기존 자산은 광고에서 빠진다 (계정의 자산 자체는 남는다).
// 새 이미지 업로드 + 광고 수정을 한 요청(googleAds:mutate)으로 보내서, 하나라도 틀리면 아무것도 안 바뀐다.
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import { CUSTOMER_ID, fmtCustomerId, flag, gaql, mutateAll, needAuth, positional, readLedger, writeLedger } from "./lib.mjs";

const DRY = flag("dry-run"), VALIDATE = flag("validate"), APPLY = flag("apply");
if ([DRY, VALIDATE, APPLY].filter(Boolean).length !== 1) { console.error("--dry-run | --validate | --apply 중 하나를 고를 것"); process.exit(1); }
const specPath = positional()[0];
if (!specPath) { console.error("사용법: node scripts/google-ads/update-ad.mjs --dry-run|--validate|--apply <스펙.json>"); process.exit(1); }
const S = JSON.parse(await readFile(resolve(specPath), "utf8"));

// ── 검증 ────────────────────────────────────────────────────────────────
const errors = [];
if (!/^\d+$/.test(String(S.ad_id || ""))) errors.push("ad_id 는 숫자 광고 ID (status.mjs 광고 표의 ID)");
const heads = S.headlines || [], descs = S.descriptions || [], imgs = S.images || [], vids = S.youtube_videos || [];
if (heads.length < 2 || heads.length > 5) errors.push(`headlines 는 2~5개 (지금 ${heads.length})`);
if (descs.length < 1 || descs.length > 5) errors.push(`descriptions 는 1~5개 (지금 ${descs.length})`);
heads.forEach((h, i) => { if ([...h].length > 30) errors.push(`headlines[${i}] 30자 초과 (${[...h].length}자): ${h}`); });
descs.forEach((d, i) => { if ([...d].length > 90) errors.push(`descriptions[${i}] 90자 초과 (${[...d].length}자)`); });
const EMOJI = /\p{Extended_Pictographic}/u;
[...heads, ...descs].forEach((t) => { if (EMOJI.test(t)) errors.push(`이모지 금지: ${t}`); });
if (imgs.length > 20) errors.push("images 는 20개까지"); if (vids.length > 20) errors.push("youtube_videos 는 20개까지");
const isKeep = (x) => /^asset:\d+$/.test(x);
imgs.forEach((p) => { if (!isKeep(p) && !/^https?:\/\//.test(p) && !existsSync(resolve(p))) errors.push(`이미지 파일이 없다: ${p}`); });
vids.forEach((v) => { if (!isKeep(v) && !/^[\w-]{11}$/.test(v)) errors.push(`youtube_videos 항목은 asset:ID 또는 11자리 영상 ID: ${v}`); });
if (new Set(heads).size !== heads.length) errors.push("headlines 에 중복이 있다"); if (new Set(descs).size !== descs.length) errors.push("descriptions 에 중복이 있다");
if (errors.length) { console.error("스펙 오류:\n" + errors.map((e) => `  - ${e}`).join("\n")); process.exit(1); }

// ── 지금 광고 상태 (토큰 있을 때만) — 무엇이 빠지고 들어가는지 보여 준다 ──
const cid = CUSTOMER_ID || "<GOOGLE_ADS_CUSTOMER_ID>";
const assetRN = (id) => `customers/${cid}/assets/${id}`;
let before;
if (!DRY) {
  needAuth();
  const [row] = await gaql(`SELECT ad_group_ad.ad.id, ad_group_ad.status, ad_group_ad.ad.app_ad.headlines, ad_group_ad.ad.app_ad.descriptions, ad_group_ad.ad.app_ad.images,
    ad_group_ad.ad.app_ad.youtube_videos, ad_group.name, campaign.name, campaign.status FROM ad_group_ad WHERE ad_group_ad.ad.id = ${S.ad_id}`);
  if (!row) { console.error(`광고 ${S.ad_id} 를 못 찾았다. GOOGLE_ADS_CUSTOMER_ID(${fmtCustomerId(CUSTOMER_ID)})와 ad_id 확인.`); process.exit(1); }
  before = row;
  const ap = row.adGroupAd.ad.appAd || {};
  console.log(`광고 ${S.ad_id} · ${row.campaign.name} / ${row.adGroup.name} · 광고 ${row.adGroupAd.status} · 캠페인 ${row.campaign.status}\n`);
  const diff = (label, cur, next) => {
    const out = cur.filter((x) => !next.includes(x)), inn = next.filter((x) => !cur.includes(x));
    console.log(`${label}: ${cur.length} → ${next.length}`);
    for (const x of out) console.log(`  - ${x}`);
    for (const x of inn) console.log(`  + ${x}`);
  };
  diff("제목", (ap.headlines || []).map((h) => h.text), heads);
  diff("설명", (ap.descriptions || []).map((h) => h.text), descs);
  diff("이미지", (ap.images || []).map((i) => i.asset), imgs.map((p) => (isKeep(p) ? assetRN(p.slice(6)) : `(새 파일) ${p}`)));
  diff("영상", (ap.youtubeVideos || []).map((i) => i.asset), vids.map((v) => (isKeep(v) ? assetRN(v.slice(6)) : `(새 영상) ${v}`)));
  console.log();
}

// ── 요청 조립: 새 자산은 임시 리소스명으로 먼저 만들고, 광고 update 에서 참조 ──
let tmp = 0;
const ops = [];
const imageRefs = [];
for (const p of imgs) {
  if (isKeep(p)) { imageRefs.push({ asset: assetRN(p.slice(6)) }); continue; }
  const rn = `customers/${cid}/assets/${--tmp}`;
  let data = `<base64: ${p}>`;
  if (!DRY) data = (/^https?:\/\//.test(p) ? Buffer.from(await (await fetch(p)).arrayBuffer()) : await readFile(resolve(p))).toString("base64");
  ops.push({ assetOperation: { create: { resourceName: rn, name: `앱 광고 ${S.ad_id} · ${basename(p)} · ${new Date().toISOString().slice(0, 10)}`, type: "IMAGE", imageAsset: { data } } } });
  imageRefs.push({ asset: rn });
}
const videoRefs = [];
for (const v of vids) {
  if (isKeep(v)) { videoRefs.push({ asset: assetRN(v.slice(6)) }); continue; }
  const rn = `customers/${cid}/assets/${--tmp}`;
  ops.push({ assetOperation: { create: { resourceName: rn, name: `앱 광고 ${S.ad_id} · youtube ${v}`, type: "YOUTUBE_VIDEO", youtubeVideoAsset: { youtubeVideoId: v } } } });
  videoRefs.push({ asset: rn });
}
ops.push({ adOperation: {
  updateMask: "app_ad.headlines,app_ad.descriptions,app_ad.images,app_ad.youtube_videos",
  update: { resourceName: `customers/${cid}/ads/${S.ad_id}`, appAd: {
    headlines: heads.map((text) => ({ text })), descriptions: descs.map((text) => ({ text })), images: imageRefs, youtubeVideos: videoRefs,
  } },
} });

console.log(`── POST customers/${cid}/googleAds:mutate  (${ops.length}개 작업, 한 요청${VALIDATE ? ", validateOnly" : ""})`);
console.log(JSON.stringify({ mutateOperations: ops, partialFailure: false, validateOnly: VALIDATE }, (k, v) => (k === "data" && !DRY ? `<base64 ${v.length}자>` : v), 2));
if (DRY) { console.log("\n--dry-run: API 를 부르지 않았다."); process.exit(0); }

try {
  const res = await mutateAll(ops, { validateOnly: VALIDATE });
  if (VALIDATE) { console.log("\n--validate: 구글이 요청을 통과시켰다. 바꾸지는 않았다. 반영하려면 --apply."); process.exit(0); }
  const names = (res.mutateOperationResponses || []).map((r) => Object.values(r)[0]?.resourceName).filter(Boolean);
  const entry = {
    created_at: new Date().toISOString(), type: "update_ad", spec: basename(specPath), customer_id: fmtCustomerId(CUSTOMER_ID), ad_id: String(S.ad_id),
    campaign: before.campaign.name, new_assets: names.filter((n) => n.includes("/assets/")),
    headlines: heads, descriptions: descs, images: imgs, youtube_videos: vids,
  };
  const ledger = await readLedger(); ledger.push(entry); await writeLedger(ledger);
  console.log(`\n반영됐다. 새 자산 ${entry.new_assets.length}개 · 광고 ${S.ad_id} 수정. scripts/google-ads/ledger.json 에 적어 뒀다.`);
  console.log(`새 자산은 정책 검토를 거친다(보통 하루 안). 확인: node scripts/google-ads/status.mjs  또는 https://ads.google.com/aw/ads  (계정 ${fmtCustomerId(CUSTOMER_ID)})`);
} catch (err) {
  console.error(`\n실패: ${err.message}`);
  console.error("한 요청이라 아무것도 바뀌지 않았다. 위 오류를 고친 뒤 다시.");
  process.exit(1);
}
