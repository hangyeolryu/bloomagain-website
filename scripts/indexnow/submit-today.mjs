// 오늘(KST) 공개된 블로그 글을 IndexNow로 네이버·Bing에 알린다.
// deploy.yml이 배포 직후에 돌린다 — 매일 06:41 예약 빌드로 글이 열리는 날 자동으로 들어간다.
//
// 글 목록은 빌드 결과 out/blog/feed.json(발행일 ≤ 오늘인 회원용 글)에서 읽고, 발행일이 오늘인 것만 고른다.
// 보내기 전에 주소가 실제로 200인지 확인한다(배포 직후 CDN 반영이 늦을 수 있어 몇 번 기다린다).
//
// 사용: node scripts/indexnow/submit-today.mjs [--date YYYY-MM-DD] [--dry-run]
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const di = args.indexOf("--date");
const today = di >= 0 ? args[di + 1] : new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

const feed = JSON.parse(readFileSync(join(here, "../../out/blog/feed.json"), "utf8"));
const urls = (feed.posts || [])
  .filter((p) => p.date === today && /^[a-z0-9-]+$/.test(p.slug || ""))
  .map((p) => `https://tita-app.com/blog/${p.slug}/`);

if (!urls.length) {
  console.log(`${today} 공개된 글 없음 — 보낼 것 없음`);
  process.exit(0);
}
// 새 글이 생기면 목록 페이지도 바뀌니 같이 보낸다.
urls.push("https://tita-app.com/blog/");

const live = [];
for (const u of urls) {
  let ok = false;
  for (let i = 0; i < 6 && !ok; i++) {
    const res = await fetch(u, { cache: "no-store" }).catch(() => null);
    ok = res?.status === 200;
    if (!ok) await new Promise((r) => setTimeout(r, 10_000));
  }
  console.log(`${ok ? "live" : "NOT LIVE"} ${u}`);
  if (ok) live.push(u);
}

if (dryRun) {
  console.log("dry-run — 보내지 않음:", live);
  process.exit(0);
}
if (live.length) {
  execFileSync(process.execPath, [join(here, "submit.mjs"), ...live], { stdio: "inherit" });
}
if (live.length < urls.length) process.exit(1);
