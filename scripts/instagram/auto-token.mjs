#!/usr/bin/env node
// 자동으로 연장되는 인스타 토큰을 받아 온다 (GitHub Actions 전용, instagram-publish.yml이 부른다).
//
//   node scripts/instagram/auto-token.mjs                 # 토큰만 stdout으로. 못 받으면 exit 1 → 기존 시크릿을 쓴다
//   node scripts/instagram/auto-token.mjs --alert failed  # 운영자에게 알림 (failed | empty)
//
// 토큰은 어드민 "인스타·스레드"에서 연결하면 Firebase가 보관하고 연장한다(bloomagain-korea functions/social.js).
// 비밀번호 대신 GitHub이 서명한 신원표(OIDC)를 보낸다 — main에서 도는 이 워크플로만 통과한다.
// ⚠️ 레포가 공개다. 토큰을 로그·파일·step output에 남기지 말 것. 설명은 전부 stderr로.
const ENDPOINT = "https://asia-northeast3-bloomagain-korea.cloudfunctions.net/socialCi";
const AUDIENCE = "tita-social";

export async function identity(env = process.env, f = fetch) {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token } = env;
  if (!url || !token) throw new Error("GitHub 신원표를 받을 수 없다 (permissions: id-token: write 필요)");
  const r = await f(`${url}&audience=${AUDIENCE}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`GitHub 신원표 실패 (${r.status})`);
  return (await r.json()).value;
}

export async function getToken(env = process.env, f = fetch) {
  const r = await f(ENDPOINT, { headers: { Authorization: `Bearer ${await identity(env, f)}` }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(r.status === 404 ? "어드민에서 아직 인스타를 연결하지 않았다" : `토큰 요청 실패 (${r.status})`);
  const a = await r.json();
  // 줄바꿈이 섞이면 가리기(add-mask)가 첫 줄만 가린다. 토큰 모양이 아니면 쓰지 않는다.
  if (!/^[A-Za-z0-9_-]{20,}$/.test(a.accessToken || "")) throw new Error("받은 토큰의 모양이 이상하다");
  if (env.IG_USER_ID && String(a.userId) !== env.IG_USER_ID.trim()) throw new Error("연결된 계정이 IG_USER_ID와 다르다");
  return a.accessToken;
}

export async function alertOperator(event, env = process.env, f = fetch) {
  const r = await f(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${await identity(env, f)}`, "Content-Type": "application/json" },
    body: JSON.stringify({ event }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`알림 실패 (${r.status})`);
}

if (process.argv[1]?.endsWith("auto-token.mjs")) {
  const i = process.argv.indexOf("--alert");
  try {
    if (i >= 0) await alertOperator(process.argv[i + 1]);
    else process.stdout.write(await getToken());
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
