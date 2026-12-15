// 3.2.46 업데이트 소식 — 인스타 카드 5장 (딥그린, 글만). 본보기는 gen-insta-update-2026-11.cjs.
//
// 회원이 보게 되는 것 셋: 결Q 답하기 전 '이 질문에 N명이 답했어요' · 자리 초대
// '이번엔 어려워요'에 이유 직접 적기 · 알림 '모두 읽음'/'모두 지우기'.
//
// ⚠️ 사실은 앱 코드에서 옮겼다(2026-12-14 확인):
//   - 답한 사람 수는 문항 누적 답 합, 20명 이상일 때만 보인다(kAnswerCountThreshold).
//     표지의 '생각이 다른 사람을 만나면? · 76명'은 12/14 시뮬레이터 화면에 실제로 뜬 값이다.
//   - 초대 이유: 칩 중에 고르거나 직접 적기(200자), 둘 중 하나면 보낸다. '말 안 할래요'도 있다.
//   - 모두 지우기: 확인창 한 번, 지운 알림은 다시 못 본다.
// ⚠️ 자책 금지 — 지금 어떻게 하는지만. '만 45세' 아님, '45세 이상'. 또래 숫자로 연다.
//
//   node gen-insta-update-2026-12.cjs
//   → ig_upd_1..5.png
const {execFileSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SHELL = path.join(os.homedir(),
    'Library/Caches/ms-playwright/chromium_headless_shell-1243',
    'chrome-headless-shell-mac-arm64/chrome-headless-shell');

const CSS = `
@font-face{font-family:Gowun;font-weight:400;src:url('fonts/GowunDodum-Regular.woff2') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box;font-weight:400}
html,body{width:1080px;height:1350px;overflow:hidden}
.card{position:relative;width:1080px;height:1350px;font-family:Gowun,sans-serif;
  -webkit-font-smoothing:antialiased;overflow:hidden;background:#143329}
.glow{position:absolute;width:1200px;height:1200px;left:-220px;top:-380px;border-radius:50%;
  background:radial-gradient(circle,rgba(212,184,149,.14) 0%,rgba(212,184,149,0) 62%)}
.glow2{position:absolute;width:900px;height:900px;right:-300px;bottom:-320px;border-radius:50%;
  background:radial-gradient(circle,rgba(193,90,60,.16) 0%,rgba(193,90,60,0) 64%)}
/* 표지에만 — 하늘의 점들. 실제 지도처럼 익명 점이 덩어리져 있다 */
.stars{position:absolute;inset:0;pointer-events:none}
.stars i{position:absolute;border-radius:50%;background:#FBF7F0;opacity:.55}
.stars i.me{background:#D4B895;opacity:1;box-shadow:0 0 0 10px rgba(212,184,149,.18),0 0 0 22px rgba(212,184,149,.08)}
.top{position:absolute;top:70px;left:84px;right:84px;display:flex;justify-content:space-between;align-items:center;z-index:2}
.logo{display:flex;align-items:center;gap:18px}
.circles{position:relative;width:76px;height:48px}
.c1{position:absolute;width:48px;height:48px;left:0;border-radius:50%;background:#C15A3C}
.c2{position:absolute;width:48px;height:48px;left:28px;border-radius:50%;background:#D4B895}
.tita{font-size:44px;color:#FBF7F0;letter-spacing:.06em}
.badge{background:rgba(251,247,240,.12);color:#EDE3D6;font-size:26px;border-radius:999px;padding:12px 26px}
.wrap{position:absolute;left:0;right:0;padding:0 84px;z-index:2}
.wrap.at-bottom{bottom:104px}
.wrap.at-top{top:200px}
.wrap.at-mid{top:50%;transform:translateY(-50%)}
h3{line-height:1.3;color:#FBF7F0;letter-spacing:-.02em;-webkit-text-stroke:1.1px #FBF7F0}
h3 .o{color:#D4B895;-webkit-text-stroke-color:#D4B895}
h3 .line{display:block}
.sub{margin-top:30px;color:#E6EFE8;line-height:1.62;letter-spacing:-.01em}
.sub em{font-style:normal;color:#FBF7F0;box-shadow:inset 0 -.12em rgba(212,184,149,.8);padding:0 .04em}
.kicker{font-size:30px;color:#9FB6A6;letter-spacing:.02em;margin-bottom:22px}
/* 설명 줄 — 번호 대신 작은 점, 한 줄에 한 가지 */
.list{margin-top:54px;display:flex;flex-direction:column;gap:30px}
.row{display:flex;gap:26px;align-items:flex-start;border-top:1px solid rgba(251,247,240,.16);padding-top:30px}
.row:first-child{border-top:none;padding-top:0}
.row .k{flex:0 0 18px;width:18px;height:18px;border-radius:50%;background:#D4B895;margin-top:16px}
.row .p{font-size:35px;color:#FBF7F0;letter-spacing:-.015em;line-height:1.36}
.row .m{margin-top:10px;font-size:27px;color:#BFD0C4;line-height:1.5}
.row .m b{color:#D4B895}
.box{margin-top:36px;background:rgba(251,247,240,.08);border-radius:24px;padding:30px 34px}
.box .t{font-size:31px;color:#EDE3D6;line-height:1.58;letter-spacing:-.015em}
.box .t b{color:#D4B895}
.tags{margin-top:20px;display:flex;flex-wrap:wrap;gap:12px}
.tags span{background:rgba(251,247,240,.14);color:#DCE7DE;font-size:25px;padding:10px 20px;border-radius:999px}
.q{margin-top:44px;background:#FBF7F0;border-radius:28px;padding:38px 42px}
.q .qq{font-size:40px;color:#143329;letter-spacing:-.02em;-webkit-text-stroke:.8px #143329}
.q .qn{margin-top:18px;font-size:31px;color:#2D6A4F;display:flex;align-items:center;gap:14px}
.q .qn b{color:#2D6A4F;-webkit-text-stroke:.6px #2D6A4F}
.q .pp{width:30px;height:20px;border:3px solid #2D6A4F;border-radius:12px 12px 4px 4px}
.chips{margin-top:40px;display:flex;flex-wrap:wrap;gap:14px}
.chips span{border:2px solid rgba(251,247,240,.34);color:#EDE3D6;font-size:28px;padding:12px 24px;border-radius:999px}
.chips span.on{background:#D4B895;border-color:#D4B895;color:#143329}
.field{margin-top:22px;border:2px solid rgba(251,247,240,.34);border-radius:20px;padding:24px 28px;font-size:29px;color:#BFD0C4;line-height:1.45}
.bar{margin-top:44px;display:flex;justify-content:space-between;align-items:center;background:#FBF7F0;border-radius:24px;padding:30px 38px}
.bar .t{font-size:40px;color:#143329;-webkit-text-stroke:.8px #143329}
.bar .a{display:flex;gap:30px;font-size:31px}
.bar .a .r{color:#2D6A4F}
.bar .a .d{color:#6B7D6E}
.foot{position:absolute;bottom:52px;left:84px;right:84px;display:flex;justify-content:space-between;align-items:flex-end;z-index:2}
.foot .cap{font-size:26px;color:#8FA797}
.foot .next{font-size:28px;color:#D4B895}
`;

const H = (size, ...lines) =>
  `<h3 style="font-size:${size}px">${lines.map((l) => `<span class="line">${l}</span>`).join('')}</h3>`;
const Q = (q, n) => `<div class="q"><div class="qq">${q}</div><div class="qn"><span class="pp"></span><span>이 질문에 <b>${n}명</b>이 답했어요</span></div></div>`;
const SUB = (t, size = 33) => `<div class="sub" style="font-size:${size}px">${t}</div>`;
const K = (t) => `<div class="kicker">${t}</div>`;
const LIST = (...rows) => `<div class="list">${rows.map(([p, m]) =>
  `<div class="row"><div class="k"></div><div><div class="p">${p}</div>${m ? `<div class="m">${m}</div>` : ''}</div></div>`).join('')}</div>`;

const card = (s) => `
<div class="card">
  <div class="glow"></div><div class="glow2"></div>
  <div class="top">
    <div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div>
    ${s.badge ? `<div class="badge">${s.badge}</div>` : ''}
  </div>
  <div class="wrap at-${s.at}">${s.mid}</div>
  <div class="foot"><div class="cap">${s.cap || ''}</div><div class="next">${s.foot || ''}</div></div>
</div>`;

const cards = [
  // 1 — 표지. 또래 숫자로 연다.
  {n: 1, at: 'mid', badge: '새로 생긴 것', foot: '넘겨보세요 ›',
    mid: H(72, '같은 질문에', '<span class="o">76명이 답했어요</span>') +
      SUB('오늘의 결Q는 이제 답하기 전에도<br><em>몇 분이 답했는지</em> 보여요.', 36) +
      Q('생각이 다른 사람을 만나면?', 76)},

  // 2 — 결Q 답한 수. 문턱(20명)까지 사실대로.
  {n: 2, at: 'mid', badge: '오늘의 결Q', foot: '넘겨보세요 ›', cap: '홈 > 오늘의 결Q',
    mid: K('오늘의 결Q') + H(58, '혼자 고민하는 질문이', '<span class="o">아니었어요</span>') +
      LIST(['질문 아래에 답한 분 수가 떠요', '스무 분 넘게 답한 질문부터 보여요'],
           ['답을 누르면 어느 쪽이 많았는지 보여요', '나와 같은 답을 고른 분이 몇 분인지도요'],
           ['답할수록 <b>결이 맞는 또래</b>를 더 잘 찾아드려요', ''])},

  // 3 — 초대 이유 직접 적기.
  {n: 3, at: 'mid', badge: '자리 초대', foot: '넘겨보세요 ›', cap: '알림 > 자리 초대',
    mid: K('자리 초대') + H(58, '이번엔 못 가실 때,', '<span class="o">이유를 적어 주세요</span>') +
      '<div class="chips"><span class="on">날짜나 시간이 안 맞아요</span><span>가기에 좀 멀어요</span><span>비용이 부담돼요</span><span>처음이라 조금 망설여져요</span></div>' +
      '<div class="field">예) 토요일은 가게를 봐서요. 일요일이면 좋겠어요</div>' +
      SUB('고르기만 하셔도, 직접 적기만 하셔도 돼요.<br>남겨 주신 말은 <em>다음 자리를 열 때</em> 그대로 봐요.', 32)},

  // 4 — 알림 정리.
  {n: 4, at: 'mid', badge: '알림', foot: '넘겨보세요 ›',
    mid: K('알림') + H(60, '쌓인 알림,', '<span class="o">한 번에 정리해요</span>') +
      '<div class="bar"><div class="t">알림</div><div class="a"><span class="r">모두 읽음</span><span class="d">모두 지우기</span></div></div>' +
      LIST(['<b>모두 읽음</b> — 많이 쌓여 있어도 한 번에', ''],
           ['<b>모두 지우기</b> — 한 번 더 물어본 뒤에 지워요', '지운 알림은 다시 볼 수 없어요'])},

  // 5 — 또래로 닫는다.
  {n: 5, at: 'mid', badge: '새로 생긴 것', foot: '저장하기 ♡',
    mid: H(56, '또래끼리라', '<span class="o">말이 통해요</span>') +
      SUB('같은 질문에 고개를 끄덕이는 분들이<br><em>생각보다 가까이</em> 있어요.', 34) +
      '<div class="box"><div class="t">티타는 <b>45세 이상</b>만 쓰는 앱이에요. 소개팅 앱이 아니고, ' +
      '결이 맞는 또래를 만나 같이 보고, 같이 걷는 곳이에요.<br><br>' +
      '앱을 <b>업데이트</b>하시면 오늘의 결Q와 알림에서 바로 보여요.</div>' +
      '<div class="tags"><span>@titakorea</span><span>tita-app.com</span></div></div>'},
];

// 스토리(1080×1920) — 표지와 같은 내용, 세로로 늘리고 결Q 카드 아래에 업데이트 한 줄.
//   node gen-insta-update-2026-12.cjs --story → ig_upd_story.png (→ assets/.../story.jpg)
const STORY_CSS = `html,body{height:1920px}.card{height:1920px}
.glow{top:-200px}.wrap.at-mid{top:52%}
.upd{margin-top:56px;font-size:32px;color:#BFD0C4;line-height:1.55}
.upd b{color:#D4B895}`;
const story = {n: 'story', at: 'mid', badge: '새로 생긴 것', foot: '피드에서 자세히 ›', cap: '@titakorea',
  mid: cards[0].mid + '<div class="upd">자리 초대에 못 가실 땐 <b>이유를 직접</b>,<br>쌓인 알림은 <b>한 번에 정리</b>해요.<br>앱을 업데이트하시면 바로 보여요.</div>'};

(async () => {
  const dir = process.cwd();
  if (process.argv.includes('--story')) {
    fs.writeFileSync(path.join(dir, '_upd_story.html'),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${STORY_CSS}</style></head><body>${card(story)}</body></html>`);
    execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1080,1920', '--default-background-color=00000000', '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, 'ig_upd_story.png')}`, 'file://' + path.join(dir, '_upd_story.html')], {stdio: 'ignore'});
    console.log('rendered story → ig_upd_story.png');
    return;
  }
  for (const s of cards) {
    const f = `_upd_${s.n}.html`;
    fs.writeFileSync(path.join(dir, f),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${card(s)}</body></html>`);
    execFileSync(SHELL, [
      '--headless', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1080,1350',
      '--default-background-color=00000000',
      '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, `ig_upd_${s.n}.png`)}`,
      'file://' + path.join(dir, f),
    ], {stdio: 'ignore'});
    console.log('rendered', s.n);
  }
  console.log('\n끝. ig_upd_1..5.png');
})();
