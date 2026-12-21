// 3.2.57 업데이트 소식 — 인스타 카드 5장 (딥그린, 글만). 2026-12-21.
//
// 회원이 보게 되는 것 셋: 홈이 결Q·결친구 둘로 줄었다 · 결Q 답 뒤 '다음으로'(같은 답 수는 3.2.46 세트에서 이미 알림) ·
// 갈 곳 탭 '같이 갈 분을 찾고 있어요'. 틀은 gen-insta-update-2026-11.cjs 그대로.
//
// ⚠️ 사실은 앱 코드에서 옮겼다(앱 레포 0c560c5):
//   - 홈 = DailyQuestionBanner + 오늘의 결친구. MoimSeatCard는 갈 곳 탭(OutingListScreen) 맨 위.
//   - 결Q 답 뒤 "같은 답을 고른 분이 N명 계세요", '다음으로' 버튼(자동 넘김 없음), '잘못 눌렀어요',
//     '결이 맞는 분들 보기' → 추천 친구(MatchesListScreen).
//   - 같이 갈 분 묶음 = culture_events.wantGroups, 내 또래(±5)·성별 조건 맞는 무리만, 숫자만, 알림 없음.
//     '저도 갈래요' → seat_proposals → 서버가 묶어 방을 연다.
// ⚠️ 화면 캡처 안 씀 — 결친구 카드에 실제 회원 얼굴·닉네임이 나온다.
// ⚠️ 자책 금지, '만 45세' 아님.
//
//   node gen-insta-update-2026-12.cjs   (세트 슬러그는 update-3-2-57 — update-2026-12는 3.2.46 세트가 이미 씀)
//   → ig_upd12_1..5.png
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
.foot{position:absolute;bottom:52px;left:84px;right:84px;display:flex;justify-content:space-between;align-items:flex-end;z-index:2}
.foot .cap{font-size:26px;color:#8FA797}
.foot .next{font-size:28px;color:#D4B895}
`;

const H = (size, ...lines) =>
  `<h3 style="font-size:${size}px">${lines.map((l) => `<span class="line">${l}</span>`).join('')}</h3>`;
const SUB = (t, size = 33) => `<div class="sub" style="font-size:${size}px">${t}</div>`;
const K = (t) => `<div class="kicker">${t}</div>`;
const LIST = (...rows) => `<div class="list">${rows.map(([p, m]) =>
  `<div class="row"><div class="k"></div><div><div class="p">${p}</div>${m ? `<div class="m">${m}</div>` : ''}</div></div>`).join('')}</div>`;

// 표지의 별 — 다섯 덩어리로 모인 점들(지도도 덩어리 5개다). 좌표는 손으로 둔 것.
const STARS = (() => {
  const pts = [];
  // 제목이 아래쪽(y 900~)에 오므로 별은 그 위에만 둔다
  const cl = [[200, 330], [800, 290], [330, 720], [840, 690], [560, 500]];
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  cl.forEach(([cx, cy], ci) => {
    for (let i = 0; i < 20; i++) {
      const a = rnd() * Math.PI * 2, r = 40 + rnd() * 150;
      const s = 6 + Math.round(rnd() * 8);
      pts.push(`<i style="left:${Math.round(cx + Math.cos(a) * r)}px;top:${Math.round(cy + Math.sin(a) * r * .8)}px;width:${s}px;height:${s}px;opacity:${(.25 + rnd() * .5).toFixed(2)}"></i>`);
    }
  });
  pts.push('<i class="me" style="left:596px;top:538px;width:22px;height:22px"></i>');
  return `<div class="stars">${pts.join('')}</div>`;
})();

const card = (s) => `
<div class="card">
  <div class="glow"></div><div class="glow2"></div>
  ${s.stars ? STARS : ''}
  <div class="top">
    <div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div>
    ${s.badge ? `<div class="badge">${s.badge}</div>` : ''}
  </div>
  <div class="wrap at-${s.at}">${s.mid}</div>
  <div class="foot"><div class="cap">${s.cap || ''}</div><div class="next">${s.foot || ''}</div></div>
</div>`;

const cards = [
  // 1 — 표지.
  {n: 1, at: 'bottom', badge: '새로 바뀐 것', foot: '넘겨보세요 ›', stars: true,
    mid: H(76, '홈이', '<span class="o">한결 가벼워졌어요</span>') +
      SUB('매일 들르는 두 가지만 홈에 두고,<br>나머지는 <em>갈 곳</em>으로 옮겼어요.', 36)},

  // 2 — 홈에 남은 것.
  {n: 2, at: 'mid', badge: '홈', foot: '넘겨보세요 ›',
    mid: K('홈') + H(60, '홈에는', '<span class="o">딱 두 가지만</span>') +
      LIST(['오늘의 결Q', '하루 한 물음. 답이 쌓일수록 나와 결이 맞는 분이 보여요'],
           ['오늘의 결친구', '결Q 답이 비슷한 또래 분들이에요'],
           ["'내 자리 열기'는 <b>갈 곳</b> 탭 맨 위로", '날짜와 장소를 정해 자리를 올리는 건 이제 거기서 해요'])},

  // 3 — 결Q 답한 뒤.
  {n: 3, at: 'mid', badge: '결Q', foot: '넘겨보세요 ›',
    mid: K('결Q') + H(58, '답하고 나면,', '<span class="o">천천히 보고 넘어가요</span>') +
      LIST(["<b>'다음으로'</b>를 눌러야 다음 물음이 나와요", '같은 답을 고른 분이 몇 분인지 다 보고 넘어가셔도 돼요'],
           ["'결이 맞는 분들 보기'를 누르면", '추천 친구로 바로 가요'],
           ['잘못 누르셨으면', "'잘못 눌렀어요'로 바로 고치시면 돼요"])},

  // 4 — 같이 갈 분.
  {n: 4, at: 'mid', badge: '갈 곳', foot: '넘겨보세요 ›',
    mid: K('갈 곳') + H(58, '같이 갈 분을', '<span class="o">기다리는 곳이 보여요</span>') +
      SUB("누군가 '같이 갈래요'를 눌러 둔 곳이<br>갈 곳 탭 위쪽에 모여요.<br><em>'저도 갈래요'</em>를 누르면 함께 갈 방이 열려요.<br><br>비슷한 나이대 분들 것만 보이고,<br>누가 기다리는지는 방에서 알게 돼요.", 34)},

  // 5 — 또래로 닫는다.
  {n: 5, at: 'mid', badge: '새로 바뀐 것', foot: '저장하기 ♡',
    mid: H(56, '또래끼리라', '<span class="o">설명이 짧아요</span>') +
      SUB('비슷한 걸 좋아하는 분들이라<br><em>"그 시절" 한마디면</em> 통하는 게 있어요.', 34) +
      '<div class="box"><div class="t">티타는 <b>45세 이상</b>만 쓰는 앱이에요. 소개팅 앱이 아니고, ' +
      '결이 맞는 또래를 만나 같이 보고, 같이 걷는 곳이에요.<br><br>' +
      '앱을 업데이트하시면 <b>홈</b>과 <b>갈 곳</b>이 이렇게 바뀌어 있어요.</div>' +
      '<div class="tags"><span>@titakorea</span><span>tita-app.com</span></div></div>'},
];

(async () => {
  const dir = process.cwd();
  for (const s of cards) {
    const f = `_upd12_${s.n}.html`;
    fs.writeFileSync(path.join(dir, f),
        `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${card(s)}</body></html>`);
    execFileSync(SHELL, [
      '--headless', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1080,1350',
      '--default-background-color=00000000',
      '--virtual-time-budget=2500',
      `--screenshot=${path.join(dir, `ig_upd12_${s.n}.png`)}`,
      'file://' + path.join(dir, f),
    ], {stdio: 'ignore'});
    console.log('rendered', s.n);
  }
  console.log('\n끝. ig_upd12_1..5.png');
})();
