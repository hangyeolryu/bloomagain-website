// 스토어 스크린샷을 새로 찍은 김에 — 인스타 캐러셀 6장 (딥그린 틀 + 실제 앱 화면).
// 본보기 틀은 gen-insta-update-2026-12.cjs(글만)와 같고, 여기선 카드 아래에 화면을 앉힌다.
//
// 화면 원본(shots-2026-12/)은 스토어 스크린샷과 같은 것:
//   2_matches  9월 Play 캡처(데모 빌드, 에뮬레이터) — 위 상태 표시줄은 잘라 쓴다
//   4·5·6·7    bloomagain-korea test/store_shots 에서 앱 위젯을 그대로 그린 것
// 닉네임·사진·퍼센트는 데모용으로 지어낸 것이다.
//
// ⚠️ 사실은 앱에서 옮겼다(2026-12-16): 별은 같은 성별끼리·상대는 모름·서로 누르면 알림,
//   추억은 본인만 읽음, 자리 열기는 세 분 이상 모이면 만남, 인증은 이름·생년월일 비공개.
// ⚠️ '만 45세' 아님 '45세 이상'. 이모지·자책·'절대 안전' 금지. 소개팅 앱 아님.
//
//   node gen-insta-screens-2026-12.cjs → ig_scr_1..6.png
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
const SCR_CSS = `
.wrap.at-head{top:186px}
.scr{position:absolute;left:50%;width:640px;margin-left:-320px;top:640px;bottom:-60px;
  border-radius:44px 44px 0 0;border:12px solid #0C211A;border-bottom:none;overflow:hidden;
  background-repeat:no-repeat;background-size:616px auto;background-color:#FBF7F0;
  box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 2px rgba(212,184,149,.22)}
.fan{position:absolute;left:0;right:0;top:640px;height:760px}
.fan .scr{top:0;width:400px;margin-left:-200px;bottom:auto;height:820px;border-width:9px;border-radius:34px;
  background-size:382px auto}
.fan .l{transform:translateX(-300px) rotate(-7deg);top:70px}
.fan .r{transform:translateX(300px) rotate(7deg);top:70px}
.fan .c{z-index:2}
.tags.mt{margin-top:28px}
`;

const H = (size, ...lines) =>
  `<h3 style="font-size:${size}px">${lines.map((l) => `<span class="line">${l}</span>`).join('')}</h3>`;
const Q = (q, n) => `<div class="q"><div class="qq">${q}</div><div class="qn"><span class="pp"></span><span>이 질문에 <b>${n}명</b>이 답했어요</span></div></div>`;
const SUB = (t, size = 33) => `<div class="sub" style="font-size:${size}px">${t}</div>`;
const K = (t) => `<div class="kicker">${t}</div>`;
const LIST = (...rows) => `<div class="list">${rows.map(([p, m]) =>
  `<div class="row"><div class="k"></div><div><div class="p">${p}</div>${m ? `<div class="m">${m}</div>` : ''}</div></div>`).join('')}</div>`;




// 화면 하나. y는 원본(1080 너비) 기준 위에서 잘라낼 px.
const SCR = (file, y = 0, cls = '') =>
  `<div class="scr ${cls}" style="background-image:url('shots-2026-12/${file}');background-position:0 -${Math.round(y * 616 / 1080)}px"></div>`;
const FAN = () => `<div class="fan">
  <div class="scr l" style="background-image:url('shots-2026-12/2_matches.jpg');background-position:0 -${Math.round(112 * 382 / 1080)}px"></div>
  <div class="scr r" style="background-image:url('shots-2026-12/7_memories.jpg')"></div>
  <div class="scr c" style="background-image:url('shots-2026-12/6_star.jpg')"></div></div>`;

const card = (s) => `
<div class="card">
  <div class="glow"></div><div class="glow2"></div>
  <div class="top">
    <div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div>
    ${s.badge ? `<div class="badge">${s.badge}</div>` : ''}
  </div>
  <div class="wrap at-${s.at}">${s.mid}</div>
  ${s.screen || ''}
  ${s.foot || s.cap ? `<div class="foot"><div class="cap">${s.cap || ''}</div><div class="next">${s.foot || ''}</div></div>` : ''}
</div>`;

const cards = [
  // 1 — 표지. 화면 셋을 부채꼴로.
  {n: 1, at: 'head', badge: '티타 둘러보기',
    mid: H(70, '45세 이상 또래끼리,', '<span class="o">이렇게 써요</span>') +
      SUB('앱 화면을 새로 찍었어요. 한 장씩 넘겨 보세요.', 34),
    screen: FAN()},
  {n: 2, at: 'head', badge: '오늘의 결친구',
    mid: K('하루 한 질문') + H(62, '답이 비슷한 또래를', '<span class="o">골라 보여드려요</span>') +
      SUB('결Q에 답할수록 더 잘 맞는 분이 보여요.', 32),
    screen: SCR('2_matches.jpg', 112)},
  {n: 3, at: 'head', badge: '자리 열기',
    mid: K('티타임') + H(62, '가고 싶은 자리가 없으면', '<span class="o">직접 열어요</span>') +
      SUB('무엇을·몇 시에·어느 동네에서. 세 분 이상 모이면 만나요.', 32),
    screen: SCR('5_seat_open.jpg', 140)},
  {n: 4, at: 'head', badge: '별 누르기',
    mid: K('결친구') + H(62, '친구 되고 싶은 분께', '<span class="o">별 하나</span>') +
      SUB('상대는 몰라요. 서로 누르면 그때 알려드려요.<br>같은 성별끼리만이에요.', 32),
    screen: SCR('6_star.jpg', 0)},
  {n: 5, at: 'head', badge: '내 추억',
    mid: K('나만 보는 기록') + H(62, '지난 추억을', '<span class="o">한 조각씩 모아요</span>') +
      SUB('적어 두신 글은 나만 읽어요. 어릴 때부터 요즘까지 때별로.', 32),
    screen: SCR('7_memories.jpg', 0)},
  {n: 6, at: 'head', badge: '본인인증',
    mid: H(62, '본인인증한', '<span class="o">45세 이상 또래끼리</span>') +
      SUB('소개팅 앱이 아니에요.<br>결이 맞는 또래와 같이 보고, 같이 걷는 곳이에요.', 31) +
      '<div class="tags mt"><span>@titakorea</span><span>tita-app.com</span></div>',
    screen: SCR('4_verify.jpg', 150)},
];

(async () => {
  const dir = __dirname;
  for (const s of cards) {
    const f = `_scr_${s.n}.html`;
    fs.writeFileSync(path.join(dir, f),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${SCR_CSS}</style></head><body>${card(s)}</body></html>`);
    execFileSync(SHELL, [
      '--headless', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1080,1350',
      '--default-background-color=00000000',
      '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, `ig_scr_${s.n}.png`)}`,
      'file://' + path.join(dir, f),
    ], {stdio: 'ignore'});
    fs.unlinkSync(path.join(dir, f));
    console.log('rendered', s.n);
  }
  console.log('\n끝. ig_scr_1..6.png');
})();
