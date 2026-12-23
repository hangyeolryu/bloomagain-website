// 실행: node --test scripts/instagram/auto-token.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { alertOperator, getToken } from "./auto-token.mjs";

const TOKEN = "IGAAabcdefghijklmnopqrstuvwxyz0123";
const env = { ACTIONS_ID_TOKEN_REQUEST_URL: "https://gh/token?v=1", ACTIONS_ID_TOKEN_REQUEST_TOKEN: "t", IG_USER_ID: "178\n" };
const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
const fake = (status, body, seen = []) => async (url, init) => {
  seen.push({ url, init });
  return url.startsWith("https://gh/") ? json(200, { value: "OIDC" }) : json(status, body);
};

test("신원표를 보내고 토큰을 받는다", async () => {
  const seen = [];
  assert.equal(await getToken(env, fake(200, { accessToken: TOKEN, userId: "178" }, seen)), TOKEN);
  assert.equal(seen[0].url, "https://gh/token?v=1&audience=tita-social");
  assert.equal(seen[1].init.headers.Authorization, "Bearer OIDC");
});

test("아래 경우엔 던진다 → 워크플로가 기존 시크릿을 쓴다", async () => {
  await assert.rejects(getToken(env, fake(404, {})), /아직/);
  await assert.rejects(getToken(env, fake(403, {})), /403/);
  await assert.rejects(getToken(env, fake(200, { accessToken: TOKEN, userId: "999" })), /다르다/);
  await assert.rejects(getToken(env, fake(200, { accessToken: `${TOKEN}\nx`, userId: "178" })), /모양/);
  await assert.rejects(getToken({}, fake(200, {})), /id-token/);
});

test("오류 글에 토큰이 없다", async () => {
  const e = await getToken(env, fake(200, { accessToken: TOKEN, userId: "999" })).catch((x) => x);
  assert.ok(!e.message.includes(TOKEN));
});

test("알림은 종류만 보낸다", async () => {
  const seen = [];
  await alertOperator("failed", env, fake(200, { ok: true }, seen));
  assert.equal(seen[1].init.body, '{"event":"failed"}');
  await assert.rejects(alertOperator("failed", env, fake(500, {})), /500/);
});
