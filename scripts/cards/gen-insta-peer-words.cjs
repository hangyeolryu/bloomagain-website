// 화요일 글 "또래 이야기" — '국민학교'라고 말해도 되는 사이 (2026-12-01 게시분)
//
//   node scripts/cards/gen-insta-peer-words.cjs            → assets/instagram/peer-words-2026-12/card-1..6.jpg
//
// 계획표(docs/social/instagram-plan-2026-11.md) 27번 "또래끼리라 편한 것 — 설명 안 해도 되는 것들".
// 숫자·통계 없이 쓴다. 끝 장은 앱의 추억 물음 h8을 그대로 묻는다(댓글로 한 곡).
// 모양은 11월 화요일 세트(real-want·memory-daily-line)의 크림 바탕을 따른다. 글꼴은 고운돋움.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SLUG = 'peer-words-2026-12';
const DIR = path.join(__dirname, '../../assets/instagram', SLUG);
const FONT = 'file://' + path.join(__dirname, 'fonts/GowunDodum-Regular.woff2');
const W = 1080, H = 1350;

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

const CSS = `
@font-face{font-family:Gowun;font-weight:400;src:url('${FONT}') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box;font-weight:400}
html,body{width:${W}px;height:${H}px}
.card{position:relative;width:${W}px;height:${H}px;font-family:Gowun,sans-serif;-webkit-font-smoothing:antialiased;
  overflow:hidden;background:#FBF7F0;color:#1A2E26;padding:84px 84px 140px;display:flex;flex-direction:column}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:36px}
.card.alt{background:#F2EDE3}
.top{display:flex;justify-content:space-between;align-items:center;height:44px}
.brand{font-size:34px;color:#1F4E3D;letter-spacing:.04em}
.label{font-size:34px;color:#C15A3C;letter-spacing:.02em}
.no{font-size:30px;color:#6B7D6E}
h1{font-size:108px;line-height:1.26;letter-spacing:-.035em;word-break:keep-all}
h2{font-size:76px;line-height:1.32;letter-spacing:-.03em;word-break:keep-all}
.sub{font-size:46px;line-height:1.5;color:#6B7D6E;margin-top:40px;letter-spacing:-.01em;word-break:keep-all}
.box{margin-top:64px;background:#fff;border:3px solid #D6E2D8;border-radius:40px;padding:50px 54px}
.box p{font-size:47px;line-height:1.56;letter-spacing:-.015em;word-break:keep-all}
.box .k{font-size:32px;color:#C15A3C;margin-bottom:14px}
.box.dark{background:#1F4E3D;border-color:#1F4E3D}
.box.dark p{color:#FBF7F0}
.box.dark .k{color:#D4B895}
.box.dark .q{font-size:62px;line-height:1.4;letter-spacing:-.025em}
.box.dark .a{font-size:42px;color:#DCE7DE;margin-top:22px}
.note{margin-top:48px;font-size:37px;line-height:1.6;color:#4A5C50;letter-spacing:-.01em;word-break:keep-all}
.note b{color:#1F4E3D;box-shadow:inset 0 -.12em #D4B895}
.tags{display:flex;gap:14px;margin-top:30px}
.tags span{background:#fff;border:2px solid #D6E2D8;color:#1F4E3D;font-size:28px;padding:10px 22px;border-radius:999px}
.band{position:absolute;left:0;right:0;bottom:0;height:140px;background:#1F4E3D;color:#FBF7F0;display:flex;
  justify-content:space-between;align-items:center;padding:0 84px;font-size:36px;letter-spacing:.01em}
.band .next{color:#D4B895;font-size:32px}
`;

const N = 6;
const scene = (i, title, body, alt) => `
<div class="card${alt ? ' alt' : ''}">
  <div class="top"><div class="brand">티타</div><div class="no">${i} / ${N}</div></div>
  <div class="mid"><h2>${title}</h2>
  <div class="box"><p>${body}</p></div></div>
  <div class="band"><span>또래 이야기</span><span class="next">넘겨보세요 ›</span></div>
</div>`;

const pages = [
  `<div class="card">
    <div class="top"><div class="label">또래 이야기</div><div class="no">1 / ${N}</div></div>
    <div class="mid"><h1>'국민학교'라고<br>말해도 되는 사이</h1>
    <div class="sub">설명 안 해도 통하는 게 있잖아요.</div></div>
    <div class="band"><span>티타 · 45세 이상 또래</span><span class="next">넘겨보세요 ›</span></div>
  </div>`,
  scene(2, '삐삐에 8282가 찍히면<br>공중전화부터 찾았잖아요', '뒤에 줄 선 사람 눈치 보면서요.<br>동전 떨어지는 소리에 마음이 급해지구요.', true),
  scene(3, '공테이프 넣어 놓고<br>라디오 앞에서 기다렸어요', '좋아하는 노래가 나오면 녹음 버튼을 누르려구요.<br>디제이 말이 겹치면 그렇게 아까웠죠.', false),
  scene(4, '토요일에도<br>학교에 갔잖아요', '4교시 끝나고 친구들이랑 먹던 떡볶이가 제일 맛있었구요.', true),
  `<div class="card">
    <div class="top"><div class="brand">티타</div><div class="no">5 / ${N}</div></div>
    <div class="mid"><h2>이걸 설명부터 해야 하면<br>이야기가 시작도 안 돼요</h2>
    <div class="box dark"><p>또래끼리는 "그때 그랬지" 한마디면 돼요. 그래서 바로 다음 이야기로 넘어가요.</p></div></div>
    <div class="band"><span>또래 이야기</span><span class="next">넘겨보세요 ›</span></div>
  </div>`,
  `<div class="card alt">
    <div class="top"><div class="brand">티타</div><div class="no">6 / ${N}</div></div>
    <div class="mid"><div class="box dark" style="margin-top:0">
      <p class="k">하나 여쭤볼게요</p>
      <p class="q">교복 입던 시절에 제일 좋아한 노래가 뭐였어요?</p>
      <p class="a">댓글로 한 곡만 알려 주세요.</p>
    </div>
    <div class="note">티타는 <b>45세 이상</b>만 쓰는 앱이에요. 홈에서 이런 물음을 매일 하나씩 여쭤봐요. 적어 두신 추억은 <b>나만 봐요.</b></div>
    <div class="tags"><span>@titakorea</span><span>tita-app.com</span></div></div>
    <div class="band"><span>티타 · 45세 이상 또래</span><span class="next">저장하기 ♡</span></div>
  </div>`,
];

fs.mkdirSync(DIR, { recursive: true });
for (const f of fs.readdirSync(DIR)) if (/^card-\d+\.(jpe?g|png)$/.test(f)) fs.unlinkSync(path.join(DIR, f));
pages.forEach((html, i) => {
  const f = path.join(os.tmpdir(), `_peer_${i + 1}.html`);
  const png = path.join(DIR, `card-${i + 1}.png`), jpg = png.replace(/\.png$/, '.jpg');
  fs.writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--virtual-time-budget=2500', `--screenshot=${png}`, 'file://' + f], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', png, '--out', jpg], { stdio: 'ignore' });
  fs.unlinkSync(png); fs.unlinkSync(f);
  console.log('rendered card', i + 1);
});
