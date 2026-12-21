// 3.2.54 친구 초대 소식 — 인스타 카드 5장 + 스토리 (딥그린, 글만). 본보기는 gen-insta-update-2026-12.cjs.
//
// ⚠️ 사실은 앱·서버 코드에서 옮겼다(2026-12-21 확인):
//   - 마이페이지 '친구에게 티타 알려주기'(invite_friend_card.dart) — 본인인증 마친 회원에게만 보인다.
//   - 버튼 '카톡·문자로 링크 보내기' → tita-app.com/friend/?c=코드. 링크엔 무작위 코드만.
//   - 친구분이 가입하고 본인인증까지 마치면 알림 "초대하신 분이 티타에 오셨어요"(이름 없음, invites.js).
//   - 카드에 "지금까지 N분이 오셨어요". 보상은 없다 — 혜택을 약속하는 말 쓰지 말 것.
// ⚠️ 자책 금지, 결핍을 그 사람 것으로 짚지 않는다. '45세 이상'. 이모지 없음.
//
//   node gen-insta-invite-2026-12.cjs [--story]
//   → ig_inv_1..5.png / ig_inv_story.png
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
.ex{font-size:22px;color:#8C8577;margin-bottom:14px;letter-spacing:.02em}
.app{margin-top:48px;background:#F2EDE3;border-radius:28px;padding:36px 40px}
.app .at{font-size:38px;color:#1A2E26;letter-spacing:-.02em;-webkit-text-stroke:.8px #1A2E26}
.app .ad{margin-top:14px;font-size:28px;color:#4F5C51;line-height:1.5}
.app .ac{margin-top:14px;font-size:28px;color:#1F4E3D;-webkit-text-stroke:.5px #1F4E3D}
.app .ab{margin-top:24px;background:#1F4E3D;color:#FBF7F0;border-radius:16px;padding:22px 0;text-align:center;font-size:31px}
.web{margin-top:44px;background:#FBF7F0;border-radius:28px;padding:36px 40px}
.web .wk{font-size:26px;color:#3A6B58}
.web .wh{margin-top:12px;font-size:38px;color:#1A2E26;line-height:1.3;letter-spacing:-.02em;-webkit-text-stroke:.8px #1A2E26}
.web .wl{margin-top:18px;font-size:27px;color:#1A2E26;line-height:1.9}
.app .ah,.web .ah{margin-top:22px;padding-top:20px;border-top:2px dashed #CFC6B6;font-size:26px;color:#6B7D6E}
.web .wb{margin-top:20px;background:#1F4E3D;color:#FBF7F0;border-radius:999px;padding:18px 0;text-align:center;font-size:28px;width:70%;margin-left:15%}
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

const APP = `<div class="app"><div class="ex">앱 화면 예시</div><div class="at">친구에게 티타 알려주기</div>
<div class="ad">같이 다닐 친구가 있으면 링크를 보내 보세요. 친구분이 가입하고 본인인증까지 마치면 알려 드려요.</div>
<div class="ah">아래 &lsquo;카톡·문자로 링크 보내기&rsquo;를 누르면 공유 창이 열려요</div></div>`;
const WEB = `<div class="web"><div class="ex">링크를 연 화면 예시</div><div class="wk">친구분이 보낸 초대예요</div>
<div class="wh">티타에서 같이<br>미술관도 가고 차도 마셔요</div>
<div class="wl">45세 이상만 가입해요<br>모두 본인인증을 거쳐요<br>소개팅 앱이 아니에요<br>기본 기능은 무료예요</div>
<div class="ah">이 화면에서 앱을 받으면 돼요</div></div>`;

const cards = [
  // 1 — 표지. 욕구로 연다(같이 가고 싶은 사람).
  {n: 1, at: 'mid', badge: '새로 생긴 것', foot: '넘겨보세요 ›', cap: '마이페이지',
    mid: H(70, '같이 가고 싶은 친구,', '<span class="o">티타로 불러 보세요</span>') +
      SUB('마이페이지에서 <em>링크 하나</em> 보내면 돼요.', 36) + APP},

  // 2 — 보내는 법.
  {n: 2, at: 'mid', badge: '친구 초대', foot: '넘겨보세요 ›', cap: '마이페이지 > 친구에게 티타 알려주기',
    mid: K('친구 초대') + H(60, '보내는 건', '<span class="o">링크 하나예요</span>') +
      LIST(['마이페이지에서 \'친구에게 티타 알려주기\'', '본인인증을 마친 회원에게 보여요'],
           ['카톡이나 문자로 링크를 보내요', '친구분은 링크에서 앱을 받으면 돼요'],
           ['친구분이 가입하고 본인인증까지 마치면', '<b>알림으로</b> 알려 드려요'])},

  // 3 — 받는 쪽 화면.
  {n: 3, at: 'mid', badge: '받는 분 화면', foot: '넘겨보세요 ›', cap: 'tita-app.com',
    mid: K('받는 분 화면') + H(58, '친구분 폰에는', '<span class="o">이렇게 떠요</span>') + WEB},

  // 4 — 무엇이 실리고 무엇이 안 실리나.
  {n: 4, at: 'mid', badge: '안심', foot: '넘겨보세요 ›',
    mid: K('안심') + H(60, '링크에는', '<span class="o">코드만 실려요</span>') +
      SUB('이름도, 대화도 링크에 실리지 않아요.<br>친구분이 오셔도 알림에 <em>이름은 뜨지 않아요.</em><br><br>단톡방에 올리셔도 괜찮아요.<br>들어오는 분도 똑같이 <em>본인인증</em>을 거쳐요.', 34)},

  // 5 — 또래로 닫는다.
  {n: 5, at: 'mid', badge: '새로 생긴 것', foot: '저장하기 ♡',
    mid: H(56, '아는 얼굴 하나면', '<span class="o">첫 자리가 편하잖아요</span>') +
      SUB('미술관도, 찻집도<br><em>같이 갈 친구</em>와 오면 더 좋아요.', 34) +
      '<div class="box"><div class="t">티타는 <b>45세 이상</b>만 쓰는 앱이에요. 소개팅 앱이 아니고, ' +
      '결이 맞는 또래를 만나 같이 보고, 같이 걷는 곳이에요.<br><br>' +
      '앱을 <b>업데이트</b>하시면 마이페이지에서 바로 보여요.</div>' +
      '<div class="tags"><span>@titakorea</span><span>tita-app.com</span></div></div>'},
];

// 스토리(1080×1920) — 표지와 같은 내용, 세로로 늘리고 결Q 카드 아래에 업데이트 한 줄.
//   node gen-insta-invite-2026-12.cjs --story → ig_inv_story.png (→ assets/.../story.jpg)
const STORY_CSS = `html,body{height:1920px}.card{height:1920px}
.glow{top:-200px}.wrap.at-mid{top:52%}
.upd{margin-top:56px;font-size:32px;color:#BFD0C4;line-height:1.55}
.upd b{color:#D4B895}`;
const story = {n: 'story', at: 'mid', badge: '새로 생긴 것', foot: '피드에서 자세히 ›', cap: '@titakorea',
  mid: cards[0].mid + '<div class="upd">친구분이 가입하고 인증까지 마치면 <b>알림으로</b> 알려 드려요.<br>앱을 업데이트하시면 마이페이지에 보여요.</div>'};

(async () => {
  const dir = process.cwd();
  if (process.argv.includes('--story')) {
    fs.writeFileSync(path.join(dir, '_inv_story.html'),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${STORY_CSS}</style></head><body>${card(story)}</body></html>`);
    execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1080,1920', '--default-background-color=00000000', '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, 'ig_inv_story.png')}`, 'file://' + path.join(dir, '_inv_story.html')], {stdio: 'ignore'});
    console.log('rendered story → ig_inv_story.png');
    return;
  }
  for (const s of cards) {
    const f = `_inv_${s.n}.html`;
    fs.writeFileSync(path.join(dir, f),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${card(s)}</body></html>`);
    execFileSync(SHELL, [
      '--headless', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1080,1350',
      '--default-background-color=00000000',
      '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, `ig_inv_${s.n}.png`)}`,
      'file://' + path.join(dir, f),
    ], {stdio: 'ignore'});
    console.log('rendered', s.n);
  }
  console.log('\n끝. ig_inv_1..5.png');
})();
