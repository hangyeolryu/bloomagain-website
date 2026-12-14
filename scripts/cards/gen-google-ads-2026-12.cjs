// 구글 앱 캠페인 이미지 교체분(디자인 D "또래끼리") 3장 — 가로 1200×628 · 정사각 1200×1200 · 세로 1200×1500.
//
//   node scripts/cards/gen-google-ads-2026-12.cjs   → assets/ads/google-2026-12/d-{landscape,square,portrait}.png
//
// 왜 만드나. 9월 캠페인 자산 성과에서 "매주 이런 자리를 열고 있어요" 세트(글자만, 3비율)는 구글이 거의 안 내보냈다
// (노출 140, 전환 0). 반면 사진이 있는 "어디로 가야 하죠" 정사각은 CTR 10.6%, 설명 중엔 "용기 내 나가봐도 다 어린 친구들
// 자리였다면"이 전환당 비용이 가장 낮았다. 그래서 그 문장을 표제로 올리고 사진(차 석 잔, 얼굴 없음)을 깐 세트로 바꾼다.
// 색·로고·푸터는 기존 구글 이미지(딥그린 바탕, 티타 로고, "만 45세 이상 · 본인인증 · 셋넷이 함께")와 같은 체계.
// 고운돋움은 400 하나뿐이라 font-weight 대신 text-stroke로 두께를 얻는다 (scripts/cards/README.md).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const FONT = 'file://' + path.join(__dirname, 'fonts/GowunDodum-Regular.woff2');
const PHOTO = 'file://' + path.join(__dirname, 'photos/three-tea-noface.png');
const OUT = path.join(__dirname, '../../assets/ads/google-2026-12');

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

const BG = '#1B3A30';
// 비율별 치수. layout: 'side' = 글 왼쪽·사진 오른쪽, 'stack' = 글 위·사진 아래.
const SIZES = {
  landscape: { W: 1200, H: 628, layout: 'side', photoW: 540, pad: '56px 64px 48px', h: 60, eye: 27, sub: 26, foot: 24, logo: 44, circ: 46 },
  square: { W: 1200, H: 1200, layout: 'stack', photoH: 560, pad: '84px 84px 64px', h: 80, eye: 32, sub: 31, foot: 27, logo: 52, circ: 56 },
  portrait: { W: 1200, H: 1500, layout: 'stack', photoH: 760, pad: '92px 84px 72px', h: 86, eye: 34, sub: 32, foot: 28, logo: 52, circ: 56 },
};

const css = (s) => `
@font-face{font-family:Gowun;font-weight:400;src:url('${FONT}') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box;font-weight:400}
html,body{width:${s.W}px;height:${s.H}px;background:${BG}}
.card{position:relative;width:${s.W}px;height:${s.H}px;background:${BG};overflow:hidden;font-family:Gowun,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all}
.ph{position:absolute;z-index:0;overflow:hidden}
.ph img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.92) brightness(.96)}
.ph:before{content:'';position:absolute;inset:0;z-index:1}
.text{position:absolute;z-index:2;display:flex;flex-direction:column;padding:${s.pad}}
.logo{display:flex;align-items:center;gap:16px}
.circles{position:relative;width:${Math.round(s.circ * 1.57)}px;height:${s.circ}px}
.c1,.c2{position:absolute;width:${s.circ}px;height:${s.circ}px;border-radius:50%}
.c1{left:0;background:#C15A3C}
.c2{left:${Math.round(s.circ * .57)}px;background:#B9CDBE}
.tita{font-size:${s.logo}px;color:#FBF7F0;letter-spacing:.06em}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center}
.eye{font-size:${s.eye}px;color:#CBDACE;letter-spacing:-.005em;line-height:1.5;margin-bottom:${Math.round(s.h * .28)}px;-webkit-text-stroke:.25px #CBDACE}
h3{font-size:${s.h}px;line-height:1.3;color:#FBF7F0;letter-spacing:-.015em;-webkit-text-stroke:1.1px #FBF7F0}
h3 .line{display:block}
h3 .o{color:#E8A077;-webkit-text-stroke-color:#E8A077}
.sub{font-size:${s.sub}px;color:#CBDACE;line-height:1.6;letter-spacing:-.005em;margin-top:${Math.round(s.h * .4)}px;-webkit-text-stroke:.25px #CBDACE}
.foot{margin-top:auto;font-size:${s.foot}px;color:#9DB2A2;letter-spacing:-.005em;-webkit-text-stroke:.3px #9DB2A2}
${s.layout === 'side' ? `
.ph{right:0;top:0;bottom:0;width:${s.photoW}px}
.ph:before{background:linear-gradient(to right,${BG} 0%,rgba(27,58,48,.55) 22%,rgba(27,58,48,0) 55%)}
.text{left:0;top:0;bottom:0;width:${s.W - s.photoW + 120}px}` : `
.ph{left:0;right:0;bottom:0;height:${s.photoH}px}
.ph:before{background:linear-gradient(to bottom,${BG} 0%,rgba(27,58,48,.5) 24%,rgba(27,58,48,0) 58%)}
.text{left:0;right:0;top:0;height:${s.H - s.photoH + 150}px}`}
`;

const html = (s) => `<!doctype html><html><head><meta charset="utf-8"><style>${css(s)}</style></head><body><div class="card">
  <div class="ph"><img src="${PHOTO}"></div>
  <div class="text">
    <div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div>
    <div class="mid">
      <div class="eye">용기 내 나가봐도<br>다 어린 친구들 자리였다면</div>
      <h3><span class="line">이제 또래끼리</span><span class="line"><span class="o">만나요.</span></span></h3>
      <div class="sub">브런치, 전시, 차 한 잔.<br>본인인증 거친 서넛이 모여요.</div>
    </div>
    <div class="foot">만 45세 이상 · 본인인증 · 셋넷이 함께</div>
  </div>
</div></body></html>`;

fs.mkdirSync(OUT, { recursive: true });
for (const [name, s] of Object.entries(SIZES)) {
  const f = path.join(os.tmpdir(), `_gads_${name}.html`);
  const png = path.join(OUT, `d-${name}.png`);
  fs.writeFileSync(f, html(s));
  execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${s.W},${s.H}`, '--virtual-time-budget=2500', `--screenshot=${png}`, 'file://' + f], { stdio: 'ignore' });
  fs.unlinkSync(f);
  console.log('rendered', path.relative(process.cwd(), png));
}
