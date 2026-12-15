// 구글 앱 캠페인 영상 2026-12 — 모델이 직접 말하는 15초(인스트림) + 6초(범퍼), 세로 9:16 · 가로 16:9.
//
//   node scripts/cards/gen-google-ad-video-2026-12.cjs <말하는영상.mp4> [출력폴더]
//
// 입력은 ElevenLabs(creatify-aurora-2)가 만든 말하는 영상 한 개(1080 폭 세로, 소담 내레이션 포함).
// 여기서 하는 일: 자막·칩·엔드카드를 PNG로 그려(헤드리스 크롬) ffmpeg overlay로 얹고, 9월 배경 패드를 깔고,
// 엔드카드 2초를 붙여 네 파일을 낸다. 글자는 전부 구워 넣는다 — 소리 끄고 봐도 읽히게(스토어/유튜브 공통 원칙).
// 이 ffmpeg에는 drawtext가 없어서(freetype 미포함) 글자는 전부 PNG로 그린다.
// 고운돋움은 400 하나뿐이라 두께는 -webkit-text-stroke로 얻는다 (scripts/cards/README.md).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const CLIP = process.argv[2];
if (!CLIP || !fs.existsSync(CLIP)) { console.error('말하는 영상 mp4 경로를 넣어주세요.'); process.exit(1); }
const OUT = process.argv[3] || path.join(__dirname, '../../assets/ads/google-video-2026-12');
const BED15 = process.env.BED15 || path.join(os.homedir(), 'Downloads/티타_유튜브광고/소리/bed_15s.wav');
const FONT = 'file://' + path.join(__dirname, 'fonts/GowunDodum-Regular.woff2');
// 로고: 대표가 준 원형 로고(어두운 바탕·탄색 글자). 딥그린 위에는 바탕을 뺀 투명판, 밝은 영상 위에는 원래 바탕을 둥글게 잘라 배지로.
const LOGO = 'file://' + path.join(__dirname, 'assets/tita-logo-circle.png');
const LOGO_T = 'file://' + path.join(__dirname, 'assets/tita-logo-circle-transparent.png');
// QR(대표 지시 2026-12-16): TV·컴퓨터로 보는 가로판(16:9)에만 넣는다 — 거기선 버튼을 못 누르니 폰 카메라로 찍게.
// 폰으로 보는 세로판은 링크를 바로 누를 수 있어 QR 없이 그대로. tita-app.com/download?src=yt 는 OS를 보고 스토어로 보낸다.
// segno로 만든 딥그린/크림 QR(버전 3, 37칸). 가로판은 본편 내내 왼쪽 패널 아래에 작게 + 엔드카드에 크게, 엔드카드는 찍을 시간을 주려고 길게.
const QR = 'file://' + path.join(__dirname, 'assets/qr-download-yt.png');
const FFMPEG = process.env.FFMPEG || '/opt/homebrew/bin/ffmpeg';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gad-video-'));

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

const CREAM = '#FBF7F0', SAGE = '#CBDACE', SAGE_DIM = '#9DB2A2', TERRA_LIT = '#E8A077', FOREST = '#1B3A30';

// 자막 — 소담 테이크 2의 단어 타임스탬프(ElevenLabs words[])를 문장 단위로 묶은 것. 끝은 0.25초 여유.
// 글자는 화면 아래 1/4에 둔다: 얼굴을 가리지 않고, 쇼츠 UI(아래 420px)보다 위.
const CAPTIONS = [
  { from: 0.00, to: 4.45, lines: ['용기 내 나가봤는데,', '다 어린 친구들 자리였던 적 있으시죠.'] },
  { from: 4.45, to: 6.30, lines: ['이제 또래끼리 만나요.'], big: true },
  { from: 6.30, to: 10.70, lines: ['티타는 만 45세 이상만,', '본인인증을 거쳐 들어와요.'], chip: '만 45세 이상 · 본인인증' },
  { from: 10.70, to: 13.35, lines: ['브런치, 전시, 차 한 잔.'] },
  { from: 13.35, to: 16.10, lines: ['매주 열리는 자리에서', '셋넷이 만나요.'] },
];
// 마무리 컷(모델이 "우리 티타에서 만날까요?"를 말하는 짧은 영상). TAIL=경로. 없으면 본편 → 엔드카드.
const TAIL = process.env.TAIL || null;
const END_SEC = 2.2;     // 엔드카드(마무리 컷 없을 때)
const END_SEC_TAIL = 3.2; // 마무리 컷 뒤 엔드카드: 폰이 올라오는 시간이 필요하다
const END_SEC_QR = 5.0, END_SEC_TAIL_QR = 6.0; // 가로판(QR 있음): 찍을 시간을 준다
const DIP = 0.18;         // 본편 → 마무리 컷 사이 짧은 암전
const TAIL_HOLD = 0.6;    // 마무리 컷 끝 프레임을 붙드는 시간(말 끝나고 미소)
const TAIL_CAPTION = { from: 0, to: 99, lines: ['우리 티타에서 만날까요?'], big: true };
const XFADE = 0.35;
const BUMPER_CUT = 4.45; // 범퍼 = 첫 문장 + 엔드카드 = 6.00초

// ---------- PNG 그리기 ----------
function render(html, W, H, file) {
  const f = path.join(TMP, path.basename(file) + '.html');
  fs.writeFileSync(f, html);
  execFileSync(SHELL, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', `--window-size=${W},${H}`, '--virtual-time-budget=2000',
    `--screenshot=${file}`, 'file://' + f], { stdio: 'ignore' });
  return file;
}
const base = (W, H) => `
@font-face{font-family:Gowun;font-weight:400;src:url('${FONT}') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box;font-weight:400}
html,body{width:${W}px;height:${H}px;background:transparent}
.s{position:relative;width:${W}px;height:${H}px;font-family:Gowun,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all;overflow:hidden}`;

// 자막 한 장. landscape면 왼쪽 패널(0~1152px)에, 세로면 아래쪽 중앙에.
function captionPng(c, i, landscape) {
  const W = landscape ? 1920 : 1080, H = landscape ? 1080 : 1920;
  const size = c.big ? (landscape ? 82 : 76) : (landscape ? 56 : 54);
  const pos = landscape
    ? `left:96px;top:0;bottom:0;width:980px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left`
    : `left:60px;right:60px;bottom:470px;display:flex;flex-direction:column;align-items:center;text-align:center`;
  // 세로판: 채택된 B 컷은 밝은 카페 배경이라 크림 글자가 안 읽힌다. 딥그린 글자에 크림 후광을 두른다.
  // 가로판: 왼쪽 패널이 딥그린이라 크림 글자 그대로.
  const ink = landscape ? CREAM : FOREST;
  const accent = landscape ? TERRA_LIT : '#C15A3C';
  const halo = landscape
    ? '0 2px 18px rgba(0,0,0,.45),0 0 2px rgba(0,0,0,.6)'
    : '0 0 3px rgba(251,247,240,.95),0 0 10px rgba(251,247,240,.9),0 0 22px rgba(251,247,240,.85),0 2px 28px rgba(251,247,240,.7)';
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${base(W, H)}
.box{position:absolute;${pos}}
.chip{display:inline-block;margin-bottom:${landscape ? 28 : 22}px;padding:10px 22px;border:2px solid ${accent};border-radius:999px;color:${accent};background:${landscape ? 'transparent' : 'rgba(251,247,240,.82)'};font-size:30px;letter-spacing:.02em;-webkit-text-stroke:.3px ${accent}}
.l{font-size:${size}px;line-height:1.38;color:${ink};letter-spacing:-.012em;-webkit-text-stroke:${c.big ? 1.1 : .8}px ${ink};text-shadow:${halo}${landscape ? '' : `;background:rgba(251,247,240,.9);padding:6px 26px;border-radius:16px;margin-top:8px;box-shadow:0 4px 24px rgba(27,58,48,.18)`}}
.l.b{color:${accent};-webkit-text-stroke-color:${accent}}
</style></head><body><div class="s"><div class="box">
${c.chip ? `<div class="chip">${c.chip}</div>` : ''}
${c.lines.map((t, k) => `<div class="l${c.big && k === 0 ? ' b' : ''}">${t}</div>`).join('')}
</div></div></body></html>`;
  return render(html, W, H, path.join(TMP, `cap-${landscape ? 'l' : 'v'}-${i}.png`));
}

// 본편 내내 깔리는 브랜드 표시. 가로: 왼쪽 패널 위쪽에 로고(투명판). 세로: 왼쪽, 위에서 260px(인스타 릴스·스토리의 계정 이름 띠 ~220px 아래)에 둥근 배지.
function brandPng(landscape) {
  const W = landscape ? 1920 : 1080, H = landscape ? 1080 : 1920;
  const html = landscape
    ? `<!doctype html><html><head><meta charset="utf-8"><style>${base(W, H)}
img.lg{position:absolute;left:84px;top:64px;width:250px;height:250px}
.q{position:absolute;left:96px;bottom:64px;width:236px;padding:14px 14px 10px;border-radius:22px;background:${CREAM};text-align:center}
.q img{display:block;width:208px;height:208px}
.q div{margin-top:6px;font-size:24px;color:${FOREST};-webkit-text-stroke:.4px ${FOREST};letter-spacing:-.01em}
</style></head><body><div class="s"><img class="lg" src="${LOGO_T}"><div class="q"><img src="${QR}"><div>QR로 앱 받기</div></div></div></body></html>`
    : `<!doctype html><html><head><meta charset="utf-8"><style>${base(W, H)}
img{position:absolute;left:56px;top:260px;width:150px;height:150px;border-radius:50%;box-shadow:0 4px 18px rgba(0,0,0,.25)}
</style></head><body><div class="s"><img src="${LOGO}"></div></body></html>`;
  return render(html, W, H, path.join(TMP, `brand-${landscape ? 'l' : 'v'}.png`));
}

// 엔드카드 바탕: 로고, "우리 티타에서 만날까요?", 한 줄 설명, 버튼, 푸터. 폰은 따로 그려 ffmpeg에서 올라오게 한다.
// 세로: 글은 위쪽, 폰은 아래에서 올라와 아래가 잘린 채 선다(쇼츠 UI가 덮는 아래 470px은 글 없이 폰만).
// 가로: 글은 왼쪽 패널, 폰은 오른쪽.
function endPng(landscape) {
  const W = landscape ? 1920 : 1080, H = landscape ? 1080 : 1920;
  const box = landscape
    ? `left:96px;top:0;bottom:0;width:1000px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left`
    : `left:60px;right:60px;top:250px;display:flex;flex-direction:column;align-items:center;text-align:center`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${base(W, H)}
.s{background:${FOREST}}
.box{position:absolute;${box}}
.logo{width:${landscape ? 200 : 240}px;height:${landscape ? 200 : 240}px;margin-bottom:${landscape ? 26 : 30}px}
.row{display:flex;align-items:center;gap:40px}
.q{display:inline-block;padding:${landscape ? '16px 16px 10px' : '18px 18px 12px'};border-radius:26px;background:${CREAM};text-align:center}
.q img{display:block;width:${landscape ? 250 : 320}px;height:${landscape ? 250 : 320}px}
.q div{margin-top:6px;font-size:${landscape ? 26 : 30}px;color:${FOREST};-webkit-text-stroke:.4px ${FOREST}}
.hint{font-size:${landscape ? 30 : 34}px;color:${SAGE};-webkit-text-stroke:.3px ${SAGE};margin-top:${landscape ? 0 : 22}px;line-height:1.4}
.t{font-size:${landscape ? 76 : 76}px;color:${CREAM};letter-spacing:-.01em;-webkit-text-stroke:1px ${CREAM};margin-bottom:${landscape ? 18 : 18}px;line-height:1.3}
.d{font-size:${landscape ? 40 : 42}px;color:${SAGE};-webkit-text-stroke:.4px ${SAGE};margin-bottom:${landscape ? 40 : 48}px}
.btn{padding:${landscape ? '26px 72px' : '28px 80px'};border-radius:999px;background:${TERRA_LIT};color:${FOREST};font-size:${landscape ? 46 : 48}px;-webkit-text-stroke:.8px ${FOREST}}
.f{${landscape ? 'position:absolute;left:96px;width:1000px;text-align:left;bottom:56px' : 'margin-top:40px;text-align:center'};font-size:28px;color:${SAGE_DIM};-webkit-text-stroke:.3px ${SAGE_DIM}}
</style></head><body><div class="s"><div class="box">
<img class="logo" src="${LOGO_T}">
<div class="t">우리 티타에서 만날까요?</div>
<div class="d">만 45세 이상 친구 찾기</div>
${landscape
  ? `<div class="row"><div class="q"><img src="${QR}"><div>QR로 앱 받기</div></div><div class="hint">휴대폰 카메라로<br>QR을 비추면<br>바로 받아져요</div></div>`
  : `<div class="btn">지금 받기</div>`}
${landscape ? '</div>' : ''}<div class="f">만 45세 이상 · 본인인증 · 셋넷이 함께</div>${landscape ? '' : '</div>'}</div></body></html>`;
  return render(html, W, H, path.join(TMP, `end-${landscape ? 'l' : 'v'}.png`));
}

// 폰: 티타 앱 런칭 화면(어두운 바탕에 로고만). 투명 PNG로 그려 overlay에서 y를 움직인다.
const PHONE = { l: { w: 440, h: 900 }, v: { w: 560, h: 1150 } };
function phonePng(landscape) {
  const { w, h } = PHONE[landscape ? 'l' : 'v'];
  const r = Math.round(w * 0.16), bz = Math.round(w * 0.028);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${base(w + 80, h + 80)}
.ph{position:absolute;left:40px;top:40px;width:${w}px;height:${h}px;border-radius:${r}px;background:#0C1612;border:${bz}px solid #2B2F2D;box-shadow:0 30px 70px rgba(0,0,0,.45),inset 0 0 0 2px rgba(255,255,255,.06);overflow:hidden}
.pill{position:absolute;left:50%;top:${Math.round(w*0.045)}px;transform:translateX(-50%);width:${Math.round(w*0.28)}px;height:${Math.round(w*0.075)}px;border-radius:999px;background:#000}
.logo{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:${Math.round(w*0.62)}px;height:${Math.round(w*0.62)}px}
.sub{position:absolute;left:0;right:0;top:calc(44% + ${Math.round(w*0.36)}px);text-align:center;color:#C9A882;font-size:${Math.round(w*0.052)}px;letter-spacing:.08em;-webkit-text-stroke:.3px #C9A882}
.bar{position:absolute;left:50%;bottom:${Math.round(w*0.03)}px;transform:translateX(-50%);width:${Math.round(w*0.38)}px;height:6px;border-radius:3px;background:rgba(201,168,130,.5)}
</style></head><body><div class="s"><div class="ph"><div class="pill"></div><img class="logo" src="${LOGO}"><div class="sub">만 45세 이상 친구 찾기</div><div class="bar"></div></div></div></body></html>`;
  return render(html, w + 80, h + 80, path.join(TMP, `phone-${landscape ? 'l' : 'v'}.png`));
}

// ---------- ffmpeg ----------
function run(args) { execFileSync(FFMPEG, ['-hide_banner', '-nostdin', '-loglevel', process.env.FF_DEBUG ? 'info' : 'error', '-y', ...args], { stdio: 'inherit' }); }
const dur = (f) => parseFloat(execFileSync('/opt/homebrew/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

function build({ landscape, bumper }) {
  const W = landscape ? 1920 : 1080, H = landscape ? 1080 : 1920;
  const tag = `${bumper ? 'bumper-6s' : 'instream-15s'}-${landscape ? '16x9' : '9x16'}`;
  const clipLen = bumper ? BUMPER_CUT : dur(CLIP);
  const tail = (!bumper && TAIL) ? TAIL : null;        // 범퍼에는 시간이 없어 마무리 컷을 안 넣는다
  const tailSrc = tail ? dur(tail) : 0;
  const tailLen = tail ? tailSrc + TAIL_HOLD : 0;
  // 범퍼는 딱 6.00초여야 한다(구글 범퍼 규격). 엔드카드 길이를 거기에 맞춘다.
  // xfade는 ffmpeg 9에서 끝 지점에서 멈춰 서는 일이 있어(루프 PNG 입력과 같이 쓸 때), 페이드아웃+페이드인+concat으로 잇는다.
  const endSec = bumper ? 6.0 - clipLen : (tail ? (landscape ? END_SEC_TAIL_QR : END_SEC_TAIL) : (landscape ? END_SEC_QR : END_SEC));
  const total = clipLen + tailLen + endSec;
  const caps = CAPTIONS.filter((c) => c.from < clipLen - 0.2);
  const capFiles = caps.map((c, i) => captionPng(c, i, landscape));
  const brandFile = brandPng(landscape);
  const endFile = endPng(landscape);
  const phoneFile = phonePng(landscape);
  const tailCapFile = tail ? captionPng(TAIL_CAPTION, 9, landscape) : null;

  // ffmpeg 9는 루프 PNG 입력 + overlay + concat을 한 그래프에 넣으면 끝 지점에서 멈춰 선다(여러 번 재현).
  // 그래서 세 번에 나눠 간다: (1) 본편+자막 → mp4, (2) 엔드카드 → mp4, (3) concat demuxer로 잇고 소리를 섞는다.
  const ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '24', '-g', '48', '-profile:v', 'high', '-an'];
  const T = (clipLen + 0.5).toFixed(2);
  const mainMp4 = path.join(TMP, `${tag}-main.mp4`), endMp4 = path.join(TMP, `${tag}-end.mp4`), tailMp4 = path.join(TMP, `${tag}-tail.mp4`);
  // 말하는 영상을 캔버스에 놓는 필터(본편·마무리 컷 공용).
  const place = (len) => landscape
    ? `[0:v]trim=0:${len},setpts=PTS-STARTPTS,scale=-2:1080,crop=min(iw\\,700):1080[p];color=c=${FOREST}:s=${W}x${H}:r=24:d=${len}[bg];[bg][p]overlay=x=W-w-120:y=0:shortest=1[v0]`
    : `[0:v]trim=0:${len},setpts=PTS-STARTPTS,scale=1080:-2,crop=1080:1920[v0]`;

  // (1) 말하는 영상을 캔버스에 놓고 자막을 얹는다. 세로: 1080 폭 그대로, 위아래 1920에 맞춰 자른다.
  //     가로: 오른쪽에 세워 두고(높이 1080), 왼쪽은 딥그린 패널 — 9월 가로판과 같은 배치.
  //     overlay마다 shortest=1: 본편이 끝나면 거기서 끝. (PNG 쪽이 남아 있으면 마지막 프레임을 반복한다.)
  let fc = place(clipLen);
  // 브랜드 로고는 자막들 다음 입력(인덱스 caps.length+1)이고, 본편 내내 보인다.
  fc += `;[${caps.length + 1}:v]format=rgba[br];[v0][br]overlay=0:0:shortest=1[vb]`;
  let last = 'vb';
  caps.forEach((c, i) => {
    const to = Math.min(c.to, clipLen);
    fc += `;[${i + 1}:v]format=rgba,fade=t=in:st=${c.from.toFixed(2)}:d=0.25:alpha=1,fade=t=out:st=${(to - 0.25).toFixed(2)}:d=0.25:alpha=1[c${i}];[${last}][c${i}]overlay=0:0:shortest=1:enable='between(t,${c.from.toFixed(2)},${to.toFixed(2)})'[v${i + 1}]`;
    last = `v${i + 1}`;
  });
  const outFade = tail ? DIP : XFADE;
  fc += `;[${last}]fps=24,format=yuv420p,fade=t=out:st=${(clipLen - outFade).toFixed(3)}:d=${outFade}[vout]`;
  run(['-i', CLIP, ...[...capFiles, brandFile].flatMap((f) => ['-loop', '1', '-framerate', '24', '-t', T, '-i', f]),
    '-filter_complex', fc, '-map', '[vout]', '-t', clipLen.toFixed(3), ...ENC, mainMp4]);

  // (1b) 마무리 컷: 같은 배치 + 로고 + 자막 한 줄. 암전에서 들어와 엔드카드로 페이드.
  if (tail) {
    const TT = (tailLen + 0.5).toFixed(2);
    let tf = place(tailSrc).replace('[0:v]trim', `[0:v]tpad=stop_mode=clone:stop_duration=${TAIL_HOLD},trim`).replace(`trim=0:${tailSrc}`, `trim=0:${tailLen}`).replace(`d=${tailSrc}[bg]`, `d=${tailLen}[bg]`);
    tf += `;[2:v]format=rgba[br];[v0][br]overlay=0:0:shortest=1[vb];[1:v]format=rgba,fade=t=in:st=0.15:d=0.25:alpha=1[c0];[vb][c0]overlay=0:0:shortest=1[v1]`;
    tf += `;[v1]fps=24,format=yuv420p,fade=t=in:st=0:d=${DIP},fade=t=out:st=${(tailLen - XFADE).toFixed(3)}:d=${XFADE}[vout]`;
    run(['-i', tail, '-loop', '1', '-framerate', '24', '-t', TT, '-i', tailCapFile, '-loop', '1', '-framerate', '24', '-t', TT, '-i', brandFile,
      '-filter_complex', tf, '-map', '[vout]', '-t', tailLen.toFixed(3), ...ENC, tailMp4]);
  }

  // (2) 엔드카드: 바탕 위로 폰이 아래에서 올라온다(0.7초, 감속). 범퍼는 시간이 짧아 폰을 바로 세워 둔다.
  const ph = PHONE[landscape ? 'l' : 'v'];
  const px = landscape ? 1300 : Math.round((W - (ph.w + 80)) / 2);
  const py = landscape ? 140 : 1090;         // 폰 PNG(여백 40 포함)의 최종 top. 세로는 버튼·푸터 아래
  const rise = bumper ? 0 : 420;
  const yExpr = rise ? `${py}+${rise}*pow(1-min(t/0.7\\,1)\\,2)` : `${py}`;
  run(['-loop', '1', '-framerate', '24', '-t', (endSec + 0.5).toFixed(2), '-i', endFile,
    '-loop', '1', '-framerate', '24', '-t', (endSec + 0.5).toFixed(2), '-i', phoneFile,
    '-filter_complex', `[1:v]format=rgba[p];[0:v][p]overlay=x=${px}:y='${yExpr}':shortest=1,fps=24,format=yuv420p,fade=t=in:st=0:d=${XFADE}[v]`,
    '-map', '[v]', '-t', endSec.toFixed(3), ...ENC, endMp4]);

  // (3) 잇고 소리 섞기: 영상 속 내레이션 + 배경 패드(말할 땐 -11dB쯤). 패드는 15초라 두 번 이어 엔드카드까지 깐다. 끝은 페이드.
  const list = path.join(TMP, `${tag}-list.txt`);
  fs.writeFileSync(list, `file '${mainMp4}'\n${tail ? `file '${tailMp4}'\n` : ''}file '${endMp4}'\n`);
  const voice = tail
    ? `[1:a]atrim=0:${clipLen},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=mono[m];[3:a]atrim=0:${tailLen},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=mono,apad=whole_dur=${tailLen}[t];[m][t]concat=n=2:v=0:a=1,apad=whole_dur=${total},asplit[vo1][vo2]`
    : `[1:a]atrim=0:${clipLen},asetpts=PTS-STARTPTS,apad=whole_dur=${total},asplit[vo1][vo2]`;
  const afc = `${voice};[2:a]atrim=0:${total},asetpts=PTS-STARTPTS,apad=whole_dur=${total},volume=0.22[bd];[bd][vo1]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[bdd];[bdd][vo2]amix=inputs=2:normalize=0:duration=longest,afade=t=out:st=${(total - 0.6).toFixed(2)}:d=0.6,alimiter=limit=0.95[aout]`;
  const out = path.join(OUT, `${tag}.mp4`);
  run(['-f', 'concat', '-safe', '0', '-i', list, '-i', CLIP, '-stream_loop', '1', '-i', BED15, ...(tail ? ['-i', tail] : []),
    '-filter_complex', afc, '-map', '0:v', '-map', '[aout]', '-t', total.toFixed(3),
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out]);
  console.log('rendered', path.relative(process.cwd(), out), `${total.toFixed(2)}s`);
}

fs.mkdirSync(OUT, { recursive: true });
for (const landscape of [false, true]) for (const bumper of [false, true]) {
  const tag = `${bumper ? 'bumper' : 'instream'}-${landscape ? '16x9' : '9x16'}`;
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(tag)) continue;
  build({ landscape, bumper });
}
if (process.env.KEEP_TMP) console.log('tmp', TMP); else fs.rmSync(TMP, { recursive: true, force: true });
