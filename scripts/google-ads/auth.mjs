#!/usr/bin/env node
// Google Ads API 리프레시 토큰 받기 — 데스크톱 OAuth 흐름. 한 번만 하면 된다.
//
//   node scripts/google-ads/auth.mjs            # 동의 URL 출력 → 브라우저 승인 → localhost 로 돌아온 코드로 토큰 발급
//   node scripts/google-ads/auth.mjs --paste    # 브라우저가 돌아오는 걸 못 받는 환경(원격 등): 리다이렉트된 주소(또는 code=값)를 붙여넣기
//   node scripts/google-ads/auth.mjs --port 8765
//
// 필요: .env.local 에 GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET (Google Cloud 콘솔 → OAuth 클라이언트 → 데스크톱 앱).
// 결과 리프레시 토큰은 화면에만 보여 준다. 파일에 안 쓰고 로그에도 안 남긴다. .env.local 에 넣는 건 대표가 직접.
// 승인할 때 **구글 애즈에 로그인하는 그 구글 계정**(광고 계정 326-035-9650 이 보이는 계정)으로 할 것. 다른 계정으로 승인하면 NOT_ADS_USER 로 막힌다.
import { createServer } from "node:http";
import { createInterface } from "node:readline/promises";
import { randomBytes } from "node:crypto";
import { SCOPE, flag, missingClient, oauthClient, opt, redact, tokenRequest } from "./lib.mjs";

const missing = missingClient();
if (missing.length) {
  console.error(`${missing.join("·")} 없음 — Google Cloud 콘솔에서 OAuth 데스크톱 클라이언트를 만들고 .env.local 에 넣을 것 (scripts/google-ads/README.md 3번)`);
  process.exit(1);
}
const { clientId } = oauthClient();
const PASTE = flag("paste");
const PORT = parseInt(opt("port", "0"), 10) || 0; // 0이면 빈 포트 아무거나
const state = randomBytes(12).toString("hex");

// 데스크톱 클라이언트는 http://localhost:포트 로의 리다이렉트를 등록 없이 허용한다.
async function listen() {
  return new Promise((ok, fail) => {
    let resolveCode;
    const got = new Promise((r) => { resolveCode = r; });
    const server = createServer((req, res) => {
      const u = new URL(req.url, "http://localhost");
      if (u.pathname !== "/") { res.writeHead(404).end(); return; }
      const err = u.searchParams.get("error");
      const code = u.searchParams.get("code");
      const st = u.searchParams.get("state");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      if (err || !code) { res.end(`<p>승인이 안 됐습니다: ${err || "코드 없음"}. 터미널로 돌아가세요.</p>`); resolveCode({ error: err || "no_code" }); return; }
      if (st !== state) { res.end("<p>state 가 다릅니다. 다시 시도하세요.</p>"); resolveCode({ error: "state_mismatch" }); return; }
      res.end("<p>승인됐습니다. 이 창은 닫아도 됩니다. 터미널로 돌아가세요.</p>");
      resolveCode({ code });
    });
    server.on("error", fail);
    server.listen(PORT, "127.0.0.1", () => ok({ server, port: server.address().port, got }));
  });
}

let redirectUri, waitCode, server, PORT_USED;
if (PASTE) {
  redirectUri = "http://localhost"; // 붙여넣기 모드: 브라우저가 localhost 로 가서 실패해도 주소창의 code= 를 복사하면 된다
} else {
  ({ server, port: PORT_USED, got: waitCode } = await listen());
  redirectUri = `http://localhost:${PORT_USED}`;
}

const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
for (const [k, v] of Object.entries({
  client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: SCOPE,
  access_type: "offline", prompt: "consent", include_granted_scopes: "true", state,
})) authUrl.searchParams.set(k, v);

console.log(`아래 주소를 브라우저에서 열고, 구글 애즈에 로그인하는 그 구글 계정(광고 계정이 보이는 계정)으로 승인하세요.\n`);
console.log(authUrl.toString());
console.log();

let code;
if (PASTE) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const closed = new Promise((r) => rl.once("close", () => r(null)));
  const answer = await Promise.race([rl.question("승인 뒤 브라우저 주소창의 전체 주소(http://localhost/?code=...)나 code 값만 붙여넣고 엔터: "), closed]);
  rl.close();
  if (answer === null) { console.error("\n입력이 닫혔다. 다시 실행할 것."); process.exit(1); }
  const pasted = answer.trim();
  try { code = new URL(pasted).searchParams.get("code") || pasted; } catch { code = pasted.replace(/^code=/, ""); }
  if (!code) { console.error("코드가 비었다."); process.exit(1); }
} else {
  console.log(`승인하면 브라우저가 http://localhost:${PORT_USED} 로 돌아오고 여기서 코드를 받는다. 기다리는 중... (Ctrl+C 로 중단)`);
  const timer = setTimeout(() => { console.error("\n5분 동안 승인이 안 왔다. 다시 실행하거나 --paste 로 시도."); process.exit(1); }, 5 * 60_000);
  const r = await waitCode;
  clearTimeout(timer);
  server.close();
  if (r.error) { console.error(`승인 실패: ${r.error}`); process.exit(1); }
  code = r.code;
}

let tok;
try {
  tok = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
} catch (err) {
  console.error(redact(err.message));
  process.exit(1);
}
if (!tok.refresh_token) {
  console.error("응답에 refresh_token 이 없다. 이 클라이언트로 이미 승인한 적이 있으면 https://myaccount.google.com/permissions 에서 앱 접근을 지운 뒤 다시 실행.");
  process.exit(1);
}
if (!(tok.scope || "").includes("adwords")) console.error(`주의: 승인된 범위에 adwords 가 없다 (${tok.scope}).`);

console.log(`
리프레시 토큰이 나왔다. 아래 값을 .env.local 의 GOOGLE_ADS_REFRESH_TOKEN 에 넣으세요 (따옴표 없이 한 줄):

GOOGLE_ADS_REFRESH_TOKEN=${tok.refresh_token}

이 값은 여기 화면에만 찍혔다. 파일·로그에 남기지 않았으니 지금 복사할 것.
넣은 뒤 확인: node scripts/google-ads/status.mjs`);
