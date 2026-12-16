// 올라간 게시물의 인사이트(조회·도달·반응)를 보여준다. 읽기만 한다.
//
//   node scripts/instagram/insights.mjs --slug ad-video-2026-12#reel   # published.json의 키로
//   node scripts/instagram/insights.mjs --media 17905720125609140      # media_id로 바로
//   node scripts/instagram/insights.mjs --recent 5                     # 최근 N개 게시물 한 줄씩
//
// 환경변수는 publish.mjs와 같다 (IG_ACCESS_TOKEN, IG_USER_ID, .env.local에서 읽기만).
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(process.cwd());
const LEDGER = join(ROOT, "assets/instagram/published.json");
const ENV_LOCAL = join(ROOT, ".env.local");

if (existsSync(ENV_LOCAL)) {
  for (const line of (await readFile(ENV_LOCAL, "utf8")).split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const TOKEN = process.env.IG_ACCESS_TOKEN;
const USER_ID = process.env.IG_USER_ID;
const HOST = process.env.IG_GRAPH_HOST || "graph.instagram.com";
const VERSION = process.env.IG_GRAPH_VERSION || "v24.0";
if (!TOKEN) { console.error("IG_ACCESS_TOKEN이 없다."); process.exit(1); }

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };

async function api(path, params = {}) {
  const url = new URL(`https://${HOST}/${VERSION}/${path}`);
  url.search = new URLSearchParams({ ...params, access_token: TOKEN }).toString();
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const e = json.error || json;
    throw new Error(`${path} → ${e.message || JSON.stringify(e)} (code ${e.code ?? res.status})`);
  }
  return json;
}

let noInsights = false;
const KST = (iso) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false });
const ageText = (iso) => {
  const h = (Date.now() - Date.parse(iso)) / 3600000;
  return h < 48 ? `${h.toFixed(1)}시간` : `${(h / 24).toFixed(1)}일`;
};

// 미디어 종류별로 받을 수 있는 지표가 다르다. 안 되는 지표는 빼고 다시 묻는다.
const METRICS = {
  REELS: ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time"],
  VIDEO: ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions"],
  IMAGE: ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions", "profile_visits", "follows"],
  CAROUSEL_ALBUM: ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions", "profile_visits", "follows"],
  STORY: ["views", "reach", "replies", "navigation", "total_interactions"],
};

async function insights(mediaId, metrics) {
  const out = {};
  let list = [...metrics];
  for (let tries = 0; list.length && tries < 6; tries++) {
    try {
      const r = await api(`${mediaId}/insights`, { metric: list.join(",") });
      for (const m of r.data || []) {
        out[m.name] = m.values?.[0]?.value ?? m.total_value?.value ?? null;
      }
      return out;
    } catch (e) {
      // "metric[N] must be one of …" / "… does not support the X metric" → 그 지표만 빼고 재시도
      const bad = list.find((m) => e.message.includes(m));
      if (!bad) throw e;
      list = list.filter((m) => m !== bad);
    }
  }
  return out;
}

async function showOne(mediaId) {
  const m = await api(mediaId, { fields: "id,media_type,media_product_type,timestamp,permalink,caption,like_count,comments_count" });
  const kind = m.media_product_type === "REELS" ? "REELS" : m.media_product_type === "STORY" ? "STORY" : m.media_type;
  let ins = {};
  try {
    ins = await insights(mediaId, METRICS[kind] || METRICS.IMAGE);
  } catch (e) {
    if (!/permission/i.test(e.message)) throw e;
    noInsights = true;
  }
  const title = (m.caption || "").split("\n")[0].slice(0, 40);
  console.log(`${m.permalink}`);
  console.log(`${kind}  "${title}"  올린 때 ${KST(m.timestamp)} (${ageText(m.timestamp)} 전)\n`);
  const row = (k, v) => console.log(`  ${k.padEnd(10)} ${v}`);
  const n = (x) => (x == null ? "-" : Number(x).toLocaleString("ko-KR"));
  row("조회", n(ins.views));
  row("도달", n(ins.reach));
  row("좋아요", n(ins.likes ?? m.like_count));
  row("댓글", n(ins.comments ?? m.comments_count));
  row("공유", n(ins.shares));
  row("저장", n(ins.saved));
  row("반응 합계", n(ins.total_interactions));
  if (ins.profile_visits != null) row("프로필 방문", n(ins.profile_visits));
  if (ins.follows != null) row("팔로우", n(ins.follows));
  if (ins.ig_reels_avg_watch_time != null) row("평균 시청", `${(ins.ig_reels_avg_watch_time / 1000).toFixed(1)}초`);
  if (ins.ig_reels_video_view_total_time != null) row("총 시청", `${Math.round(ins.ig_reels_video_view_total_time / 1000 / 60)}분`);
  if (ins.views && ins.reach) row("1인당 조회", (ins.views / ins.reach).toFixed(2));
  if (ins.reach && ins.total_interactions != null) row("반응률", `${(100 * ins.total_interactions / ins.reach).toFixed(1)}%`);
  if (noInsights) console.log(`
  (조회·도달·저장·공유는 못 받았다. 토큰에 instagram_business_manage_insights 권한이 없다.
   publish.mjs --ig-login-url 의 scope에 그 권한을 넣고 한 번 다시 로그인하면 받을 수 있다.
   그때까지는 인스타 앱 > 게시물 > 인사이트 보기에서 확인.)`);
}

async function showRecent(count) {
  if (!USER_ID) throw new Error("IG_USER_ID가 없다.");
  const r = await api(`${USER_ID}/media`, { fields: "id,media_product_type,media_type,timestamp,caption,like_count,comments_count", limit: String(count) });
  console.log(`${"올린 때".padEnd(16)} ${"종류".padEnd(8)} ${"조회".padStart(6)} ${"도달".padStart(6)} ${"좋아요".padStart(4)} ${"댓글".padStart(4)} ${"저장".padStart(4)} ${"공유".padStart(4)}  제목`);
  for (const m of r.data || []) {
    const kind = m.media_product_type === "REELS" ? "REELS" : m.media_type;
    const ins = await insights(m.id, METRICS[kind] || METRICS.IMAGE).catch(() => ({}));
    const n = (x) => (x == null ? "-" : String(x));
    const title = (m.caption || "").split("\n")[0].slice(0, 28);
    console.log(`${KST(m.timestamp).slice(0, 16).padEnd(16)} ${kind.slice(0, 8).padEnd(8)} ${n(ins.views).padStart(6)} ${n(ins.reach).padStart(6)} ${n(ins.likes ?? m.like_count).padStart(4)} ${n(ins.comments ?? m.comments_count).padStart(4)} ${n(ins.saved).padStart(4)} ${n(ins.shares).padStart(4)}  ${title}`);
  }
}

try {
  if (opt("slug")) {
    const ledger = existsSync(LEDGER) ? JSON.parse(await readFile(LEDGER, "utf8")) : {};
    const e = ledger[opt("slug")];
    if (!e) throw new Error(`published.json에 "${opt("slug")}" 키가 없다.`);
    await showOne(e.media_id);
  } else if (opt("media")) {
    await showOne(opt("media"));
  } else if (opt("recent")) {
    await showRecent(Number(opt("recent")) || 5);
  } else {
    console.log("쓰는 법: --slug <키> | --media <id> | --recent <N>");
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
