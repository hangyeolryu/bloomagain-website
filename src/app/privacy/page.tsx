import type { Metadata } from "next";

// 정규 URL만 선언한다. title/description은 루트 레이아웃 것을 그대로 상속.
// 이게 없으면 Google이 "사용자가 선택한 표준 없음"으로 색인에서 제외한다.
// trailingSlash: true 라 끝 슬래시까지 적어야 301을 가리키지 않는다.
export const metadata: Metadata = {
  alternates: { canonical: "/privacy/" },
};

import LegalLayout from "../_components/legal/LegalLayout";

const TOC = [
  { id: "summary", label: "수집 데이터·이용 목적 요약" },
  { id: "section-1", label: "제1조 (목적)" },
  { id: "section-2", label: "제2조 (수집 및 이용 목적)" },
  { id: "section-3", label: "제3조 (처리하는 항목)" },
  { id: "section-4", label: "제4조 (처리 및 보유 기간)" },
  { id: "section-5", label: "제5조 (제3자 제공)" },
  { id: "section-5-2", label: "제5조의2 (광고·분석 쿠키·픽셀)" },
  { id: "section-5-3", label: "제5조의3 (앱의 설치·광고 성과 측정)" },
  { id: "section-5-4", label: "제5조의4 (여권 본인인증과 국외 이전)" },
  { id: "section-5-5", label: "제5조의5 (회원 간 공개 — 안부 나누기)" },
  { id: "section-5-6", label: "제5조의6 (앱 안 광고 — Google AdMob)" },
  { id: "section-6", label: "제6조 (연구 목적 활용 동의)" },
  { id: "section-7", label: "제7조 (마음 건강 문항과 후속)" },
  { id: "section-8", label: "제8조 (이용자의 권리)" },
  { id: "section-9", label: "제9조 (안전성 확보 조치)" },
  { id: "section-10", label: "제10조 (개인정보 보호책임자)" },
  { id: "section-11", label: "제11조 (변경)" },
  { id: "consent-matrix", label: "부칙 — 동의 매트릭스" },
  { id: "technical", label: "부칙 — 기술적 세부사항" },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      activeKey="privacy"
      title="개인정보 처리방침"
      subtitle="다시 봄 (Tita Korea)"
      versionTag="v2.10"
      effectiveDate="2026년 12월 21일"
      lastUpdated="2026년 12월 21일"
      toc={TOC}
    >
      <section id="summary" className="bg-slate-50 border border-slate-200 rounded-lg p-6 -mt-2 mb-10">
        <h2 className="!mt-0">수집 데이터·이용 목적 요약</h2>
        <p>본 앱이 수집하는 데이터, 수집 경로, 그리고 모든 이용 목적을 한눈에 정리합니다.</p>

        <h3>1. 수집하는 데이터</h3>
        <ul>
          <li><strong>프로필 데이터</strong>: 이름, 생년월일, 성별, 이메일, 휴대폰 번호, 본인인증값(CI/DI), 프로필 사진, 관심사, 지역, 자기소개, 접근성 설정 등</li>
          <li><strong>채팅·메시지 데이터</strong>: 대화 메시지 내용(스캠 분석·안전 보호 및 서비스 품질 개선 목적, 권한 있는 운영자 열람 가능 — 접근 기록됨)</li>
          <li><strong>안전·이용 데이터</strong>: 서비스 이용 기록, 접속 로그, 기기 정보, 신뢰도·위험 점수, 안전 이벤트 이력, FCM 토큰</li>
          <li><strong>안녕감 측정 데이터</strong> (선택 동의): 외로움·웰빙·우울 등 표준 척도 응답 및 자체 일일 질문 응답</li>
          <li><strong>친구 초대 기록</strong> (초대 기능 사용 시): 초대 코드, 초대한 회원과 초대받은 회원의 연결 기록, 초대로 가입한 인원 수 — 제2조 참조</li>
          <li><strong>기관 PoC 식별자</strong> (해당 시): 가입 기관(50플러스재단 캠퍼스, 노인복지관 등) 코드</li>
        </ul>

        <h3>2. 수집 방법</h3>
        <ul>
          <li><strong>앱 내 입력</strong>: 회원가입, 프로필 작성, 설정, 메시지 전송, 설문 응답</li>
          <li><strong>백엔드 API</strong>: 앱-서버 간 통신을 통해 전송·저장되는 프로필, 메시지, 이용 기록, 설문 응답</li>
          <li><strong>Google Cloud Functions</strong>: 임베딩 생성, 스캠 분석, 설문 점수 계산</li>
          <li><strong>자동 수집</strong>: 행동 데이터(터치·응답 latency·접근성 사용 패턴)</li>
        </ul>

        <h3>3. 모든 이용 목적</h3>
        <ul>
          <li><strong>매칭·추천</strong>: 프로필 + 일일 질문 태그 기반 임베딩 및 유사도 기반 인연·모임 추천</li>
          <li><strong>안전·스캠 감지</strong>: 메시지 분석을 통한 위험 대화 자동 차단, 위험 점수 산정</li>
          <li><strong>서비스 제공</strong>: 회원 관리, 푸시 알림, 접근성 설정 적용, 본인인증 및 부정 이용 방지</li>
          <li><strong>사용자 안녕감 측정</strong> (선택 동의): 본인 외로움·웰빙 변화 대시보드 제공</li>
          <li><strong>연구·통계 활용</strong> (선택 동의): 익명 집계 데이터의 학술 publish 및 정책 연구</li>
          <li><strong>기관 PoC 보고</strong> (선택 동의): 가입 기관에 익명 집계 결과 보고</li>
          <li>별도의 광고용 목적으로 개인을 식별 가능한 형태의 분석을 수행하지 않습니다. (마케팅 웹사이트 tita-app.com은 광고 성과 측정을 위해 개인을 식별하지 않는 쿠키·픽셀을 사용합니다 — 제5조의2 참조. 앱은 설치·가입 등 성과 측정을 위해 광고 식별자를 사용할 수 있으며, 그 범위와 거부 방법은 제5조의3에서 따로 정합니다. 무료 회원의 홈 화면 하단에는 Google AdMob 배너 광고가 보이며, 이때 광고 SDK가 처리하는 정보와 거부 방법은 제5조의6에서 정합니다.)</li>
        </ul>
      </section>

      <section id="section-1">
        <h2>제1조 (목적)</h2>
        <p>
          &lsquo;다시 봄&rsquo;(이하 &lsquo;회사&rsquo;)은 이용자의 개인정보를 보호하고 이와 관련한
          고충을 신속하고 원활하게 처리할 수 있도록 다음과 같은 개인정보 처리방침을 수립·공개합니다.
          본 처리방침은 개인정보보호법(PIPA), 정보통신망법, 기관생명윤리위원회(IRB) 가이드라인을 준수합니다.
        </p>
      </section>

      <section id="section-2">
        <h2>제2조 (개인정보의 수집 및 이용 목적)</h2>
        <p>
          회사는 다음의 목적을 위하여 최소한의 개인정보를 처리합니다. 각 목적에 대해 별도의 동의를 받으며,
          이용자는 일부 목적에 대해 동의를 거부하실 수 있고 거부 시에도 일반 서비스 이용은 가능합니다(필수 항목 제외).
        </p>
        <ol>
          <li>
            <strong>회원 가입 및 관리 (필수)</strong>: 본인 확인, 서비스 이용 의사 확인, 회원자격 유지·관리, 부정 이용 방지, CI/DI 기반 블랙리스트 확인.
          </li>
          <li>
            <strong>AI 기반 인연 추천 (필수)</strong>: Google Cloud Vertex AI text-embedding-005(또는 동일 세대 모델)을 활용한 사용자 프로필 임베딩 벡터(768차원) 생성 및 코사인 유사도 기반 매칭. 임베딩 벡터는 30일간 캐시되어 성능 최적화. 단, 추천 결과의 정확성이나 성공률을 보장하지 않습니다.
          </li>
          <li>
            <strong>접근성 최적화 (필수)</strong>: 사용자의 시력 수준 5단계(정상/경미/중등도/중증/심각), 오타율, 응답 latency 등 행동 데이터를 활용한 UI 자동 조정(글자 크기 14-24px, 대비 1.0-2.5, 버튼 간격 8-24px). 기본 설정은 중증 시력 기준.
          </li>
          <li>
            <strong>서비스 안전 및 보안 (필수)</strong>:
            <ul>
              <li>Google Cloud Vertex AI Gemini 모델을 활용한 실시간 메시지 분석 및 위험 대화 자동 차단</li>
              <li>4단계 안전 시스템 (특허 출원 PA260003): CI 인증 → AI 위험 점수 → 적응형 UI → 멤버 상호 보호</li>
              <li>로맨스 스캠·피싱 패턴 감지 및 차단 시도</li>
              <li>사용자 위험 점수 누적 및 관리자 검토 후 제재 가능</li>
              <li><strong>운영자 대화 열람</strong>: 안전 보호(신고·위험 대응) 및 서비스 품질 개선(예: 모임 대화가 원활히 이어지는지 점검)을 위해, 회사의 권한 있는 운영자가 대화 내용을 열람할 수 있습니다. 모든 열람은 열람자·시각·대상 대화방이 감사 로그로 기록되며, 접근 권한은 최소한의 인원으로 제한됩니다.</li>
              <li><strong>중요:</strong> 모든 사기를 감지하거나 차단할 수 있음을 보장하지 않습니다.</li>
            </ul>
          </li>
          <li>
            <strong>사용자 안녕감 측정 및 개선 (선택)</strong>: 우울·삶 만족도 등 정량 측정 도구를 통한 사용자 변화 추적 및 본인 대시보드 제공. 현재 사용 도구는 모두 public domain입니다. 우울 선별 점수에 따라 달라지는 안내와 운영자 후속은 제7조에 따릅니다.
            <ul>
              <li><strong>PHQ-2</strong> (Patient Health Questionnaire 2-item, public domain)</li>
              <li><strong>Cantril Ladder</strong> (public domain, Mini Pulse 격주 측정)</li>
              <li>티타 자체 설계 일일 질문 (성향·취향·정서 우회 측정)</li>
            </ul>
            <p className="mt-2 text-base text-gray-600">
              추가 도구(LSIS-6, UCLA Loneliness Scale, WHO-5, SWLS 등)는 권리자 사용 허가 절차가 완료되는 시점에 본 처리방침을 개정하여 안내한 후 도입할 예정입니다.
            </p>
          </li>
          <li>
            <strong>연구 및 통계 활용 (선택)</strong>: 익명화된 집계 데이터를 활용한 학술 논문 publish, 국립정신건강센터·보건복지부 등 공공 기관과의 정책 연구 협력, 한국 시니어 세대 디지털·정서·사회 연결 종단 데이터셋 구축. 개인 식별 정보는 학술 publish에 포함되지 않습니다.
          </li>
          <li>
            <strong>기관 협력 PoC 데이터 공유 (선택)</strong>: 본인이 특정 기관(예: 50플러스재단 캠퍼스, 노인복지관)을 통해 가입한 경우에 한해, 익명화·집계된 결과(전체 인원 수, 평균 변화, 양성률 등)를 해당 기관에 보고. <strong>개별 사용자 식별 정보는 절대 공유하지 않습니다.</strong>
          </li>
          <li>
            <strong>문의 접수 및 응대</strong>: 이용자가 웹사이트(tita-app.com) 문의 폼 또는 앱 내 문의 채널을 통해 남긴 문의에 회신하기 위한 목적. 회신 완료 후에는 보관하지 않습니다.
          </li>
        </ol>
      </section>

      <section id="section-3">
        <h2>제3조 (처리하는 개인정보의 항목)</h2>
        <p>회사는 서비스 제공을 위해 아래와 같은 개인정보 항목을 수집할 수 있습니다.</p>
        <ol>
          <li><strong>필수항목</strong>: 이름, 생년월일, 성별, 이메일 주소, 휴대폰 번호, 본인인증값(CI/DI), 사용자 ID, 카카오 ID(소셜 로그인 시)</li>
          <li>
            <strong>선택항목</strong>:
            <ul>
              <li>프로필 사진, 관심사, 지역(시·군·구 수준), 자기소개</li>
              <li>시각적 접근성 설정값(시력 수준, 글자 크기, 대비 레벨, 버튼 간격)</li>
              <li>음성 안내 설정, 간소화 모드 설정, 자동 재생 설정</li>
              <li>동거 형태, 최종 학력, 직업 상태, 자가 보고 건강 상태 (Baseline survey)</li>
              <li><strong>민감 정보</strong>(만성질환 유무 등, 그리고 제7조의 우울 선별 문항 답과 점수)는 별도 동의 후에만 수집</li>
            </ul>
          </li>
          <li>
            <strong>문의 시 수집 항목</strong>: 회신받으실 이메일 주소 또는 휴대폰 번호, 문의 내용, 성함(선택). 가입하지 않은 이용자도 웹사이트 문의 폼을 이용할 수 있으며, 이때 수집되는 항목은 위 항목에 한합니다. <strong>문의 응대 외의 목적(마케팅 발송 등)으로 사용하지 않습니다.</strong>
          </li>
          <li>
            <strong>자리 신청 시 수집 항목</strong>(웹사이트 tita-app.com/jari, 가입 없이 이용 가능): 부르고 싶은 호칭, 휴대폰 번호, 연령대, 고른 자리(또는 가까운 동네). 신청하신 자리의 장소·시간·인원을 문자로 안내하고 변경 사항을 알리기 위한 목적에만 사용하며, <strong>그 밖의 목적(마케팅 발송 등)으로 사용하지 않습니다.</strong>
          </li>
          <li>
            <strong>친구 초대 시 처리 항목</strong>(앱 마이페이지 &lsquo;친구에게 티타 알려주기&rsquo;): 초대하는 회원에게 발급하는 초대 코드, 그 코드가 담긴 링크로 가입해 본인인증을 마친 회원과 초대한 회원의 연결 기록(초대한 회원·초대받은 회원·연결 시각·코드가 전달된 경로), 초대로 가입한 인원 수. 초대받은 분의 가입을 초대한 분께 알리고 인원 수를 보여 드리기 위한 목적에만 사용하며, <strong>초대한 분께 초대받은 분의 이름이나 프로필은 알리지 않습니다.</strong> 초대 링크와 앱 설치 경로에는 무작위 초대 코드만 실리며, 아이폰에서는 &lsquo;앱 받기&rsquo;를 누를 때 이 코드가 기기 클립보드에 복사되고 앱이 가입 직후 한 번 확인합니다(코드가 아닌 내용은 저장하지 않습니다).
          </li>
          <li>
            <strong>자동수집항목</strong>:
            <ul>
              <li>기기 정보, 접속 로그, 쿠키, 서비스 이용 기록</li>
              <li>대화 메시지 본문 및 메타데이터(빈도·길이·시각). 본문은 채팅 기능 제공, 안전 분석 및 서비스 품질 개선을 위해 저장·처리되며, 권한 있는 운영자가 열람할 수 있습니다(제2조·제4조 참조)</li>
              <li>사용자 임베딩 벡터(768차원, 30일 캐시)</li>
              <li>신뢰도 점수, 위험 점수, 안전 이벤트 이력</li>
              <li>FCM 토큰(푸시 알림 전송용)</li>
            </ul>
          </li>
          <li>
            <strong>설문 응답 (선택 동의 시에만; 우울 선별 문항은 제7조의 민감정보 별도 동의 시에만)</strong>:
            <ul>
              <li>PHQ-2 등 public domain 표준 척도 응답</li>
              <li>티타 자체 일일 질문 응답 + 누적 태그</li>
              <li>Mini Pulse (격주 안부 체크) 응답</li>
              <li>모임 종료 후 만족도 응답</li>
              <li>서버 계산 점수: PHQ-2/9 합계, Cantril Ladder 점수</li>
            </ul>
          </li>
          <li><strong>B2G 기관 가입 시</strong>: 기관 식별자(tenant_id), 기관별 PoC 시작일, 기관 내 그룹 ID</li>
        </ol>
      </section>

      <section id="section-4">
        <h2>제4조 (개인정보의 처리 및 보유 기간)</h2>
        <ol>
          <li>회사는 법령에 따른 개인정보 보유·이용 기간 또는 이용자로부터 개인정보 수집 시에 동의받은 개인정보 보유·이용 기간 내에서 개인정보를 처리·보유합니다.</li>
          <li>
            원칙적으로 회원 탈퇴 시 개인정보는 지체 없이 파기합니다. 단, 다음의 경우 일정 기간 보관될 수 있습니다:
            <ul>
              <li>부정 이용 방지 목적의 fraud_history는 익명화(이름·CI 등 PII 제거) 후 보존</li>
              <li>법령에 따라 보관이 필요한 경우 해당 법령에 따른 보관 기간</li>
              <li><strong>연구 활용 동의 항목</strong>(제2조 6번): 5년 보유 후 자동 삭제 (단, 이미 익명화되어 학술 publish된 집계 통계는 보존됨)</li>
              <li><strong>창립 회원 번호 발급 이력</strong>: 신뢰성 보장을 위해 익명화된 형태로 영구 보관</li>
            </ul>
          </li>
          <li>사용자 임베딩 벡터: 30일 캐시 후 자동 갱신</li>
          <li>대화 메시지: 메타데이터(빈도·길이·시각)는 90일 보유 후 자동 삭제됩니다. 본문은 채팅 기능 제공 및 안전·품질 점검을 위해 대화방이 유지되는 동안 보관되며, 대화방 삭제 또는 관련 내부 방침에 따라 파기됩니다.</li>
          <li>안전 이벤트 이력 및 위험 점수: 서비스 안전을 위해 내부 방침에 따라 보관</li>
          <li><strong>설문 응답 데이터</strong>: 사용자 동의에 따라 보유. 동의 철회 시 즉시 삭제. 우울 선별 문항(PHQ-2)의 답과 서버 계산 점수는 제7조의 별도 동의를 철회하면 함께 삭제.</li>
          <li><strong>문의 내역(연락처·문의 내용)</strong>: 응대 완료 후 지체 없이 파기합니다. 다만 분쟁 대응 등 정당한 사유가 있는 경우 최대 3년(전자상거래법상 소비자 불만·분쟁 처리 기록 보존 기간) 보관 후 파기합니다.</li>
          <li><strong>자리 신청 내역(호칭·휴대폰 번호·연령대·고른 자리)</strong>: 해당 자리가 끝난 뒤 30일 안에 파기합니다. 다음 자리 알림을 신청하신 경우에는 알림을 보낸 뒤, 또는 신청일로부터 90일이 지나면 파기합니다. 문자로 "그만"이라고 답하시면 즉시 파기합니다.</li>
          <li><strong>친구 초대 연결 기록(초대 코드·연결 기록·인원 수)</strong>: 초대한 회원 또는 초대받은 회원 중 한 분이라도 탈퇴하면 해당 기록을 지체 없이 파기합니다.</li>
          <li><strong>결제·세금계산서 정보</strong>: 「국세기본법」 및 「전자상거래법」에 따라 5년간 보관</li>
        </ol>
      </section>

      <section id="section-5">
        <h2>제5조 (개인정보의 제3자 제공)</h2>
        <p>
          회사는 이용자의 개인정보를 제2조에서 명시한 범위 내에서만 처리하며, <strong>이용자의 동의 없이는 제3자에게 제공하지 않습니다</strong>. 아래 경우에는 예외로 합니다.
        </p>
        <ol>
          <li>이용자가 사전에 제3자 제공·공개에 동의한 경우</li>
          <li>법령 규정에 의거하거나, 수사 목적으로 법령에 정해진 절차와 방법에 따라 수사기관의 요구가 있는 경우</li>
          <li>
            <strong>기술 파트너 (필수 서비스 운영 위탁)</strong>:
            <ul>
              <li><strong>Google Cloud Platform / Firebase</strong>: 데이터 저장, 사용자 인증, 푸시 알림 전송, BigQuery 분석(익명화 후)</li>
              <li>
                <strong>Google Cloud Vertex AI</strong> (Google LLC, 제3자 AI):
                <ul>
                  <li><strong>전송 데이터</strong>: 사용자 프로필 텍스트 → 임베딩 벡터 생성; 채팅 메시지 텍스트 → 스캠·안전 분석</li>
                  <li><strong>보호 방식</strong>: Google Cloud 서비스 약관 및 데이터 처리 계약(DPA)에 따라 처리. Google의 자체 모델 학습용으로 이용되지 않습니다.</li>
                </ul>
              </li>
              <li><strong>OpenAI</strong> (선택적, 제3자 AI): AI 상담사 봇 응답 생성용 텍스트. OpenAI 자체 모델 학습용으로 이용되지 않음.</li>
              <li><strong>NICE 평가정보</strong>: 본인인증 (CI/DI 발급)</li>
              <li><strong>TossPayments / Apple / Google</strong>: 결제 처리</li>
              <li><strong>RevenueCat</strong>: 구독 관리</li>
            </ul>
          </li>
          <li>
            <strong>기관 PoC 협력처 (제2조 7번 동의 시에만)</strong>:
            <ul>
              <li>기관(서울시50플러스재단, 경기도50+, 노인복지관 등)에 제공하는 데이터는 <strong>익명화된 집계 수준</strong>(N≥50 미만 셀 마스킹)만 해당</li>
              <li>개별 사용자의 이름·연락처·CI·메시지 내용 등은 <strong>절대 공유하지 않음</strong></li>
              <li>공유 형식: 분기·PoC 종료 보고서 PDF + 익명 데이터셋 CSV (필요 시)</li>
            </ul>
          </li>
          <li>
            <strong>학술 연구 협력 (제2조 6번 동의 시에만)</strong>:
            <ul>
              <li>대학·연구기관과의 공동 연구 시 IRB 승인된 범위 내에서 익명화 데이터 공유</li>
              <li>학술 논문 publish 시 개별 사용자 식별 불가능한 집계만 사용</li>
            </ul>
          </li>
        </ol>
        <p>회사는 개인정보를 당사와 동일하거나 동등 이상의 보호를 제공하는 제3자에게만 공유합니다.</p>
      </section>

      <section id="section-5-2">
        <h2>제5조의2 (마케팅 웹사이트의 광고·분석 쿠키·픽셀)</h2>
        <p>
          본 조항은 <strong>마케팅 웹사이트(tita-app.com)</strong> 방문 시에만 적용되며,
          앱 내에서 처리되는 개인정보(제2조~제5조)와는 별개입니다.
        </p>
        <ol>
          <li>
            <strong>사용 도구</strong>: 회사는 광고 성과 측정과 유입 분석을 위해
            <strong> Meta(Facebook) 픽셀</strong> 및 <strong>Google/Firebase Analytics</strong>를
            사용합니다.
          </li>
          <li>
            <strong>수집 정보</strong>: 쿠키·기기/브라우저 식별자, 방문한 페이지,
            결 유형 테스트의 시작·완료·공유·앱 다운로드 클릭과 같은 이벤트.
            <strong>이름·연락처·이메일 등 개인을 식별하는 정보는 포함하지 않습니다.</strong>
          </li>
          <li>
            <strong>이용 목적</strong>: 광고 효과 측정, 방문·전환 분석, 서비스에 관심을 보인
            방문자를 대상으로 한 리마케팅(재노출).
          </li>
          <li>
            <strong>고급 매칭 미사용</strong>: 이메일·전화번호 등 개인정보를 해시하여
            광고 플랫폼에 전송하는 &lsquo;자동 고급 매칭(Advanced Matching)&rsquo; 기능은
            사용하지 않습니다.
          </li>
          <li>
            <strong>거부(옵트아웃) 방법</strong>: 브라우저 설정에서 쿠키 차단, Meta 광고
            환경설정(facebook.com/adpreferences), Google 광고 설정(adssettings.google.com),
            또는 광고 차단 확장 프로그램을 통해 수집을 거부할 수 있습니다. 거부하셔도
            웹사이트 이용에는 제한이 없습니다.
          </li>
          <li>
            앱 내 안전·매칭용 개인정보(메시지·프로필·본인인증값 등)는 위 광고·분석
            도구로 전송되지 않습니다.
          </li>
        </ol>
      </section>

      <section id="section-5-3">
        <h2>제5조의3 (앱의 설치·광고 성과 측정)</h2>
        <p>
          본 조항은 <strong>티타 앱</strong>에 적용됩니다. 앱을 알리는 광고가 실제로
          닿았는지 확인하기 위한 것이며, 앱 안에서 나누신 대화나 프로필과는 분리되어
          있습니다.
        </p>
        <ol>
          <li>
            <strong>사용 도구</strong>: Meta(Facebook) 앱 이벤트 SDK,
            Google/Firebase Analytics.
          </li>
          <li>
            <strong>수집 정보</strong>: 광고 식별자(iOS의 IDFA, Android의 광고 ID),
            기기·앱 버전 정보, 그리고 <strong>앱 설치·실행·가입 완료·본인인증 완료·
            구독 결제</strong>와 같은 이벤트의 발생 사실과 시각.
          </li>
          <li>
            <strong>보내지 않는 것</strong>: 대화 내용, 프로필 사진·소개, 일일 질문
            답변, 본인인증으로 확인된 실명·생년월일·연락처는 광고 도구로 전송되지
            않습니다. 회원 아이디를 광고 플랫폼에 전달하는 &lsquo;고급
            매칭(Advanced Matching)&rsquo; 기능도 사용하지 않습니다.
          </li>
          <li>
            <strong>이용 목적</strong>: 광고 효과 측정, 어떤 광고를 통해 앱을 알게
            되셨는지 파악, 광고 예산 배분.
          </li>
          <li>
            <strong>동의와 거부</strong>: iOS에서는 앱이 &lsquo;추적 허용&rsquo;을
            여쭙고, <strong>허용하지 않으시면 광고 식별자를 사용하지 않습니다</strong>.
            Android에서는 <em>설정 &gt; Google &gt; 광고</em>에서 광고 ID를 삭제하거나
            맞춤 광고를 끄실 수 있습니다. 어느 쪽을 고르셔도 앱 이용에는 제한이
            없습니다.
          </li>
          <li>
            <strong>웹 대화 이어가기 코드</strong>: 웹사이트(tita-app.com/dream)에서
            티타AI와 이야기를 나누신 뒤 앱을 받으시면, 그 이야기를 앱에서 이어가기 위해
            무작위 코드(예: TITA-AB2C3D) 하나만 넘겨받습니다. Android는 Google Play가
            앱 설치 경로로 이 코드를 앱에 전달하고, 그 밖의 기기는 가입 직후 한 번만
            복사해 두신 내용이 이 코드 모양인지 확인합니다(코드가 아니면 아무것도 저장하지
            않습니다). 코드는 본인인증을 마친 뒤 웹 대화 요약(꿈·진짜 바라는 것·첫걸음)을
            &lsquo;티타 문의&rsquo;로 옮기는 데만 쓰고, 광고 도구로 보내지 않습니다.
          </li>
          <li>
            <strong>국외 이전</strong>: 위 정보는 Meta Platforms, Inc.(미국) 및
            Google LLC(미국)의 서버로 전송·처리될 수 있습니다.
          </li>
        </ol>
      </section>

      <section id="section-5-4">
        <h2>제5조의4 (여권 본인인증과 국외 이전)</h2>
        <p>
          한국 휴대폰 번호가 없어 NICE 본인인증을 이용할 수 없는 회원(재외국민·
          외국인)을 위해 <strong>여권과 얼굴 촬영으로 본인을 확인하는 방법</strong>을
          함께 제공합니다. 이 방법을 <strong>선택하신 경우에만</strong> 아래가
          적용됩니다. 선택하지 않으시면 이 조의 어떤 정보도 수집·이전되지 않습니다.
        </p>
        <ol>
          <li>
            <strong>이전받는 자</strong>: Didit Identity, Inc.
            (1111B S Governors Ave STE 34855, Dover, Delaware 19904, United States)
          </li>
          <li>
            <strong>이전되는 국가</strong>: 미국. 위 회사가 아시아·태평양 지역
            고객의 계약 주체이며, 심사 과정에서 다른 국가의 서버를 거칠 수 있습니다.
          </li>
          <li>
            <strong>이전 항목</strong>: 여권 이미지 및 여권에 기재된 정보(성명,
            생년월일, 성별, 국적, 여권번호), 얼굴 촬영 영상·이미지와 실제 사람인지
            확인하기 위한 판별 정보(라이브니스).
            <br />
            얼굴 촬영 정보는 <strong>생체정보</strong>, 여권번호는
            <strong>고유식별정보</strong>에 해당합니다.
          </li>
          <li>
            <strong>이전 시점과 방법</strong>: 회원이 앱에서 여권 인증을 시작하면
            Didit의 인증 화면이 열리고, 촬영한 자료가 <strong>회원의 기기에서 Didit으로
            직접</strong> 전송됩니다. 회사의 서버를 거치지 않습니다.
          </li>
          <li>
            <strong>이용 목적</strong>: 본인 확인(동일인 여부)과 45세 이상 여부
            확인, 그리고 같은 사람이 여러 계정을 만드는 것을 막기 위한 중복 확인.
          </li>
          <li>
            <strong>보유·이용 기간</strong>: 회사는 심사 결과를 받는 <strong>즉시
            Didit에 해당 심사 건의 삭제를 요청</strong>합니다. 여권 이미지와 얼굴
            촬영 자료는 그 시점에 Didit에서 삭제되며, 회사는 이 자료를
            <strong>보관하지 않습니다</strong>. 삭제 요청이 실패한 경우 운영자가
            확인하여 처리합니다.
          </li>
          <li>
            <strong>회사가 남기는 것</strong>: 확인된 성명·출생연도·성별, 그리고
            여권번호를 되돌릴 수 없게 처리한 값(해시)만 남깁니다. 이 해시는 같은
            여권으로 다른 계정이 만들어지는 것을 막는 데에만 쓰이며, 이 값으로
            여권번호를 알아낼 수 없습니다. 보유 기간은 제4조를 따릅니다.
          </li>
          <li>
            <strong>거부할 권리와 그 결과</strong>: 국외 이전을 원하지 않으시면 여권
            인증을 이용하지 않으시면 됩니다. 한국 휴대폰 번호가 있으시면 NICE 본인인증
            (국내 처리)을 이용하실 수 있습니다. 다만 어느 방법으로도 본인 확인을
            하지 않으시면, 만나는 자리 신청과 같이 <strong>본인 확인을 전제로 하는
            기능은 이용하실 수 없습니다</strong>. 그 밖의 기능 이용에는 제한이 없습니다.
          </li>
        </ol>
        <p>
          Didit의 개인정보 처리에 관한 내용은{" "}
          <a href="https://didit.me/terms/privacy-policy/" target="_blank" rel="noopener noreferrer">
            didit.me/terms/privacy-policy
          </a>
          에서 확인하실 수 있습니다.
        </p>
      </section>

      {/* ──────────────────────────────────────────────────────────────
          제5조의5 — 안부 나누기 (v2.6, 2026-09-25)
          회원 간 공개는 '제3자 제공'(제5조)과 다르다. 제5조는 회사가 외부
          사업자에게 넘기는 일이고, 여기는 회원이 스스로 켜서 결친구에게만
          보이게 하는 일이다. 그래서 조항을 따로 둔다.
          ────────────────────────────────────────────────────────────── */}
      <section id="section-5-5">
        <h2>제5조의5 (회원 간 공개 &mdash; 안부 나누기)</h2>
        <p>
          회사는 2주에 한 번 <strong>안부 체크</strong>(간단한 설문)로 회원의 상태를
          여쭙습니다. 이 답변은 원칙적으로 <strong>회사만 보며 다른 회원에게 공개되지 않습니다</strong>.
        </p>
        <p>
          다만 회원이 직접 선택하시면, 그중 <strong>한 문항의 답만</strong> 이미 연결된
          <strong>결친구에게</strong> 보입니다. 이를 &lsquo;안부 나누기&rsquo;라고 합니다.
        </p>
        <ol>
          <li>
            <strong>보이는 항목</strong>: &lsquo;지난 2주, 사람들과 보낸 시간은 어떠셨어요?&rsquo;
            한 문항에 회원이 고른 답 하나(충분했다 / 조금 부족했다 / 많이 부족했다)를
            문장으로 옮긴 것. 그 밖의 어떤 값도 보이지 않습니다.
          </li>
          <li>
            <strong>보이지 않는 항목</strong>: 우울 선별 문항(PHQ-2)의 답과 점수,
            삶의 만족도(Cantril Ladder) 점수, 그 밖의 모든 설문 답과 산출 점수.
            <strong>점수는 어떤 형태로도 다른 회원에게 제공되지 않습니다.</strong>
          </li>
          <li>
            <strong>보는 사람</strong>: 서로 친구 관계가 성립한 회원(결친구)에 한합니다.
            친구가 아닌 회원, 비회원, 외부 사업자에게는 제공되지 않습니다.
          </li>
          <li>
            <strong>동의 방식</strong>: 기본값은 <strong>공개하지 않음</strong>입니다.
            안부 체크를 마치실 때 실제로 보일 문장을 그대로 보여드리고 여쭙습니다.
            &lsquo;알릴래요&rsquo;를 누르신 경우에만 공개됩니다.
          </li>
          <li>
            <strong>철회</strong>: 마이페이지에서 언제든 &lsquo;거두기&rsquo;를 눌러 즉시
            중단하실 수 있습니다. 공개된 내용은 <strong>30일이 지나면 자동으로 보이지 않습니다</strong>.
          </li>
          <li>
            <strong>목적</strong>: 결친구끼리 서로 안부를 묻고 살피실 수 있도록 하기 위함이며,
            회사는 이 공개 여부를 매칭&middot;추천&middot;광고에 이용하지 않습니다.
          </li>
        </ol>
      </section>

      <section id="section-5-6">
        <h2>제5조의6 (앱 안 광고 &mdash; Google AdMob)</h2>
        <p>
          본 조항은 <strong>티타 앱</strong>에 적용됩니다. 무료로 이용하시는 회원의 홈 화면
          하단에 배너 광고 한 칸이 보입니다. 유료 구독 회원에게는 광고를 보여드리지 않습니다.
        </p>
        <ol>
          <li>
            <strong>사용 도구와 이전받는 자</strong>: Google LLC(미국)의 Google Mobile Ads
            SDK(Google AdMob). 광고를 고르고 보여주는 일은 Google이 합니다.
          </li>
          <li>
            <strong>광고 SDK가 처리하는 정보</strong>: IP 주소(대략적인 위치 추정에 쓰일 수
            있음), 광고 노출&middot;클릭 등 앱 안에서의 상호작용, 비정상 종료 기록&middot;앱
            성능 등 진단 정보, 기기 식별자(Android의 광고 ID&middot;앱 세트 ID. iOS의 광고
            식별자(IDFA)는 &lsquo;추적 허용&rsquo;을 하신 경우에만).
          </li>
          <li>
            <strong>보내지 않는 것</strong>: 대화 내용, 프로필 사진&middot;소개, 일일 질문
            답변, 안부 답변, 본인인증으로 확인된 실명&middot;생년월일&middot;연락처, 회원
            아이디는 광고 SDK로 전송하지 않습니다.
          </li>
          <li>
            <strong>맞춤형 광고</strong>: Google은 위 정보와 기기의 광고 식별자를 이용해
            관심사에 맞춘 광고(맞춤형 광고)를 보여드릴 수 있습니다. 관심사는 Google이 다른
            앱&middot;웹에서의 활동을 바탕으로 추정하며, 회사는 회원님의 대화&middot;프로필
            등 티타 안의 정보를 광고 선택에 제공하지 않습니다.
          </li>
          <li>
            <strong>이용 목적</strong>: 광고 게재, 맞춤형 광고 선택, 광고 노출&middot;클릭
            측정, 부정 클릭과 부정 사용 방지.
          </li>
          <li>
            <strong>이전 시기와 방법</strong>: 홈 화면에서 광고를 불러올 때마다 암호화된
            통신(TLS)으로 Google 서버에 전송됩니다.
          </li>
          <li>
            <strong>보유 기간</strong>: Google로 전송된 정보의 보유는 Google
            개인정보처리방침(policies.google.com/privacy)을 따릅니다. 회사는 광고 SDK가
            처리하는 정보를 따로 저장하지 않습니다.
          </li>
          <li>
            <strong>거부 방법과 그 결과</strong>: 유료 구독으로 바꾸시면 광고와 함께 광고
            SDK의 전송도 멈춥니다. Android에서는 <em>설정 &gt; Google &gt; 광고</em>에서
            광고 ID를 삭제하시거나 맞춤 광고를 끄실 수 있고, iOS에서는 &lsquo;추적
            허용&rsquo;을 하지 않으시면 광고 식별자가 전송되지 않아 맞춤형 광고가 아닌
            일반 광고가 보입니다. Google 광고 설정(adssettings.google.com)에서도 맞춤
            광고를 끄실 수 있습니다. 어느 쪽을 고르셔도 앱의 다른 기능은 그대로
            쓰실 수 있습니다.
          </li>
        </ol>
      </section>

      <section id="section-6" className="bg-blue-50 border-l-4 border-blue-400 rounded-r p-6 my-8">
        <h2 className="!mt-0">제6조 (연구 목적 활용 동의)</h2>
        <ol>
          <li><strong>별도 동의</strong>: 제2조 6번(연구 및 통계 활용), 제2조 7번(기관 PoC) 활용은 회원 가입과 분리하여 별도 동의를 받습니다.</li>
          <li>
            <strong>거부 시</strong>: 동의를 거부하셔도 티타의 일반 서비스(모임·매칭·메시지·안전 기능) 이용에 제한이 없습니다. 다만:
            <ul>
              <li>본인 외로움·웰빙 변화 대시보드 제공 X (설문 미수집)</li>
              <li>기관 PoC 가입 시 해당 기관에 익명화 결과 제공 X</li>
            </ul>
          </li>
          <li><strong>동의 후 철회</strong>: 마이페이지 → 설정 → &ldquo;연구 활용 동의&rdquo;에서 언제든 철회 가능. 철회 시 즉시 이후 데이터 수집 중단, 기수집 데이터는 14일 이내 삭제.</li>
          <li>
            <strong>사용 도구 출처 표기</strong>:
            <ul>
              <li>PHQ-2: Public domain (Pfizer 공개)</li>
              <li>Cantril Ladder: Public domain</li>
              <li>티타 자체 일일 질문: 티타(㈜이프이프) 자체 설계 콘텐츠</li>
            </ul>
          </li>
          <li><strong>윤리 검토</strong>: 학술 연구 협력은 대학·공공기관의 기관생명윤리위원회(IRB) 승인을 받은 프로토콜에 따라 진행됩니다.</li>
        </ol>
      </section>

      <section id="section-7" className="bg-rose-50 border-l-4 border-rose-400 rounded-r p-6 my-8">
        <h2 className="!mt-0">제7조 (마음 건강 문항과 그에 따른 후속)</h2>
        <p className="text-base text-gray-600 mt-0">v2.7, 2026-10-27 전면 개정</p>
        <ol>
          <li>
            <strong>무엇을 묻나</strong>: 회사는 2주마다 한 번 &lsquo;안부&rsquo; 설문으로 다음을 묻습니다.
            삶의 만족도(Cantril Ladder, 0&ndash;10), 사람들과 보낸 시간, 그리고 우울 선별 문항
            2개(PHQ-2, public domain). 모든 문항은 건너뛸 수 있고, 답하지 않아도 서비스 이용에
            어떤 불이익도 없습니다.
          </li>
          <li>
            <strong>민감정보 별도 동의</strong>: PHQ-2 문항의 답과 그 점수는 「개인정보 보호법」
            제23조의 민감정보(건강 정보)에 해당합니다. 회사는 첫 안부를 시작하기 전에 본 조의
            내용을 보여드리고 <strong>별도 동의</strong>를 받으며, 동의하지 않으면 PHQ-2 두 문항은
            묻지 않습니다. 동의는 앱의 설정 &gt; 개인정보에서 언제든 철회할 수 있고, 철회하면 그 뒤의
            안부에서는 PHQ-2 문항이 빠집니다(이미 적힌 답과 점수는 6항에 따라 삭제). 별도 동의 화면은
            앱 3.2.43(2026년 12월)부터 보여드리며, 그 전 버전에서는 안부 시작 화면에서 본 조를 안내합니다.
          </li>
          <li>
            <strong>점수는 서버가 계산합니다</strong>: PHQ-2 두 문항의 합계가 <strong>3점 이상</strong>이면
            &lsquo;양성&rsquo;으로 봅니다(Kroenke 2003). 이는 <strong>선별이지 진단이 아니며</strong>,
            임상적 진단·치료를 대체하지 않습니다.
          </li>
          <li>
            <strong>점수에 따라 달라지는 것</strong>: 회사는 양성 여부와 정도에 따라 다음과 같이 다르게
            응대합니다. 점수 자체는 회원 본인에게도, 다른 회원에게도 어떤 형태로도 보이지 않습니다.
            <div className="overflow-x-auto mt-3">
              <table className="min-w-full border-collapse text-base">
                <thead>
                  <tr className="bg-rose-100">
                    <th className="border border-slate-300 px-3 py-2 text-left">구분</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">기준</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">회원이 받는 것</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">운영자가 하는 것</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2">해당 없음</td>
                    <td className="border border-slate-300 px-3 py-2">합계 0&ndash;2</td>
                    <td className="border border-slate-300 px-3 py-2">완료 안내</td>
                    <td className="border border-slate-300 px-3 py-2">없음</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2">가벼운 양성</td>
                    <td className="border border-slate-300 px-3 py-2">합계 3&ndash;4, 처음</td>
                    <td className="border border-slate-300 px-3 py-2">따뜻한 한 줄과 함께 사람 곁에 있을 수 있는 자리·활동 안내, 그리고 5항의 도움받을 곳</td>
                    <td className="border border-slate-300 px-3 py-2">운영자 알림(단계만)</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2">분명한 양성</td>
                    <td className="border border-slate-300 px-3 py-2">합계 5 이상, 또는 &lsquo;가라앉거나 우울하거나 희망이 없다&rsquo; 문항이 &lsquo;거의 매일&rsquo;, 또는 직전 안부에 이어 두 번 연속 양성</td>
                    <td className="border border-slate-300 px-3 py-2">같은 안내에 도움받을 곳이 펼쳐진 채로, 그리고 <strong>운영자가 직접 쓴 안부 메시지 한 통</strong></td>
                    <td className="border border-slate-300 px-3 py-2">운영자가 응답을 읽고 메시지를 작성·발송하며, 열람 사실이 감사 기록에 남습니다</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2">
              운영자의 메시지는 회원을 평가하거나 추궁하기 위한 것이 아니며, 답장하지 않아도 됩니다.
              운영자는 위 목적 밖으로 응답과 점수를 이용하지 않습니다.
            </p>
          </li>
          <li>
            <strong>도움받을 곳</strong>: 정신건강 상담전화 1577-0199(24시간, 지역 정신건강복지센터 연결),
            자살예방 상담전화 <strong>109</strong>(24시간), 보건복지부 전국민 마음투자 지원사업(1:1 심리상담
            최대 8회, 소득에 따라 본인부담 0&ndash;50%; 회원이 원하면 신청 경로를 함께 찾아드립니다),
            국가정신건강정보포털(<a href="https://www.mentalhealth.go.kr" target="_blank" rel="noopener noreferrer">www.mentalhealth.go.kr</a>).
          </li>
          <li>
            <strong>보는 사람과 보관</strong>: 응답과 점수는 회원 본인과, 4항의 목적에 한해 회사의 운영자만
            봅니다. 다른 회원에게는 제5조의5(안부 나누기)에서 회원이 직접 고른 한 문항만 보이고, PHQ-2
            답과 점수는 그 대상이 아닙니다. 보관 기간과 파기는 제4조를 따르며, 2항의 동의를 철회하면
            이미 적힌 PHQ-2 답과 점수도 함께 삭제합니다.
          </li>
          <li>
            <strong>앞으로의 변경</strong>: PHQ-9(9문항, 자해 문항 포함)를 도입하거나 비상연락처 알림을
            추가할 경우, 본 처리방침을 먼저 개정·공고하고 별도 동의를 받은 뒤에만 적용합니다.
          </li>
        </ol>
      </section>

      <section id="section-8">
        <h2>제8조 (이용자의 권리와 의무)</h2>
        <p>이용자는 다음 권리를 보장받습니다:</p>
        <ol>
          <li><strong>열람권</strong>: 본인의 개인정보를 언제든 조회. 마이페이지 → 설정 → &ldquo;내 데이터 보기&rdquo;</li>
          <li><strong>정정·삭제권</strong>: 개인정보 수정 또는 회원 탈퇴를 통한 삭제. 마이페이지에서 즉시 가능</li>
          <li><strong>처리 정지권</strong>: 설문 응답 수집·연구 활용 등 선택 동의는 언제든 철회</li>
          <li><strong>이의 제기권</strong>: 자동화된 의사 결정(매칭 알고리즘, 안전 점수)에 대한 설명 요구 가능 (Right to Explanation)</li>
          <li><strong>데이터 이동권</strong>: 본인 데이터 JSON 형식으로 download (마이페이지 → 설정 → &ldquo;내 데이터 내보내기&rdquo;)</li>
        </ol>
      </section>

      <section id="section-9">
        <h2>제9조 (개인정보의 안전성 확보 조치)</h2>
        <p>회사는 이용자의 개인정보를 취급함에 있어 분실, 도난, 유출, 변조 또는 훼손되지 않도록 다음과 같은 기술적·관리적 대책을 강구하고 있습니다.</p>
        <ol>
          <li><strong>암호화</strong>: 비밀번호 및 주요 데이터는 암호화되어 저장 및 관리됩니다.</li>
          <li><strong>익명화 파이프라인</strong>: 분석용 데이터는 PII(이름·전화·CI) 분리 후 hash 처리하여 별도 컬렉션(users_anon)에 적재.</li>
          <li><strong>AI 보안 모니터링</strong>: Vertex AI Gemini 기반 실시간 메시지 분석 + 멀티모달 신뢰 스코어링.</li>
          <li><strong>해킹 대비</strong>: SSL 전송 구간 암호화 및 외부 침입 차단 시스템.</li>
          <li><strong>접근 제어</strong>: Firebase Authentication, CI/DI 블랙리스트, 내부 감사 로그.</li>
          <li><strong>ISMS-P 인증</strong>: 진행 중 (2026 Q3 정식 완료 예정).</li>
          <li><strong>데이터 처리 로그</strong>: 모든 governance API 호출(consent, export, delete) 자동 audit_logs 기록.</li>
          <li><strong>N&lt;50 마스킹</strong>: 외부 보고서 작성 시 집계 셀 인원이 50명 미만이면 마스킹.</li>
        </ol>
      </section>

      <section id="section-10">
        <h2>제10조 (개인정보 보호책임자)</h2>
        <p>서비스 이용 중 발생하는 모든 개인정보 보호 관련 민원은 아래의 담당 부서로 문의하실 수 있습니다.</p>
        <div className="bg-[#BFE38A]/20 border-l-4 border-[#1F4E3D] p-6 rounded">
          <ul className="!list-none !pl-0">
            <li><strong>성명</strong>: 유한결</li>
            <li><strong>직책</strong>: 개인정보 보호책임자 / 대표</li>
            <li><strong>이메일</strong>: <a href="mailto:ceo@effeffcorp.com">ceo@effeffcorp.com</a></li>
            <li><strong>회사</strong>: ㈜이프이프 (사업자등록 466-81-04205)</li>
            <li><strong>신고센터</strong>: 개인정보보호위원회 (<a href="https://privacy.go.kr" target="_blank" rel="noopener noreferrer">privacy.go.kr</a>), 개인정보침해신고센터 (118번)</li>
          </ul>
        </div>
      </section>

      <section id="section-11">
        <h2>제11조 (개인정보 처리방침의 변경)</h2>
        <p>본 처리방침은 시행일로부터 적용되며, 법령·정책 변경 또는 신규 데이터 수집 도구 도입 시 공지사항을 통해 사전 고지합니다.</p>
        <ul>
          <li><strong>v1.0 공고·시행</strong>: 2026년 1월 1일</li>
          <li><strong>v2.0 공고·시행</strong>: 2026년 5월 19일</li>
          <li><strong>v2.1 공고·시행</strong>: 2026년 7월 27일 — 안전·품질 목적의 운영자 대화 열람 및 감사 로그 명시, 대화 본문 보유·처리 조항 명확화</li>
          <li><strong>v2.2 공고·시행</strong>: 2026년 7월 29일 — 문의 접수·응대 목적 및 문의 시 수집 항목·보유 기간 명시(웹 문의 폼 도입)</li>
          <li><strong>v2.10 공고&middot;시행</strong>: 2026년 12월 21일 — 친구 초대 기능 도입에 따라 처리 항목(초대 코드, 초대한 회원과 초대받은 회원의 연결 기록, 초대로 가입한 인원 수), 이용 목적, 초대 코드 전달 방법(링크·앱 설치 경로·아이폰 클립보드), 보유 기간(어느 한 분 탈퇴 시 파기)을 명시</li>
          <li><strong>v2.9 공고&middot;시행</strong>: 2026년 12월 20일 — 제5조의6 개정. 앱 안 광고를 비맞춤형에서 맞춤형으로 바꿈에 따라 맞춤형 광고의 근거(Google이 추정한 관심사, 광고 식별자)와 티타 안 정보는 제공하지 않는다는 점, 이용 목적(맞춤형 광고 선택) 추가, 맞춤 광고 끄는 방법 보강</li>
          <li><strong>v2.8 공고&middot;시행</strong>: 2026년 12월 20일 — 앱 안 광고 조항 신설(제5조의6). 무료 회원 홈 화면 하단 배너 광고(Google AdMob) 도입에 따라 광고 SDK가 처리하는 정보, 보내지 않는 정보, 비맞춤형 광고만 요청한다는 점, 이용 목적, 국외 이전(Google LLC, 미국)의 시기&middot;방법&middot;보유 기간, 거부 방법을 명시</li>
          <li><strong>v2.7 공고&middot;시행</strong>: 2026년 10월 27일 — 제7조 전면 개정. 우울 선별 절단점을 2에서 3(Kroenke 2003)으로, 자살예방 번호를 1393에서 109로, 전국민 마음투자 지원사업 안내 추가. 점수에 따른 두 단계 후속(가벼운 양성·분명한 양성)과 운영자 열람 범위·감사 기록을 명시. PHQ-2 답·점수에 대한 민감정보 별도 동의 신설(제3조·제4조·동의 매트릭스 6-1 연동, 동의 화면은 2026년 12월 앱 3.2.43부터 — 2026년 12월 3일 시점·철회 위치 정정). 기술 부칙의 안부 저장 경로 정정</li>
          <li><strong>v2.6 공고&middot;시행</strong>: 2026년 9월 25일 — 회원 간 공개 조항 신설(제5조의5). 안부 체크 답변 중 한 문항만, 회원이 직접 선택한 경우에만, 결친구에게 보이는 &lsquo;안부 나누기&rsquo;의 공개 항목&middot;비공개 항목&middot;보는 사람&middot;동의 방식&middot;철회 방법&middot;목적을 명시. PHQ-2·Cantril 점수는 제공하지 않음</li>
          <li><strong>v2.5 공고</strong>: 2026년 9월 17일 · <strong>시행</strong>: 2026년 10월 17일 — 고유식별정보 이용 목적의 연령 표기를 이용약관 제16조(연령 산정 기준 명시)와 통일. 수집 항목·이용 목적·보유 기간 변경 없음</li>
          <li><strong>v2.4 공고·시행</strong>: 2026년 8월 27일 — 여권 본인인증 조항 신설(제5조의4). 한국 휴대폰 번호가 없는 회원을 위한 여권·얼굴 확인 도입에 따라 이전받는 자·국가, 이전 항목(생체정보·고유식별정보 포함), 이전 시점·방법, 이용 목적, 보유 기간(심사 직후 삭제 요청), 회사가 남기는 값, 거부 방법과 그 결과를 명시</li>
          <li><strong>v2.3 공고·시행</strong>: 2026년 8월 7일 — 앱의 설치·광고 성과 측정 조항 신설(제5조의3). 앱 광고 이벤트 SDK 도입에 따라 수집 항목(광고 식별자, 설치·가입·결제 이벤트), 보내지 않는 항목, 동의·거부 방법, 국외 이전을 명시</li>
        </ul>
        <h3>v2.0 주요 변경사항</h3>
        <ol>
          <li>정량 측정 도구(PHQ-2, Cantril Ladder, Daily Questions — 모두 public domain) 사용 명시</li>
          <li>연구 목적 활용 동의 분리 (선택 항목)</li>
          <li>기관 PoC 데이터 공유 조항 신설 (선택 항목, 익명화 집계만)</li>
          <li>정신건강 위기 자동 안내 조항 신설 (PHQ-2 양성 등)</li>
          <li>Right to Explanation 명시</li>
          <li>익명화 파이프라인 (users_anon) 명시</li>
          <li>ISMS-P 인증 진행 안내</li>
          <li>창립 회원 번호 발급 이력 영구 보관 명시</li>
        </ol>
      </section>

      <section id="consent-matrix">
        <h2>부칙 — 동의 매트릭스 요약</h2>
        <div className="overflow-x-auto -mx-2">
          <table className="min-w-full border-collapse text-base">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-300 px-3 py-2 text-left">#</th>
                <th className="border border-slate-300 px-3 py-2 text-left">동의 항목</th>
                <th className="border border-slate-300 px-3 py-2 text-left">필수/선택</th>
                <th className="border border-slate-300 px-3 py-2 text-left">거부 시</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-2">1</td>
                <td className="border border-slate-300 px-3 py-2">서비스 이용 (필수 운영 데이터)</td>
                <td className="border border-slate-300 px-3 py-2">필수</td>
                <td className="border border-slate-300 px-3 py-2">가입 불가</td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2">2</td>
                <td className="border border-slate-300 px-3 py-2">본인인증 (NICE CI/DI)</td>
                <td className="border border-slate-300 px-3 py-2">필수</td>
                <td className="border border-slate-300 px-3 py-2">가입 불가</td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2">3</td>
                <td className="border border-slate-300 px-3 py-2">위치 정보 (시·구 수준)</td>
                <td className="border border-slate-300 px-3 py-2">필수</td>
                <td className="border border-slate-300 px-3 py-2">가입 불가</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-slate-300 px-3 py-2">4</td>
                <td className="border border-slate-300 px-3 py-2">마케팅 수신 (이메일·푸시)</td>
                <td className="border border-slate-300 px-3 py-2">선택</td>
                <td className="border border-slate-300 px-3 py-2">일반 사용 가능</td>
              </tr>
              <tr className="bg-slate-50">
                <td className="border border-slate-300 px-3 py-2">5</td>
                <td className="border border-slate-300 px-3 py-2">만성질환 등 민감 정보</td>
                <td className="border border-slate-300 px-3 py-2">선택</td>
                <td className="border border-slate-300 px-3 py-2">일반 사용 가능</td>
              </tr>
              <tr className="bg-blue-50">
                <td className="border border-slate-300 px-3 py-2">6</td>
                <td className="border border-slate-300 px-3 py-2"><strong>설문 응답 수집</strong> (제2조 5번)</td>
                <td className="border border-slate-300 px-3 py-2"><strong>선택</strong></td>
                <td className="border border-slate-300 px-3 py-2">본인 외로움 대시보드 X, 일반 사용 가능</td>
              </tr>
              <tr className="bg-blue-50">
                <td className="border border-slate-300 px-3 py-2">7</td>
                <td className="border border-slate-300 px-3 py-2"><strong>연구 목적 활용</strong> (제2조 6번)</td>
                <td className="border border-slate-300 px-3 py-2"><strong>선택</strong></td>
                <td className="border border-slate-300 px-3 py-2">학술 publish용 익명 집계 X, 일반 사용 가능</td>
              </tr>
              <tr className="bg-blue-50">
                <td className="border border-slate-300 px-3 py-2">8</td>
                <td className="border border-slate-300 px-3 py-2"><strong>기관 PoC 데이터 공유</strong> (제2조 7번)</td>
                <td className="border border-slate-300 px-3 py-2"><strong>선택</strong></td>
                <td className="border border-slate-300 px-3 py-2">해당 기관 사용 시 PoC 보고서 비활성, 일반 사용 가능</td>
              </tr>
              <tr className="bg-rose-50">
                <td className="border border-slate-300 px-3 py-2">6-1</td>
                <td className="border border-slate-300 px-3 py-2"><strong>우울 선별 문항(PHQ-2) 답·점수</strong> — 민감정보 (제7조)</td>
                <td className="border border-slate-300 px-3 py-2"><strong>선택 · 별도 동의</strong></td>
                <td className="border border-slate-300 px-3 py-2">안부에서 두 문항만 빠짐, 나머지 안부·일반 사용 가능</td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2">9</td>
                <td className="border border-slate-300 px-3 py-2">PHQ-9 자해 양성 시 비상연락 알림 (PHQ-9 도입 후 예정)</td>
                <td className="border border-slate-300 px-3 py-2">선택</td>
                <td className="border border-slate-300 px-3 py-2">자동 알림 X, 본인 화면 안내만</td>
              </tr>
              <tr>
                <td className="border border-slate-300 px-3 py-2">10</td>
                <td className="border border-slate-300 px-3 py-2">AI 학습 데이터 활용</td>
                <td className="border border-slate-300 px-3 py-2">선택</td>
                <td className="border border-slate-300 px-3 py-2">AI 개선 기여 X, 일반 사용 가능</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="technical">
        <h2>부칙 — 기술적 세부사항</h2>

        <h3>AI 기반 매칭 시스템</h3>
        <ul>
          <li><strong>기술</strong>: Google Cloud Vertex AI text-embedding-005 (또는 동일 세대) 모델을 활용한 사용자 프로필 분석</li>
          <li><strong>목적</strong>: 관심사·일일 질문 태그 기반 사용자·모임 유사도 계산</li>
          <li><strong>캐싱</strong>: 임베딩 벡터는 30일간 캐시되어 성능 최적화</li>
          <li><strong>면책</strong>: 추천 결과의 정확성이나 성공률을 보장하지 않습니다.</li>
        </ul>

        <h3>스캠 방지 시스템</h3>
        <ul>
          <li><strong>실시간 분석</strong>: Google Cloud Vertex AI Gemini 모델을 통한 메시지 분석 시도</li>
          <li><strong>4단계 안전</strong>: CI 인증 → AI 위험 점수 → 적응형 UI → 멤버 상호 보호 (특허 출원 PA260003)</li>
          <li>
            <strong>패턴 감지</strong>:
            <ul>
              <li>로맨스 스캠: 과도한 감정 표현, 금전적 도움 요청, 긴급 상황 주장, 만남 회피</li>
              <li>피싱: 계좌 정보, 비밀번호, 개인정보 요청, 의심스러운 링크</li>
            </ul>
          </li>
          <li><strong>제재</strong>: 위험 점수 누적 시 관리자 검토 후 제한 또는 정지 가능</li>
          <li><strong>중요 면책</strong>: 모든 사기를 감지하거나 차단할 수 있음을 보장하지 않습니다.</li>
        </ul>

        <h3>신규 측정 도구 인프라 — v2</h3>
        <ul>
          <li><strong>설문 응답 저장</strong>: Firestore <code className="bg-slate-100 px-1 rounded text-sm">users/{`{uid}`}/survey_responses</code>(일일 질문), <code className="bg-slate-100 px-1 rounded text-sm">users/{`{uid}`}/mini_pulses</code>(격주 안부, 서버 재채점 점수 포함) + Backend Postgres <code className="bg-slate-100 px-1 rounded text-sm">survey_responses</code> 테이블</li>
          <li><strong>점수 계산</strong>: 서버 사이드만 수행 (클라이언트 신뢰 X)</li>
          <li><strong>태그 propagation</strong>: 설문 응답 → <code className="bg-slate-100 px-1 rounded text-sm">dailyQuestionTags</code> → embedding 파이프라인</li>
          <li><strong>B2G tenant 격리</strong>: <code className="bg-slate-100 px-1 rounded text-sm">tenant_id</code> 필드로 캠퍼스·복지관별 데이터 격리. 기관 간 데이터 섞이지 않음.</li>
        </ul>

        <h3>접근성 시스템</h3>
        <ul>
          <li><strong>시력 수준</strong>: 정상(16px), 경미(18px), 중등도(20px), 중증(22px), 심각(24px)</li>
          <li><strong>기본 설정</strong>: 중증 시력 기준(22px, 대비 2.0, 버튼 간격 20px)</li>
          <li><strong>동적 조정</strong>: 시력 수준에 따라 글자 크기, 대비, 버튼 간격 자동 조정</li>
          <li><strong>저장 위치</strong>: 로컬 기기(SharedPreferences), 서버 동기화는 사용자 동의 시에만</li>
        </ul>

        <h3>제3자 AI 서비스(외부 API)</h3>
        <p>본 앱은 아래 제3자 AI 제공자를 사용합니다. 각 제공자별 전송 데이터와 보호 방식을 명시합니다.</p>
        <ul>
          <li>
            <strong>Google Cloud Vertex AI</strong> (Google LLC)
            <ul>
              <li><strong>전송 데이터</strong>: 프로필 텍스트 — 임베딩용; 채팅 메시지 텍스트 — 스캠·안전 분석용. 이미지 등 다른 유형의 데이터는 해당 AI 기능에 사용되지 않습니다.</li>
              <li><strong>보호 방식</strong>: Google Cloud 서비스 약관 및 DPA에 따라 처리. Google의 자체 모델 학습용으로 이용되지 않습니다.</li>
            </ul>
          </li>
          <li>
            <strong>OpenAI</strong> (선택적)
            <ul>
              <li><strong>전송 데이터</strong>: AI 상담사 봇과의 대화에서 이용자가 입력한 텍스트 및 대화 맥락.</li>
              <li><strong>보호 방식</strong>: OpenAI 서비스 약관 및 DPA에 따라 처리. OpenAI 자체 모델 학습용으로 이용되지 않습니다.</li>
            </ul>
          </li>
        </ul>

        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-5 rounded-r mt-6">
          <h3 className="!mt-0">면책 조항</h3>
          <p>
            회사는 AI 기반 서비스(인연 추천, 스캠 방지, 안녕감 측정 등)의 오류, 부정확성, 오탐, 미탐으로 인한 손해에 대해 책임을 지지 않습니다. 스캠 방지 시스템이 모든 사기를 감지하거나 차단할 수 있음을 보장하지 않으며, 이용자가 사기로 인해 입은 손해에 대해 책임을 지지 않습니다. 설문 도구를 통한 안녕감 측정 결과는 임상적 진단·치료를 대체하지 않으며, 마음 건강 문제는 반드시 전문 의료기관에 방문하실 것을 권장합니다. 이용자는 개인정보와 금전 관련 요청에 대해 항상 주의를 기울여야 합니다.
          </p>
        </div>
      </section>
    </LegalLayout>
  );
}
