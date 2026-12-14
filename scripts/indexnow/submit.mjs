// IndexNow로 바뀐 페이지를 네이버·Bing에 알린다.
// 키 파일: public/de72da15ab466ce3091199da714b5401.txt (사이트 루트에 배포돼 있어야 검증된다 — 지우지 말 것)
// 사용: node scripts/indexnow/submit.mjs https://tita-app.com/ https://tita-app.com/about/
const KEY = "de72da15ab466ce3091199da714b5401";
const HOST = "tita-app.com";
// 네이버는 JSON POST에 422 "Invalid urls"를 돌려줘서(2026-12-14 실측) URL마다 GET으로 보낸다.
const NAVER = "https://searchadvisor.naver.com/indexnow";
const ENDPOINTS = ["https://api.indexnow.org/indexnow"]; // Bing·Yandex 등 공유
const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("URL을 하나 이상 주세요. 예: node scripts/indexnow/submit.mjs https://tita-app.com/");
  process.exit(1);
}
for (const u of urls) {
  if (new URL(u).host !== HOST) throw new Error(`${u}는 ${HOST}가 아니에요`);
}
const body = JSON.stringify({
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList: urls,
});
let failed = false;
for (const u of urls) {
  const res = await fetch(`${NAVER}?url=${encodeURIComponent(u)}&key=${KEY}`);
  const ok = res.status === 200 || res.status === 202;
  if (!ok) failed = true;
  console.log(`${ok ? "OK " : "ERR"} ${res.status} naver ${u} ${(await res.text()).slice(0, 200)}`);
}
for (const ep of ENDPOINTS) {
  const res = await fetch(ep, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body,
  });
  const text = await res.text();
  // 200·202 = 접수. 403 = 키 파일 불일치, 422 = 호스트/URL 불일치.
  const ok = res.status === 200 || res.status === 202;
  if (!ok) failed = true;
  console.log(`${ok ? "OK " : "ERR"} ${res.status} ${ep} ${text.slice(0, 200)}`);
}
process.exit(failed ? 1 : 0);
