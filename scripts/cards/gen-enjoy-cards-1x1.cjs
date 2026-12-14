// 8월 '즐길때' 앱설치 캐러셀 4장을 1080×1080(1:1)으로 다시 굽는다.
//
//   node scripts/cards/gen-enjoy-cards-1x1.cjs      → scripts/cards/enjoy_1x1_1..4.png
//
// 왜 1:1인가. 원본은 1080×1350(4:5)인데 인스타에서 광고 게시물을 열면 정사각으로
// 가운데만 잘려서 위의 로고·'티타 인사이트' 배지와 아래 푸터가 안 보인다. 그래서
// 같은 문안·같은 체계(배경 #F6E4E2, 고운돋움, 로고 원 두 개, 배지, 푸터)로 정사각을 따로 만든다.
// 세로가 270px 짧아진 만큼 표제를 조금 줄이고(86→78, 63→62) 여백을 다시 맞췄다.
// 문안은 원본 광고 이미지와 글자 하나 다르지 않게 둔다. 1·3장 오른쪽 아래 여성 사진은
// 원본 1장에서 잘라 둔 photos/enjoy-woman.png (배경이 같은 분홍이라 그대로 깔린다).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const W = 1080, H = 1080;
const FONT = 'file://' + path.join(__dirname, 'fonts/GowunDodum-Regular.woff2');
const PHOTO = 'file://' + path.join(__dirname, 'photos/enjoy-woman.png');

const SHELL = (() => {
  if (process.env.CHROME_HEADLESS_SHELL && fs.existsSync(process.env.CHROME_HEADLESS_SHELL)) return process.env.CHROME_HEADLESS_SHELL;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  if (fs.existsSync(cache)) {
    const dirs = fs.readdirSync(cache).filter((d) => /^chromium_headless_shell-\d+$/.test(d))
      .sort((a, b) => parseInt(b.split('-')[1]) - parseInt(a.split('-')[1]));
    for (const d of dirs) for (const sub of fs.readdirSync(path.join(cache, d))) {
      for (const bin of ['chrome-headless-shell', 'headless_shell']) {
        const f = path.join(cache, d, sub, bin);
        if (fs.existsSync(f)) return f;
      }
    }
  }
  console.error('헤드리스 크롬이 없다. `npx playwright install chromium-headless-shell` 을 먼저.'); process.exit(1);
})();

// 고운돋움은 400 하나뿐이라 font-weight를 안 쓰고(합성 볼드 방지) text-stroke로 두께를 얻는다.
// 색 대비·크기 체계는 gen-insight-cards.cjs와 같다.
const CSS = `
@font-face{font-family:Gowun;font-weight:400;src:url('${FONT}') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box;font-weight:400}
html,body{width:${W}px;height:${H}px}
.card{position:relative;width:${W}px;height:${H}px;background:#F6E4E2;padding:84px 84px 72px;display:flex;flex-direction:column;
  font-family:Gowun,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden;word-break:keep-all}
.top{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}
.logo{display:flex;align-items:center;gap:20px}
.circles{position:relative;width:88px;height:56px}
.c1{position:absolute;width:56px;height:56px;left:0;border-radius:50%;background:#C15A3C}
.c2{position:absolute;width:56px;height:56px;left:32px;border-radius:50%;background:#35503F}
.tita{font-size:52px;color:#26221F;letter-spacing:.06em}
.badge{background:#EAD7D5;color:#4F4340;font-size:28px;border-radius:999px;padding:14px 30px;letter-spacing:.01em;-webkit-text-stroke:.3px #4F4340}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative;z-index:1}
h3{line-height:1.34;color:#26221F;letter-spacing:-.015em;-webkit-text-stroke:.9px #26221F}
h3 .line{display:block}
h3 .o{color:#C15A3C;-webkit-text-stroke-color:#C15A3C}
.sub{color:#4F4340;-webkit-text-stroke:.22px #4F4340;line-height:1.68;letter-spacing:-.005em;margin-top:30px;font-size:29px}
.bot{margin-top:auto;position:relative;z-index:1}
.src{font-size:28px;color:#574B48;letter-spacing:-.005em;-webkit-text-stroke:.3px #574B48}
.foot{margin-top:20px;font-size:37px;color:#C15A3C;letter-spacing:.01em}
/* 여성 사진 — 원본(450×700)을 0.86배로 오른쪽 아래에. 사진 배경이 카드 배경과 같은 분홍이라
   그대로 깔리고, 혹시 남을 경계는 위·왼쪽 가장자리를 배경색으로 살짝 덮어 지운다. */
.ph{position:absolute;right:0;bottom:0;width:386px;height:600px;z-index:0}
.ph img{width:100%;height:100%;display:block}
.ph:before{content:'';position:absolute;left:0;top:0;bottom:0;width:48px;background:linear-gradient(to right,#F6E4E2,rgba(246,228,226,0))}
.ph:after{content:'';position:absolute;left:0;right:0;top:0;height:48px;background:linear-gradient(to bottom,#F6E4E2,rgba(246,228,226,0))}`;

const H3 = (f, ...lines) => `<h3 style="font-size:${f}px">${lines.map((x) => `<span class="line">${x}</span>`).join('')}</h3>`;
const O = (t) => `<span class="o">${t}</span>`;
const SUB = (t) => `<div class="sub">${t}</div>`;

const cards = [
  { photo: true,
    mid: H3(78, '506070,', '이제 즐길 때.', O('근데 뭐 하고,'), O('누구랑 하죠?')) },
  { mid: H3(62, "'누가 있었으면'", '싶은 순간 1위는', O('여행 가고 싶은데'), O('같이 갈 사람이 없을 때'))
       + SUB('티타가 만 45세 이상 132분께 여쭤본 결과 29%.<br>쓸쓸해서가 아니라, 하고 싶은 게 생겨서요.') },
  { photo: true,
    mid: H3(78, '하고 싶은 걸', '먼저 고르세요.', O('결이 맞는 서넛을'), O('모아드릴게요.'))
       + SUB('차 한잔 · 취미 · 나들이 · 같이 여행') },
  { mid: H3(62, '고향친구도 있고', '동네친구도 있는데,', O('전시, 연극, 뮤지컬, 여행 —'), '같이 가자곤 잘 안 하게 되죠.')
       + SUB('오래된 친구는 취향이 맞아서가 아니라<br>가까이 있어서 친구가 됐으니까요.') },
];

const card = (s) => `<div class="card">${s.photo ? `<div class="ph"><img src="${PHOTO}"></div>` : ''}
  <div class="top"><div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div><div class="badge">티타 인사이트</div></div>
  <div class="mid">${s.mid}</div>
  <div class="bot"><div class="src">만 45세 이상 · 본인인증 · 셋넷이 함께</div><div class="foot">@titakorea</div></div></div>`;

cards.forEach((s, i) => {
  const f = path.join(os.tmpdir(), `_enjoy_1x1_${i + 1}.html`);
  const png = path.join(__dirname, `enjoy_1x1_${i + 1}.png`);
  fs.writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${card(s)}</body></html>`);
  execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--virtual-time-budget=2500', `--screenshot=${png}`, 'file://' + f], { stdio: 'ignore' });
  fs.unlinkSync(f);
  console.log('rendered', path.relative(process.cwd(), png));
});
