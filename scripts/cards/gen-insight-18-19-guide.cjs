// 블로그 카드 세 세트 — 블러시(핑크). 스타일은 관계수업 #17(gen-insight-17.cjs)의 CSS를 그대로 읽어 쓴다.
//
//   friends-guide  3장 → public/blog/friends-guide/   (4050·5060 친구 만들기 가이드)
//   insight-18     5장 → public/blog/insight-18/      (관계수업 #18 — 친구가 되기까지 200시간)
//   insight-19     4장 → public/blog/insight-19/      (관계수업 #19 — 새해 다짐, 끊기보다 해 보기)
//
// 실행: node gen-insight-18-19-guide.cjs   (scripts/cards 에서) — 헤드리스 크롬으로 바로 PNG까지 찍는다.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const src17 = fs.readFileSync(path.join(__dirname, 'gen-insight-17.cjs'), 'utf8');
const CSS = src17.slice(src17.indexOf('const CSS = `') + 'const CSS = `'.length, src17.indexOf('`;', src17.indexOf('const CSS = `')))
  .replace("url('fonts/", `url('file://${path.join(__dirname, 'fonts')}/`);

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

const ON = '#C15A3C', OFF = '#D9C7C5';
const dots = (i, total) => Array.from({ length: total }, (_, k) => `<div class="dot" style="background:${k === i ? ON : OFF}"></div>`).join('');
const BLEED = `<div class="bleed"><img src="file://${path.join(__dirname, 'photos/three-tea-noface.png')}"></div>`;
const card = (s, total, badge) => `<div class="card">${s.bleed ? BLEED : ''}<div class="top"><div class="logo"><div class="circles"><div class="c1"></div><div class="c2"></div></div><div class="tita">티타</div></div><div class="badge">${badge}</div></div><div class="mid${s.bleed ? ' up' : ''}">${s.mid}</div><div class="bot"><div>${s.src ? `<div class="src"><span>출처</span> ${s.src}</div>` : ''}<div class="foot">${s.foot}</div></div><div class="pg"><div class="num">${s.page}</div><div class="dots">${dots(s.page - 1, total)}</div></div></div></div>`;
const H = (f, ...l) => `<h3 style="font-size:${f}px">${l.map((x) => `<span class="line">${x}</span>`).join('')}</h3>`;
const SUB = (t, size = 36) => `<div class="sub" style="margin-top:46px;font-size:${size}px">${t}</div>`;
const EX = (...rows) => `<div class="ex">${rows.map((r) => `<div>${r[0] ? `<span>${r[0]}</span>` : ''}${r[1]}</div>`).join('')}</div>`;
const PAIR = (...rows) => `<div class="pair">${rows.map((r) => `<div><span>${r[0]}</span><span class="${r[2]}">${r[1]}</span></div>`).join('')}</div>`;
const CLOSE = `<div class="close"><div class="t">45세 이상 · 본인인증을 거친 분들과<br><b>결이 맞는 서넛</b>이 모여 차 한 잔 합니다.</div><div class="tags"><span>4050·5060 또래 친구</span><span>@titakorea</span></div></div>`;
const NEXT = '넘겨보세요 ›', SAVE = '저장하기 ♡';

const SRC_HALL = 'Hall (2018), Journal of Social and Personal Relationships';
const SRC_OSC = 'Oscarsson 외 (2020), PLOS ONE';

const sets = [
  {
    dir: 'friends-guide', badge: '티타 가이드',
    cards: [
      { page: 1, foot: NEXT, bleed: true,
        mid: H(58, '4050·5060,', '<span class="o">친구는 어디서?</span>') + SUB('<em>고르기 전에 볼 것, 세 가지.</em>', 35) },
      { page: 2, foot: NEXT,
        mid: H(50, '자리를 고를 땐', '<span class="o">세 가지만 보세요.</span>')
          + EX(['하나', '같은 사람을 <b>여러 번</b> 볼 수 있나'], ['둘', '<b>또래</b>가 모이나'], ['셋', '<b>소개팅</b> 목적이 섞이지 않았나']) },
      { page: 3, foot: SAVE,
        mid: H(50, '처음엔', '<span class="o">낮에, 여럿이.</span>')
          + SUB('1:1보다 서넛이 편해요.<br><em>본인인증한 또래</em>라면 더 그렇고요.', 34) + CLOSE },
    ],
  },
  {
    dir: 'insight-18', badge: '티타 인사이트 · 관계수업',
    cards: [
      { page: 1, foot: NEXT, bleed: true,
        mid: H(58, '친구가 되기까지', '<span class="o">200시간이 걸린대요.</span>') + SUB('<em>한 번에 안 친해지는 게 정상이에요.</em>', 35) },
      { page: 2, src: SRC_HALL, foot: NEXT,
        mid: H(50, '시간이 쌓여야', '<span class="o">친구가 돼요.</span>')
          + PAIR(['아는 사이 → 가벼운 친구', '약 50시간', ''], ['→ 친구', '약 90시간', ''], ['→ 가까운 친구', '200시간+', '']) },
      { page: 3, src: SRC_HALL, foot: NEXT,
        mid: H(50, '같이 일한 시간은', '<span class="o">잘 안 쳐줬어요.</span>')
          + SUB('몇백 시간을 같이 일하고도<br>‘그냥 아는 사람’이라는 답이 많았어요.<br><em>같이 쉬고 노는 시간</em>이 쌓여야 했어요.', 34) },
      { page: 4, foot: NEXT,
        mid: H(50, '그러니 첫 만남이', '<span class="o">어색한 건 당연해요.</span>')
          + SUB('두 시간 차 한 잔은<br>200시간의 1%예요.<br><em>한 번 더 보면, 그만큼 가까워져요.</em>', 34) },
      { page: 5, foot: SAVE,
        mid: H(50, '같은 자리에,', '<span class="o">여러 번.</span>')
          + SUB('친구는 잘 맞아서 되는 게 아니라<br><em>자주 봐서 되는 거래요.</em>', 34) + CLOSE },
    ],
  },
  {
    dir: 'insight-19', badge: '티타 인사이트 · 관계수업',
    cards: [
      { page: 1, foot: NEXT, bleed: true,
        mid: H(58, '새해 다짐,', '<span class="o">‘끊기’보다 ‘해 보기’.</span>') + SUB('<em>그쪽이 더 오래 갔어요.</em>', 35) },
      { page: 2, src: SRC_OSC, foot: NEXT,
        mid: H(50, '1년 뒤에도', '<span class="o">지키고 있던 사람</span>')
          + PAIR(['‘해 보기’ 다짐', '58.9%', ''], ['‘끊기·줄이기’ 다짐', '47.1%', ''])
          + SUB('스웨덴에서 1,066명을 1년 동안 따라간 연구예요.', 32) },
      { page: 3, foot: NEXT,
        mid: H(50, '말만 바꿔도', '<span class="o">다짐이 달라져요.</span>')
          + EX(['끊기', '“저녁 군것질 끊기”'], ['해 보기', '“저녁엔 <b>과일 한 접시</b>”'], ['끊기', '“집에만 있지 않기”'], ['해 보기', '“<b>수요일엔 미술관</b>”']) },
      { page: 4, foot: SAVE,
        mid: H(50, '올해 해 보고 싶은 것,', '<span class="o">하나만요.</span>')
          + SUB('혼자라서 미뤄 둔 거라면<br><em>같이 할 또래부터 찾아요.</em>', 34) + CLOSE },
    ],
  },
];

for (const set of sets) {
  const outDir = path.join(__dirname, '../../public/blog', set.dir);
  fs.mkdirSync(outDir, { recursive: true });
  for (const s of set.cards) {
    const f = path.join(os.tmpdir(), `_${set.dir}_${s.page}.html`);
    const png = path.join(outDir, `card-${s.page}.png`);
    fs.writeFileSync(f, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${card(s, set.cards.length, set.badge)}</body></html>`);
    execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1080,1350', '--virtual-time-budget=2500', `--screenshot=${png}`, 'file://' + f], { stdio: 'ignore' });
    fs.unlinkSync(f);
    console.log('rendered', path.relative(process.cwd(), png));
  }
}
