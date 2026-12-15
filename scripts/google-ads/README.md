# 구글 애즈 스크립트

Claude에서 구글 애즈 현황을 보고 앱 캠페인을 만들기 위한 Google Ads API 스크립트다.
`scripts/meta-ads/`와 같은 방식(의존성 없음, `.env.local`에서 토큰, fetch 직접 호출, 장부 파일)이고
표 출력 같은 공용 함수는 `meta-ads/lib.mjs` 것을 그대로 가져다 쓴다.

```
scripts/google-ads/
  lib.mjs          env 읽기, OAuth 액세스 토큰, REST 호출, GAQL searchStream, 시크릿 가리기, micros 환산 (개발자 토큰 불필요, 2026-09 폐지)
  auth.mjs         리프레시 토큰 받기 (한 번만. 데스크톱 OAuth 흐름)
  status.mjs       읽기 전용 현황 (계정·결제·캠페인 서빙 상태와 사유·광고·자산 승인·최근 N일 성과)
  create.mjs       스펙 JSON → 예산·캠페인·위치·언어·광고그룹·이미지 자산·앱 광고 생성 (전부 PAUSED, 한 요청)
  update-ad.mjs    기존 앱 광고의 제목·설명·이미지·영상을 스펙대로 교체 (--dry-run / --validate / --apply)
  set-goal.mjs     앱 캠페인의 입찰 목표(설치 ↔ 앱 안 행동)·최적화 전환 액션·목표 단가 변경 (--dry-run / --validate / --apply)
  - `set-budget.mjs` — 캠페인 일 예산만 바꾼다 (`--dry-run|--validate|--apply <캠페인ID> <원/일>`). 공유 예산이면 거절.
  specs/           스펙 파일들. example.json(생성)·update-2026-12.json(교체)이 기준
  ledger.json      create.mjs가 만든 개체 기록 (스크립트가 쓴다)
```

원칙은 Meta 쪽과 같다.
- **만드는 건 전부 PAUSED.** 켜는 건 구글 애즈 화면에서 눈으로 보고 직접 한다. 스크립트에는 켜는 기능이 없다.
- **토큰·시크릿은 `.env.local`에만.** 로그·장부·커밋 어디에도 안 남는다. `auth.mjs`도 파일에 쓰지 않고 화면에만 보여 준다.

지금 상황(2026-12): 광고 계정 "티타 (주)이프이프" 고객 ID 326-035-9650에 앱 캠페인
"티타_설치_안드로이드_45플러스_2609"가 ENABLED인데 최근 30일 지출·노출이 0이다.
원인은 **선결제 잔액이 ₩0이라서**다(대표가 화면에서 확인. 광고주 인증·소재 비승인 아님).
이 계정은 수동 결제(선결제, LG U+ 결제 서비스) 방식이라 9월에 넣은 14만 원을 다 쓰고 멈춘 것이다.
결제 수단은 이미 등록돼 있으니 **결제 → 요약 → 자금 추가(Add funds)** 로 충전만 하면 된다.
자동 충전(auto-reload)을 켜 두면 다시 끊기지 않는다. 잔액은 API 로 안 나오니 `status.mjs`에는 안 보인다.

## 한 번만 하는 준비 (대표가 직접, 순서대로)

**2026-09-09부터 절차가 바뀌었다.** 개발자 토큰이 폐지됐고, API 권한은 **OAuth 클라이언트를 만든 Google Cloud 프로젝트의 접근 수준**(Test → Explorer → Basic → Standard)으로 정해진다.
관리자 계정(MCC)도 필수가 아니다. 구글 애즈 관리자 계정의 "API 센터" 양식은 이제 앱 전환 추적 API 전용이라 **채우지 않는다**.
필요한 값은 네 개(클라이언트 ID·시크릿, 리프레시 토큰, 고객 ID)이고, 전부 **구글 애즈에 로그인하는 그 구글 계정**으로 한다
(광고 계정 326-035-9650이 보이는 계정. 회사용 계정을 따로 만들 필요 없다. Cloud 프로젝트·OAuth 승인을 **같은 계정**으로 해야 서로 맞물린다).

API와 별개로, **선결제 잔액 충전과 확인은 구글 애즈 화면(결제 → 요약)에서 대표가 직접** 한다.
결제 수단(LG U+ 수동 결제)은 이미 등록돼 있다. 잔액이 ₩0이면 아래를 다 해도 광고는 안 나간다. 스크립트는 결제를 건드리지 않는다.

### 1. Google Cloud 프로젝트 + Google Ads API 사용 설정

1. [console.cloud.google.com](https://console.cloud.google.com/) → 프로젝트 새로 만들기. 이름 `tita-google-ads`, 조직은 "No organization"(개인 지메일엔 조직이 없다. 그대로 둔다),
   결제 계정은 아무거나(Google Ads API 호출은 과금이 없다). 2026-12-14에 만들었다.
2. [Google Ads API 사용 설정](https://console.cloud.google.com/flows/enableapi?apiid=googleads.googleapis.com) → 프로젝트 고르고 **사용**.
   이 순간 프로젝트가 **Test 접근 수준**이 된다. Test 는 테스트 계정에만 되고 실제 계정(티타)은 아직 못 부른다.

### 2. OAuth 동의 화면 + 데스크톱 클라이언트 (`GOOGLE_ADS_CLIENT_ID`, `GOOGLE_ADS_CLIENT_SECRET`)

API 호출은 "어느 구글 계정이 허락했는지"를 OAuth로 증명한다. 그 허락을 받을 창구가 OAuth 클라이언트다.

1. **API 및 서비스 → OAuth 동의 화면** → 사용자 유형 **외부** → 앱 이름 "티타 광고 도구", 지원 이메일, 개발자 이메일만 채우고 저장.
   범위는 안 넣어도 된다(실행 때 `adwords` 범위를 요청하면 민감 범위 경고가 뜨는데, 내 계정이니 "계속"으로 지나간다).
   **테스트 사용자**에 그 구글 계정(본인 주소)을 추가한다.
   - 앱이 **테스트** 상태면 리프레시 토큰이 **7일마다 만료**된다. 매주 `auth.mjs`를 다시 돌리기 귀찮으면 동의 화면에서 **앱 게시**(프로덕션)로 바꾼다.
     내부용이라 검증 없이도 "확인되지 않은 앱" 경고만 뜨고 동작한다.
2. **API 및 서비스 → 사용자 인증 정보 → + 사용자 인증 정보 만들기 → OAuth 클라이언트 ID** → 애플리케이션 유형 **데스크톱 앱** → 이름 아무거나 → 만들기.
   나오는 클라이언트 ID(`...apps.googleusercontent.com`)와 클라이언트 보안 비밀을 `.env.local`에.

   ```
   GOOGLE_ADS_CLIENT_ID=1234567890-xxxx.apps.googleusercontent.com
   GOOGLE_ADS_CLIENT_SECRET=GOCSPX-xxxx
   ```

### 3. 접근 수준 올리기: Test → Explorer (→ Basic)

실제 계정을 부르려면 **같은 Cloud 프로젝트**의 접근 수준이 Explorer 이상이어야 한다.

1. [Google Ads API 개요 페이지](https://console.cloud.google.com/google/ads-apis/overview) → 위에서 `tita-google-ads` 프로젝트 선택.
2. **Upgrade access level** 펼치기 → Next access level 이 **Explorer** 인지 보고 → **Apply for access**.
   용도를 물으면 "자사 광고 계정 1개의 현황 조회와 캠페인 생성 자동화, 내부 도구, 서드파티 아님". 대부분 자동 심사로 금방 된다.
3. Explorer 면 실제 계정에 **하루 2,880 작업**까지 된다. 이 스크립트 용도(하루 몇 번 `status.mjs`, 가끔 `create.mjs`)엔 충분하다.
4. 더 올리고 싶으면 같은 자리에서 **Basic**(하루 15,000 작업) 신청. 단 Basic 부터는 **Cloud 프로젝트 브랜드 인증**이 선행 조건이다
   (개요 페이지에 brand verification 경고가 있으면 그것부터). 인증 뒤 신청은 보통 몇 분 안에 자동 승인. 급하지 않으니 Explorer 로 시작한다.

접근 수준은 프로젝트에 붙는다. 다른 프로젝트에서 OAuth 클라이언트를 새로 만들면 다시 Test 부터다. 그래서 클라이언트는 이 프로젝트 하나에서만 만든다.
접근 수준 화면이 안 보이면 그 계정이 프로젝트의 **소유자/편집자**인지 [IAM](https://console.cloud.google.com/iam-admin/iam)에서 확인.

### 4. 리프레시 토큰 받기 (`GOOGLE_ADS_REFRESH_TOKEN`)

```bash
node scripts/google-ads/auth.mjs
```

동의 URL이 찍힌다. 브라우저에서 열고 **구글 애즈에 로그인하는 그 계정**으로 승인하면 브라우저가 `http://localhost:포트`로 돌아오고
스크립트가 코드를 받아 리프레시 토큰을 화면에 보여 준다. 그 값을 `.env.local`에 넣는다. 스크립트는 파일을 건드리지 않는다.

브라우저가 돌아오는 걸 받을 수 없는 환경이면 `--paste`: 승인 뒤 브라우저 주소창의 주소(`http://localhost/?code=...`)를 통째로 복사해 붙여넣으면 된다.
"refresh_token이 없다"고 나오면 [myaccount.google.com/permissions](https://myaccount.google.com/permissions)에서 "티타 광고 도구" 접근을 지운 뒤 다시.

### 5. 고객 ID (`GOOGLE_ADS_CUSTOMER_ID`)

광고 계정 고객 ID. 구글 애즈 화면 오른쪽 위에 보이는 `326-035-9650`. 하이픈 있어도 되고 없어도 된다.

```
GOOGLE_ADS_CUSTOMER_ID=326-035-9650
```

관리자 계정(MCC)은 이제 필수가 아니다. 2026-12-14에 **Tita admin, 185-623-5500** 을 만들어 두긴 했는데, 광고 계정에 직접 로그인되는 계정이면
`GOOGLE_ADS_LOGIN_CUSTOMER_ID` 없이도 된다. `USER_PERMISSION_DENIED` 가 나면 그때 관리자 계정에 광고 계정을 연결(계정 → + → 기존 계정 연결 → 326-035-9650)하고
`GOOGLE_ADS_LOGIN_CUSTOMER_ID=185-623-5500` 을 넣는다.
고객 ID를 모르면 `node scripts/google-ads/status.mjs --accounts`가 로그인 계정이 볼 수 있는 ID를 전부 보여 준다.

`.env.example`에 키 이름이 있다. 값은 전부 `.env.local`에만. `GOOGLE_ADS_DEVELOPER_TOKEN` 은 폐지됐으니 안 넣어도 된다.

## 쓰는 법

### 현황 보기 (읽기 전용)

```bash
node scripts/google-ads/status.mjs
```

```bash
node scripts/google-ads/status.mjs --days 7
```

```bash
node scripts/google-ads/status.mjs --level asset
```

차례로 나온다.
- 계정: 이름·상태·통화·시간대. 상태가 `SUSPENDED`면 그게 답이다.
- 결제: `billing_setup` 상태. 없거나 `APPROVED`가 아니면 광고가 안 나간다.
- 캠페인 표 + 캠페인마다 **`primary_status`와 `primary_status_reasons`** 한 줄. 켜져 있는데 지출 0인 이유가 보통 여기 적혀 있다.
  예: `BIDDING_STRATEGY_LIMITED`(타깃 CPA가 낮거나 예산 부족), `HAS_ADS_DISAPPROVED`, `BILLING_PENDING`, `APP_NOT_RELEASED`, `CUSTOMER_SUSPENDED`.
  영문 코드 뒤에 한국어 뜻을 괄호로 붙여 준다.
- 위치·언어 타깃, 광고그룹 표(서빙 상태·사유), 광고 표(승인·검토 상태·광고 강도) + 앱 광고면 제목·설명 전부와 정책 항목.
- 자산별(제목·설명·이미지 하나하나) 승인·검토 상태와 성과 라벨(`ad_group_ad_asset_view`).
- 최근 N일 성과: 지출·노출·클릭·CTR·전환·전환당 비용·모든 전환. `--level campaign | ad_group | asset`. 전환이 있으면 전환 액션별 분해도.
- 마지막에 **진단**: 위에서 걸린 것들을 모아 준다. 아무것도 안 걸렸는데 노출 0이면 **광고주 인증**(구글 애즈 → 결제 → 광고주 인증)을
  의심할 것. 인증 상태는 API로 안 나온다.

`--all`을 주면 삭제(REMOVED)된 것도 나온다. `--query "SELECT ... FROM ..."`로 GAQL을 직접 던질 수도 있다.
토큰이 없으면 무엇을 넣을지 한 줄 안내하고 끝난다.

### 캠페인 만들기

먼저 드라이런으로 보낼 요청을 본다. 토큰 없이도 된다.

```bash
node scripts/google-ads/create.mjs --dry-run scripts/google-ads/specs/example.json
```

토큰이 있으면 구글에 검증만 시켜 볼 수 있다(`validateOnly`. 만들지 않는다).

```bash
node scripts/google-ads/create.mjs --validate scripts/google-ads/specs/example.json
```

괜찮으면 실제로 만든다. 예산 → 캠페인 → 위치·언어 → 광고그룹 → 이미지 자산 → 앱 광고를 **한 요청**으로 보내서,
하나라도 틀리면 아무것도 안 만들어진다(Meta처럼 중간에 끊겨 `--resume`할 일이 없다). 전부 PAUSED.

```bash
node scripts/google-ads/create.mjs scripts/google-ads/specs/example.json
```

만들어진 리소스명은 `scripts/google-ads/ledger.json`에 적힌다. 끝나면 구글 애즈 링크를 찍어 주니 거기서
예산·타깃 CPA·소재 미리보기·정책 검토를 확인하고 직접 켠다. 앱 광고는 켠 뒤 소재 검토에 하루쯤 걸릴 수 있다.

### 돌고 있는 광고의 소재 바꾸기

새 캠페인을 만들면 학습이 처음부터라, 소재만 바꿀 땐 같은 광고를 고치는 게 낫다. `update-ad.mjs`가 그 일을 한다.
스펙에 적은 제목·설명·이미지·영상 목록이 **최종 목록**이 된다(안 적은 기존 자산은 광고에서 빠진다).
`"asset:기존자산ID"`는 그대로 두는 것, 파일 경로나 유튜브 영상 ID는 새로 올리는 것. 자산 ID는 `status.mjs`의 광고 자산 표에 있다.

```bash
node scripts/google-ads/update-ad.mjs --validate scripts/google-ads/specs/update-2026-12.json
```

지금 광고와 비교해 무엇이 빠지고 들어가는지 보여 주고 구글에 검증만 시킨다. 괜찮으면 `--apply`. 광고가 켜져 있으면 바로 바뀌고,
새 자산은 정책 검토(보통 하루 안)를 거친다. 바꾼 내용은 `ledger.json`에 `type: "update_ad"`로 남는다.

2026-12 교체안(`specs/update-2026-12.json`): 9월 자산 성과를 보고 노출이 거의 없던 "매주 이런 자리" 이미지 3장을 사진 깔린
"이제 또래끼리 만나요" 3장(`assets/ads/google-2026-12/`, `scripts/cards/gen-google-ads-2026-12.cjs`로 렌더)으로, 제목 2개를 바꿨다.

2026-12-15 영상 추가안(`specs/update-2026-12-video.json`): 모델이 직접 말하는 영상 4개(15초 세로·가로, 6초 범퍼 세로·가로)를
티타 채널에 일부공개로 올리고 그 ID를 더했다. 9월 영상 4개는 그대로. 12-14에 올린 D세트 이미지 3장은 이제 `asset:` ID로 적는다
(경로로 다시 적으면 같은 그림이 또 올라간다). 기획·영상 ID 표는 `assets/ads/google-video-2026-12/PLAN.md`.

## 전환 목표를 설치에서 본인인증 완료로 (2026-12-16)

12-15 하루 돌린 결과 설치 19건(설치당 1,078원)이 났는데, 앱 쪽 가입·인증과 날짜로 맞춰 보니 인증 회원은 거의 늘지 않았다
(그날 인증한 5명은 유입경로를 전부 인스타·기타로 답했다). 설치만 사면 45세 미만이 깔고 인증에서 걸러지는 돈이 되므로,
캠페인이 최적화할 전환을 **앱 안 `verification_completed`(본인인증 완료)**로 바꿨다. `set-goal.mjs`가 그 일을 한다.

순서는 이렇다. 파이어베이스에서 들어오는 전환 액션은 API로 못 만든다(`CREATION_NOT_SUPPORTED`). 대신
1. GA4(속성 bloomagain-korea) 관리 → 이벤트에서 `verification_completed`에 별표(주요 이벤트)를 켠다. 몇 분 안에 구글 애즈에
   전환 액션으로 자동 들어오는데 상태가 HIDDEN이다.
2. `specs/goal-2026-12.json`으로 그 액션을 ENABLED·SIGNUP으로 올리고, 캠페인 24240947416의 입찰 목표를
   `OPTIMIZE_IN_APP_CONVERSIONS_TARGET_CONVERSION_COST`, 최적화 전환을 그 액션 하나, 목표 단가를 5,000원으로 바꿨다.

```bash
node scripts/google-ads/set-goal.mjs --validate scripts/google-ads/specs/goal-2026-12.json
```

목표 단가 5,000원은 설치 1,078원 × (설치 3건당 가입 1, 가입 2명당 인증 1)에서 잡은 출발값이다. 일 예산 1만 원은 안 건드렸는데,
구글은 앱 캠페인에 목표 단가의 10배(5만 원)를 권하고 모자라면 노출을 아낀다. 예산은 대표가 화면에서 정한다.
바꾼 뒤 학습이 다시 시작되니 1~2주는 성과를 판단하지 않는다. `onboarding_completed`(인증 뒤 약관 동의까지)도 이미 전환 액션으로
들어와 있어, 인증 전환이 너무 적으면 둘을 같이 넣는 선택지가 있다. 기록은 `ledger.json`의 `type: "set_goal"`.

같은 날 한 번 더 바꿨다(`specs/goal-2026-12-tcpi.json`). 인증 단가 5,000원이 비싸다는 대표 판단으로, 최적화 전환은 그대로
`verification_completed`에 두되 입찰 목표를 `OPTIMIZE_IN_APP_CONVERSIONS_TARGET_INSTALL_COST`, 목표 단가를 **설치 1건 1,500원**으로.
구글이 인증 신호로 보여줄 사람을 고르고 값은 설치 기준으로 매기는 조합이라, 전환이 적은 작은 캠페인에 구글이 권하는 방식이다.
참고 통념치: 한국 비게임 앱 설치 1,000~3,000원, 회원가입 5,000~15,000원, 실명인증까지 15,000~40,000원. 인증 전환이 쌓이기 전까지는
설치 캠페인과 비슷하게 움직이니, 1~2주 뒤 인증 단가를 보고 다시 정한다.

### 스펙 파일 쓰는 법

`specs/example.json`을 복사해서 이름·문구·이미지를 바꾸는 게 제일 빠르다.

| 키 | 뜻 | 메모 |
|---|---|---|
| `currency` | 계정 통화 | **필수**. 계정과 다르면 중단. 티타 계정은 KRW일 것이다(첫 `status.mjs`에서 확인) |
| `campaign.name` | 캠페인 이름 | |
| `campaign.daily_budget` | 일 예산, **통화 단위 그대로** | 8000이면 8,000원. 스크립트가 micros(×1,000,000)로 바꾼다 |
| `campaign.target_cpa` | 설치당 목표 비용, 통화 단위 | `goal`이 `..._TARGET_INSTALL_COST`면 필수 |
| `campaign.app_id` | Play 패키지명 | `com.bloomagain.bloomagain` |
| `campaign.app_store` | `GOOGLE_APP_STORE` / `APPLE_APP_STORE` | iOS는 2026-08 인증률 문제로 중단 상태라 안드로이드만 |
| `campaign.goal` | 입찰 목표 | 기본 `OPTIMIZE_INSTALLS_TARGET_INSTALL_COST`(설치 수, 목표 비용 있음). `OPTIMIZE_INSTALLS_WITHOUT_TARGET_INSTALL_COST`면 `target_cpa` 없이 예산 안에서 최대 설치 |
| `campaign.locations` | 위치 | 국가 코드(`KR`) 또는 geoTargetConstant 숫자. 기본 `["KR"]` |
| `campaign.languages` | 언어 | `ko` 등 또는 languageConstant 숫자. 기본 `["ko"]` |
| `campaign.start_date` / `end_date` | 선택 | `YYYY-MM-DD` |
| `ad_group.name` | 광고그룹 이름 | 앱 캠페인은 광고그룹 하나에 광고 하나가 보통이다 |
| `ad.headlines` | 제목 2~5개 | 각 **30자** 이내 |
| `ad.descriptions` | 설명 1~5개 | 각 **90자** 이내 |
| `ad.images` | 이미지 0~20개 | 레포 안 파일 경로 또는 https URL. 올려서 자산으로 만든다. 1200×628(가로)·1200×1200(정사각)·1200×1500(세로) 권장, 최소 200×200 |
| `ad.youtube_videos` | 유튜브 영상 ID 0~20개 | 티타 채널에 올린 영상이어야 한다 |

- **앱 캠페인은 연령·성별·관심사 타깃을 못 건다.** 위치·언어뿐이다. 구글이 스토어 정보와 소재를 보고 알아서 사람을 찾기 때문에
  "만 45세 이상"은 제목·설명에 직접 써서 거른다. 스펙에 `age_min`·`genders` 같은 키를 넣으면 스크립트가 막는다.
- 문구는 이모지 없이, 또래 모임 톤. 소개팅으로 읽히는 말은 쓰지 않는다. 이모지가 있으면 스크립트가 막는다.
- 구글은 앱 설치 캠페인에 **일 예산을 타깃 CPA의 10배 이상** 두라고 한다. 모자라면 "입찰 전략 제한"으로 노출이 거의 안 난다.
  예시(8,000원 / 3,500원)는 Meta 통합 세트 일 $6 수준에 맞춘 거라 경고가 뜬다. 처음엔 이대로 두고 노출이 안 나면 예산을 올리거나 tCPA를 내린다.
  지금 지출 0인 캠페인도 이 이유일 수 있다. `status.mjs`의 사유에 `BIDDING_STRATEGY_LIMITED`가 보이면 그것이다.
- 켠 뒤 **학습 기간**(보통 1~2주, 설치 50건쯤)엔 노출이 들쑥날쑥하다. 그동안 예산·tCPA를 자주 만지면 학습이 다시 시작된다.
- 영상 없이 이미지만으로도 만들어진다. 구글이 스토어 스크린샷·아이콘을 자동으로 소재에 섞는다(끌 수 없다).

## 자주 막히는 데

- `CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION` (v24 이하는 `ACTION_NOT_PERMITTED`) — Cloud 프로젝트 접근 수준이 아직 Test 다. 개요 페이지에서 Explorer 신청 (3번).
- `DEVELOPER_TOKEN_PROHIBITED` / 토큰 관련 오류 — 구식 개발자 토큰이 걸린다. `.env.local`에서 `GOOGLE_ADS_DEVELOPER_TOKEN` 을 지운다.
- 접근 수준을 올렸는데도 막힌다 — OAuth 클라이언트가 **그 프로젝트** 것인지 확인. 접근 수준은 클라이언트를 만든 프로젝트에 붙는다.
- `NOT_ADS_USER` — 승인한 구글 계정이 구글 애즈 사용자가 아니다. 다른 구글 계정으로 승인했을 가능성. `auth.mjs`를 구글 애즈에 로그인하는 그 계정으로 다시.
- `USER_PERMISSION_DENIED` — 그 계정이 고객 ID에 권한이 없거나, 관리자 계정을 거쳐야 한다. `GOOGLE_ADS_LOGIN_CUSTOMER_ID`에 MCC 고객 ID.
- `invalid_grant` — 리프레시 토큰 만료·철회. OAuth 앱이 "테스트" 상태면 7일마다 만료된다(3번 3항). `auth.mjs` 다시, 또는 앱 게시.
- 결제가 `APPROVED`인데 노출 0 — 선결제 계정은 잔액이 ₩0이면 그렇다. 잔액은 API에 없다. 화면 결제 → 요약에서 충전.
- `CUSTOMER_NOT_ENABLED` / 계정 상태 `SUSPENDED` — 결제·정책·광고주 인증 문제. 구글 애즈 화면 상단 알림과 메일 확인. API로는 더 못 본다.
- `queryError` 류 — GAQL 필드가 API 버전과 안 맞는다. 기본 `v26`(2026-10 출시, 2027-10쯤 종료). `GOOGLE_ADS_API_VERSION=v27`처럼 올려 본다.
  버전·종료일은 [sunset dates](https://developers.google.com/google-ads/api/docs/sunset-dates).
- 이미지 거절(`IMAGE_... ` 오류) — 크기·비율·용량(5MB). 1200×1200 JPEG이 제일 무난.
- Windsor.ai 커넥터는 읽기만 되고 무료 플랜이라 최근 30일만 보인다. 서빙 상태 사유·승인 상태는 거기 안 나오니 이 스크립트로 본다.

## 일 예산 10,000 → 15,000원 (2026-12-16)

12-15 하루치를 보니 아침 7시에 시작해 오후 2시에 예산이 바닥났고 그 뒤로 노출이 없었다. 예산이 병목이라 효율이 아니라 양이 잘리는 상태.
본인인증 완료로 최적화하려면 그 신호가 주당 10건쯤은 쌓여야 학습이 되는데, 하루 설치 7건으론 모자란다. 그래서 `set-budget.mjs --apply 24240947416 15000`.
목표 단가 1,500원의 10배라 진단 경고도 사라진다. 하루 최대 30,000원, 한 달 최대 약 456,000원. 2주 뒤 인증 전환 수를 보고 다시 정한다.

학습 중에는 소재·목표·단가를 또 건드리지 않는다 — 바꿀 때마다 학습이 처음부터다. 확인할 것: `status.mjs` 전환 액션별 표에 verification_completed 줄이 생기는지, 하루 지출이 15,000원 근처까지 가는지.
