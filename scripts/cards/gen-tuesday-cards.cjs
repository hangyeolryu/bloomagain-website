// 화요일 글 "또래 이야기" 카드 — 크림 바탕, 세트마다 assets/instagram/<slug>/set.json 을 읽어 굽는다.
//
//   node scripts/cards/gen-tuesday-cards.cjs <slug>      → assets/instagram/<slug>/card-1..N.jpg
//
// set.json:
//   { "label": "또래 이야기", "band": "티타 · 45세 이상 또래",
//     "pages": [
//       { "type": "cover", "title": "…<br>…", "sub": "…", "photo": "photo.jpg" },   // photo는 선택 — 세트 폴더 기준
//         사진은 얼굴 없는 컷만(손·찻잔·물건). 아래쪽에 깔고 위로 배경색에 녹인다(insight-15 문법).
//       { "type": "hook", "title": "…<br>…", "photo": "cover.jpg", "focus": "50% 60%", "drop": 150, "dim": 1 },   // 2027-01부터 표지는 이걸로
//         사람이 나오는 4:5 사진을 꽉 채우고 어둡게 덮은 뒤, 궁금하게 하는 한 문장만 얹는다. 선택값: focus=살릴 자리, drop=얼굴이 글자에
//         닿으면 사진을 내리는 px, dim=덮개 진하기(밝은 사진 1, 원래 어두운 사진 0.5).
//         다른 생성기로 구운 세트의 표지만 바꿀 땐 set.json 맨 위에 "coverOnly": true, "total": 전체 장수 — card-1만 다시 굽는다.
//       { "type": "scene", "title": "…", "body": "…" },          // 흰 상자
//       { "type": "turn",  "title": "…", "body": "…" },          // 숲색 상자(전환)
//       { "type": "ask",   "k": "하나 여쭤볼게요", "q": "…", "a": "…", "note": "…<b>강조</b>…" }   // 마지막 장
//     ] }
// 원칙(docs/social/instagram-plan-2026-11.md): 무이모지, 숫자는 원문 확인분만, 결핍을 그 사람 것으로 짚지 않는다,
// 욕구로 열고 또래로 닫는다, '45세 이상'. 모양은 11월 화요일 세트의 크림 바탕, 글꼴은 고운돋움.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SLUG = process.argv[2];
if (!SLUG) { console.error('쓰는 법: node scripts/cards/gen-tuesday-cards.cjs <slug>'); process.exit(1); }
const DIR = path.join(__dirname, '../../assets/instagram', SLUG);
const set = JSON.parse(fs.readFileSync(path.join(DIR, 'set.json'), 'utf8'));
const LABEL = set.label || '또래 이야기', BAND = set.band || '티타 · 45세 이상 또래';
const FONT = 'file://' + path.join(__dirname, 'fonts/GowunDodum-Regular.woff2');
const BOLD = 'file://' + path.join(__dirname, '../../src/app/fonts/Pretendard-Bold.otf');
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
@font-face{font-family:PretendardB;src:url('${BOLD}') format('opentype')}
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
.bleed{position:absolute;left:0;right:0;bottom:140px;height:640px;z-index:0}
.bleed img{width:100%;height:100%;object-fit:cover;object-position:center 55%;display:block}
.bleed:after{content:'';position:absolute;inset:0;background:linear-gradient(to bottom,
  #FBF7F0 0%, rgba(251,247,240,.70) 14%, rgba(251,247,240,.18) 42%, rgba(251,247,240,0) 70%)}
.card.photo .mid{justify-content:flex-start;padding-top:70px;position:relative;z-index:1}
.card.photo .top{position:relative;z-index:1}
.card.hook{background:#111;color:#fff;padding:84px 76px;font-family:PretendardB,sans-serif}
.hook img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hook img.drop{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 24%)}
.hook .dim{position:absolute;inset:0;background:linear-gradient(to bottom,
  rgba(8,12,10,.86) 0%, rgba(8,12,10,.74) 32%, rgba(8,12,10,.24) 48%, rgba(8,12,10,.12) 78%, rgba(8,12,10,.62) 100%)}
.hook .in{position:relative;z-index:1;height:100%;display:flex;flex-direction:column}
.hook .mark{font-size:34px;letter-spacing:.02em;opacity:.92}
.hook h1{font-size:112px;line-height:1.24;letter-spacing:-.045em;margin-top:52px;text-shadow:0 2px 28px rgba(0,0,0,.45)}
.hook .go{margin-top:auto;font-size:34px;text-align:right;text-shadow:0 1px 4px rgba(0,0,0,.8),0 0 18px rgba(0,0,0,.8)}
`;

const N = set.total || set.pages.length;
const top = (i, first) => `<div class="top"><div class="${first ? 'label' : 'brand'}">${first ? LABEL : '티타'}</div>${N > 1 ? `<div class="no">${i} / ${N}</div>` : ''}</div>`;
const band = (left, right) => `<div class="band"><span>${left}</span><span class="next">${right}</span></div>`;
const render = {
  hook: (p) => `<div class="card hook"><img src="file://${path.join(DIR, p.photo)}" class="${p.drop ? 'drop' : ''}" style="object-position:${p.focus || '50% 50%'};top:${p.drop || 0}px"><div class="dim" style="opacity:${p.dim || 1}"></div>
    <div class="in"><div class="mark">티타</div><h1>${p.title}</h1><div class="go">${N > 1 ? '넘겨보세요 ›' : '댓글로 알려 주세요'}</div></div></div>`,
  cover: (p, i) => `<div class="card${p.photo ? ' photo' : ''}">${p.photo ? `<div class="bleed"><img src="file://${path.join(DIR, p.photo)}"></div>` : ''}${top(i, true)}
    <div class="mid"><h1>${p.title}</h1><div class="sub">${p.sub || ''}</div></div>
    ${band(BAND, N > 1 ? '넘겨보세요 ›' : (p.cta || '댓글로 알려 주세요'))}</div>`,
  scene: (p, i) => `<div class="card${i % 2 === 0 ? ' alt' : ''}">${top(i)}
    <div class="mid"><h2>${p.title}</h2><div class="box"><p>${p.body}</p></div></div>
    ${band(LABEL, '넘겨보세요 ›')}</div>`,
  turn: (p, i) => `<div class="card${i % 2 === 0 ? ' alt' : ''}">${top(i)}
    <div class="mid"><h2>${p.title}</h2><div class="box dark"><p>${p.body}</p></div></div>
    ${band(LABEL, '넘겨보세요 ›')}</div>`,
  ask: (p, i) => `<div class="card${i % 2 === 0 ? ' alt' : ''}">${top(i)}
    <div class="mid"><div class="box dark" style="margin-top:0">
      <p class="k">${p.k}</p><p class="q">${p.q}</p>${p.a ? `<p class="a">${p.a}</p>` : ''}
    </div>
    <div class="note">${p.note}</div>
    <div class="tags"><span>@titakorea</span><span>tita-app.com</span></div></div>
    ${band(BAND, '저장하기 ♡')}</div>`,
};
const pages = set.pages.map((p, i) => {
  if (!render[p.type]) { console.error(`모르는 장 종류: ${p.type}`); process.exit(1); }
  return render[p.type](p, i + 1);
});

fs.mkdirSync(DIR, { recursive: true });
for (const f of fs.readdirSync(DIR)) if (!set.coverOnly && /^card-\d+\.(jpe?g|png)$/.test(f)) fs.unlinkSync(path.join(DIR, f));
pages.forEach((html, i) => {
  const f = path.join(os.tmpdir(), `_tue_${SLUG}_${i + 1}.html`);
  const png = path.join(DIR, `card-${i + 1}.png`), jpg = png.replace(/\.png$/, '.jpg');
  fs.writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--virtual-time-budget=2500', `--screenshot=${png}`, 'file://' + f], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', png, '--out', jpg], { stdio: 'ignore' });
  fs.unlinkSync(png); fs.unlinkSync(f);
  console.log('rendered card', i + 1);
});
