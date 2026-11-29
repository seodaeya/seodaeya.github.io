---
category: "AI & Intelligence"
title: "안티그래비티 없이 쓰는 제미나이 에이전트 기능과 Google Docs 공부법"
date: "2026-11-29"
image: "/images/gemini_agent_study_thumbnail.jpg"
tags: ["Gemini", "GoogleDocs", "AIAgent", "DeepResearch", "Canvas", "Skills", "GeminiTasks", "공부법"]
excerpt: "안티그래비티 없이 제미나이의 Deep Research·Canvas·Skills·Tasks와 Google Docs로 공부 노트를 쌓는 4단계 루틴을 소개합니다. 무료·유료 플랜 차이와 개인 계정 제약, 2026년 11월 기준 기능 이름까지 정리했습니다."
---

> <strong>이 글의 위치</strong>: 업무나 일상에서 AI를 활용해 문제를 해결하다 보면, <strong>내가 관련 분야의 큰 그림과 개념을 넓게 알고 있을수록 AI에게 훨씬 정확하고 빠른 질문을 던질 수 있다</strong>는 점을 체감하게 됩니다. 특히 회사와 개인 환경이 분리되어 있거나 새로운 분야를 체계적으로 익히고 싶을 때, <strong>안티그래비티(Antigravity, Google의 개발 에이전트 IDE/플랫폼)</strong>를 쓰지 않고 <strong>순수 제미나이(Gemini)와 Google Docs만으로 내용을 공부하고 정리하는 방법</strong>을 정리했습니다. *(참고: Google AI Pro 이상 구독 시 안티그래비티 입문 사용량도 함께 제공되지만, 일상 학습·정리 목적이라면 굳이 개발 도구를 열지 않아도 충분합니다.)*
>
> <strong>기준</strong>: 이 글의 기능 설명은 만 18세 이상 <strong>개인 Google 계정</strong>을 기준으로 합니다. Skills·Tasks는 아직 회사·학교(Workspace) 계정에서 지원되지 않거나 전환 시점이 다르므로, 업무 계정에서는 일부 기능이 보이지 않을 수 있습니다.

> <strong>3줄 요약</strong>
>
> 1. <strong>질문의 넓이가 답변의 질을 결정한다</strong>: 세부 구현을 직접 다 하지 않더라도 아키텍처·인프라·데이터·도메인 개념을 넓게 알고 있어야 AI에게 맥락 있는 질문을 던져 문제를 빠르게 풀 수 있습니다.
> 2. <strong>안티그래비티 없는 제미나이 4종 + 정리 조합</strong>: <strong>Deep Research</strong>(자율 리서치), <strong>Canvas</strong>(실시간 공동 편집), <strong>Skills</strong>(맞춤형 지침, 구 Gems), <strong>Tasks</strong>(예약 자동 브리핑)에 <strong>Google Docs·NotebookLM</strong>을 결합하면 충분한 학습 파이프라인을 만들 수 있습니다.
> 3. <strong>무료로도 충분한 Google Docs 정리</strong>: 무료 플랜에서도 `Google Docs로 내보내기`로 노트를 충분히 쌓을 수 있으며, Docs 문서를 AI로 직접 연결해 읽고 싶다면 <strong>클로드(Claude) 무료 버전의 Google Docs 플러그인(커넥터)</strong>을 함께 쓰는 방법도 있습니다. 유료 플랜(Google AI Pro 등)은 `1M` 토큰 컨텍스트와 Docs 내 사이드패널 편의성이 필요할 때 선택하면 됩니다.

---

## 💡 1. 왜 '넓은 지식'과 제미나이 에이전트 정리가 필요한가

AI가 실무와 학습의 많은 부분을 대신해 주는 시대일수록, 역설적으로 <strong>질문하는 사람의 배경지식 범위</strong>가 결과물의 수준과 속도를 좌우합니다.

- <strong>모르면 물어볼 수조차 없다</strong>: 예를 들어 서비스 지연이 발생했을 때 막연히 "왜 느리지?"라고 묻는 것과, "DB 커넥션 풀 고갈인지, N+1 쿼리인지, CDN 캐시 미스인지 가설을 나눠서 점검 체크리스트를 짜줘"라고 묻는 것은 AI의 응답 정확도와 해결 속도가 완전히 다릅니다.
- <strong>회사·개인 환경 분리와 개인 학습</strong>: 회사 내부 코드나 문서를 개인 환경으로 가져올 수 없는 상황에서도, 퇴근 후 집에서 <strong>CS·아키텍처·보안·클라우드·AI 트렌드 같은 범용 지식의 폭</strong>을 넓혀 두면 실무에서 마주치는 이슈를 훨씬 빠르게 구조화해 AI에게 위임할 수 있습니다.
- <strong>안티그래비티 없이 가볍게</strong>: 공부할 때마다 개발용 IDE나 복잡한 에이전트 도구를 띄울 필요는 없습니다. 브라우저와 <strong>Google Docs</strong>만 있으면 언제 어디서든 읽고, 덧붙이고, 다시 꺼내 볼 수 있는 나만의 지식 베이스를 만들 수 있습니다.

---

## 🤖 2. 안티그래비티 없이 쓰는 제미나이 에이전트 기능 4가지 + Docs 정리 조합

"에이전트"라고 하면 터미널이나 코딩 IDE를 떠올리기 쉽지만, 현재 제미나이 앱 안에도 <strong>스스로 계획을 세워 탐색하고 결과물을 만들어 주는 에이전트 기능 4가지</strong>가 있고, 여기에 <strong>Google Docs·NotebookLM</strong>을 결합해 학습 노트로 남길 수 있습니다.

### ① Deep Research (딥 리서치): 자율 웹·문서 심층 조사 에이전트

단순 검색 답변이 아니라, 주제를 던지면 제미나이가 <strong>스스로 리서치 계획(Research Plan)을 세우고 여러 웹 출처와 직접 올린 파일·이미지(또는 연결된 Drive 자료)를 반복 탐색·교차 검증</strong>해 출처가 달린 장문의 보고서를 만들어 줍니다.

- <strong>어떻게 쓰나</strong>:
  1. 제미나이 채팅창 하단 도구에서 <strong>Deep Research</strong>를 선택합니다.
  2. 공부하고 싶은 주제를 입력합니다. (예: *"대규모 트래픽에서 Redis 캐시 스탬피드(Cache Stampede)가 발생하는 원인과 실무 해결 패턴 4가지를 비교해 줘"*)
  3. 제미나이가 제시한 조사 계획을 확인·수정하고 실행하면, 백그라운드에서 조사를 마친 뒤 구조화된 리포트를 생성합니다.
  4. 리포트 오른쪽의 <strong>Canvas 패널</strong>에서 <strong>`공유 및 내보내기(Share & export)` → `Google Docs로 내보내기(Export to Docs)`</strong>를 선택하면 그대로 내 드라이브의 공부 문서로 저장됩니다.

무료 사용자도 표준 한도 내에서 Deep Research를 실행할 수 있지만, 혼잡 시간대에는 대기하거나 한도에 먼저 도달할 수 있습니다.

### ② Canvas (캔버스): 실시간 공동 편집·구조화 공간

채팅창에 긴 글이 흘러가 버리는 불편을 없애고, 왼쪽은 대화창·오른쪽은 문서/코드 에디터로 나뉘어 <strong>함께 문서를 다듬는 작업 공간</strong>입니다.

- <strong>어떻게 쓰나</strong>:
  1. 도구에서 <strong>Canvas</strong>를 켜고 *"OAuth 2.0과 OIDC의 차이를 처음 접하는 사람도 이해할 수 있는 표와 흐름도로 정리해 줘"*라고 요청합니다.
  2. 오른쪽 캔버스에서 특정 문단만 드래그해 <strong>길이 줄이기·난이도 조절·실무 예시 추가</strong>를 부분 수정합니다.
  3. 학습 내용을 점검하고 싶을 때는 *"방금 정리한 내용으로 5문제짜리 확인 퀴즈를 만들어 줘"*처럼 퀴즈 형태의 학습 자료로 바로 바꿀 수 있습니다.
  4. 완성된 노트는 마찬가지로 <strong>Google Docs로 내보내기</strong> 해 보관합니다.

### ③ Skills (스킬): 나만의 전담 AI 튜터(커스텀 지침)

매번 "나는 개념과 큰 그림 위주로 배우고 싶으니, 코드 문법보다는 동작 원리와 트레이드오프 중심으로 설명해 줘"라고 프롬프트를 반복 입력할 필요 없이, <strong>고정 지침과 참고 파일을 저장해 두고 채팅에서 불러 쓰는 맞춤형 기능</strong>입니다. 기존의 <strong>Gems(젬스)</strong>가 이 <strong>Skills</strong>로 전환되고 있습니다.

> <strong>Gems 전환 일정 및 백업 주의</strong>: 2026년 11월 17일부터 개인 Google 계정의 Gems는 <strong>읽기 전용</strong>이 되었고, 2026년 12월 17일에 Gemini Apps에서 제거됩니다. 기존 Gem은 자동으로 Skill로 전환되지만, <strong>오디오·비디오·GitHub 파일·구형 Office(`.doc`, `.xls`, `.ppt`)·zip 파일은 전환 대상에서 제외</strong>됩니다. 중요한 Gem은 <strong>12월 17일 전에 지침과 지식 파일을 직접 백업하고 Skill로 다시 만들어 두세요.</strong> 새로 만들려면 <strong>Gemini 사이드바 → Customize → Skills → Create → Create manually</strong> 순서로 들어가면 되며, 채팅에서는 `/스킬명`으로 직접 호출하거나 여러 Skill을 조합하고 Gemini가 관련성을 판단해 자동 적용할 수도 있습니다.

- <strong>지원 범위</strong>: 만 18세 이상 개인 Google 계정에서 사용할 수 있고, 활성 스킬은 최대 100개, 첨부 파일은 스킬당 100MB까지 지원합니다.
- <strong>주의</strong>: Skills는 일반 채팅과 <strong>Gmail·Drive 등 Google 연결 앱</strong>에서는 사용할 수 있지만, 현재 기준으로는 <strong>Canvas·Deep Research와는 함께 동작하지 않습니다</strong>(업데이트에 따라 달라질 수 있음). 개념 정리는 일반 채팅에서 Skill로 하고, 심층 조사는 Deep Research를 별도로 실행하는 식으로 나눠 쓰세요.
- <strong>추천 Skill 세팅 예시 (실무형 기술 개념 튜터)</strong>:
  - <strong>역할</strong>: 15년 차 시니어 시스템 아키텍트 겸 친절한 기술 멘토
  - <strong>출력 규칙</strong>:
    1. 개념 정의는 2문장 이내로 직관적인 비유와 함께 설명할 것
    2. 실무에서 왜 쓰는지(장점)와 언제 쓰면 안 되는지(트레이드오프·주의점)를 반드시 포함할 것
    3. 마지막에는 <strong>"실무나 학습 중 AI에게 더 깊이 물어볼 때 쓸 수 있는 핵심 질문 키워드 3가지"</strong>를 제시할 것

### ④ Tasks (태스크): 알아서 공부거리를 배달하는 예약 에이전트

내가 접속해서 물어보지 않아도, <strong>정해진 요일과 시간에 제미나이가 백그라운드에서 작업을 자동 실행</strong>해 최신 브리핑을 만들어 두는 기능입니다. 2026년 11월 17일부터 한국을 포함한 6개국에서 무료로 사용할 수 있게 된 <strong>작업(Task) 모드</strong>로, 채팅의 <strong>예약 작업(Scheduled actions)</strong>과는 별개로 목표를 맡기고 실행 일정을 관리하는 기능입니다.

- <strong>어떻게 쓰나</strong>:
  - Gemini 입력창 아래의 <strong>`Task`</strong> 버튼을 누르고, 원하는 작업을 자연어로 설명합니다. 예: *"매주 월요일 오전 7시에 지난주 주요 클라우드·보안·AI 아키텍처 이슈 3가지를 골라, 핵심 배경과 실무 체크포인트 위주로 요약해 줘"*
  - 만든 일정은 사이드바의 <strong>`예약됨(Scheduled)`</strong> 페이지에서 확인·수정·일시정지할 수 있습니다.
- <strong>플랜별 한도</strong>: 무료·Google AI Plus는 활성 스케줄 10개까지 <strong>시간 기반 일정을 하루 최대 1회</strong> 실행할 수 있으며, 실행 시각은 정확한 정시가 아닌 대략적인 시간대로 동작합니다. Pro·Ultra는 50개까지 만들 수 있고 <strong>시간 단위·이벤트 기반 일정과 Gmail·주제 모니터</strong>도 지원합니다. *(사용량 한도에 도달하면 예약 실행이 건너뛰어질 수 있으며, 계정·국가에 따라 달라질 수 있습니다.)*
- <strong>주의</strong>: Tasks는 현재 <strong>만 18세 이상 개인 Google 계정 전용</strong>이며 <strong>Gemini 활동 기록(History)이 켜져 있어야</strong> 동작합니다. 회사·학교(Workspace) 계정에서는 사용할 수 없습니다.

### ⑤ 공부 자료를 쌓는 Google Docs · NotebookLM 조합 (+ 클로드 무료 플러그인)

공부의 최종 종착지를 <strong>Google Docs</strong>로 잡았다면 아래 3가지 조합이 가장 실용적입니다.

1. <strong>Google Docs 내보내기 & 사이드패널 (`Gemini에게 물어보기`)</strong>:
   - 무료 플랜에서도 제미나이 웹에서 만든 Deep Research 보고서나 Canvas 노트를 클릭 한 번으로 <strong>Google Docs로 내보내</strong> 정리할 수 있습니다.
   - <strong>Google AI Pro 이상</strong> 또는 <strong>Gemini가 포함된 Google Workspace 유료 계정</strong>을 사용 중이라면 Docs 문서 안에서 우측 상단 Gemini 사이드패널을 열어, 현재 문서를 문맥 삼아 <strong>핵심 요약, 용어 사전 추가, 관련 개념 비교표 삽입</strong>이나 <strong>`@파일명`</strong> 기반 교차 정리까지 바로 실행할 수 있습니다. 무료 플랜에는 Docs 내 Gemini 사이드패널이 포함되지 않습니다.
2. <strong>NotebookLM + Google Docs 내보내기</strong>:
   - 공식 기술 문서 PDF, 유튜브 강연, 아티클 URL을 NotebookLM 노트북에 넣어 두면 <strong>내가 올린 자료만을 근거로(환각을 줄여)</strong> 질의응답과 스터디 가이드를 만들어 줍니다.
   - 정리된 노트는 무료 사용자도 클릭 한 번으로 Google Docs로 내보내 나만의 학습 아카이브로 합칠 수 있습니다.
3. <strong>클로드(Claude) 무료 버전 + Google Docs 플러그인(커넥터) 연동</strong>:
   - 제미나이 무료 플랜에는 Docs 내부 사이드패널이 없지만, <strong>클로드 무료 버전</strong>에서는 <strong>플러그인(커넥터)</strong> 메뉴에서 Google이 제작한 <strong>`Google Docs` 커넥터</strong>를 연결해 내 Google Docs 문서를 직접 불러와 요약·질문·재정리하는 방식으로 활용할 수 있습니다.
   - 즉, 제미나이로 조사·내보내기를 하고 클로드 무료 플러그인으로 기존 Google Docs 노트를 교차 검토하는 식의 무료 조합도 가능합니다.

<div style="margin: 24px 0; text-align: center;">
  <img src="/images/claude_google_docs_plugin_connector.png" alt="클로드 플러그인 검색창에서 Google 제작 Google Docs 커넥터를 찾은 화면" width="906" height="334" loading="lazy" style="max-width: 540px; width: 100%; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);" />
  <p style="margin-top: 10px; font-size: 13px; color: var(--text-secondary, #a1a1aa);">▲ ① 클로드(Claude) 플러그인 검색에서 <code>doc</code>를 입력해 Google 제작 <strong>Google Docs 커넥터</strong>를 찾은 화면.</p>
</div>

<div style="margin: 24px 0; text-align: center;">
  <img src="/images/claude_google_docs_plugin_installed.png" alt="클로드 내 플러그인 목록에 Google Docs 커넥터가 설치된 화면" width="418" height="202" loading="lazy" style="max-width: 360px; width: 100%; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);" />
  <p style="margin-top: 10px; font-size: 13px; color: var(--text-secondary, #a1a1aa);">▲ ② 설치 완료 후 <strong>내 플러그인</strong> 목록에 Google 공식 인증 마크와 함께 연결된 모습.</p>
</div>

> <strong>참고</strong>: 기존 터미널 도구였던 <strong>Gemini CLI</strong>는 2026년 6월 지원 종료 후 <strong>Antigravity CLI(`agy`)</strong>로 통합·전환되었습니다. 따라서 터미널 에이전트까지 활용하려면 결국 안티그래비티 생태계를 쓰게 되며, 일상적인 지식 학습과 문서화 목적이라면 별도 CLI나 IDE 없이 위 웹/앱 기능과 Google Docs(및 클로드 무료 커넥터) 조합만으로 충분합니다.

---

## 💳 3. 무료 vs 유료(Google AI 구독) 차이: 무료로도 충분할까?

제미나이 구독 체계는 기존 'Gemini Advanced'에서 <strong>Google AI Plus / Pro / Ultra</strong> 단계로 개편되었으며, 단순 일일 횟수 제한이 아니라 <strong>5시간 단위 갱신 + 주간 상한(컴퓨팅 기반 쿼터)</strong> 방식으로 동작합니다. 아래 가격은 <strong>2026년 11월 29일 미국 목록가</strong> 기준이며, 결제 국가에 따라 통화·가격·스토리지 옵션이 달라질 수 있습니다.

### 무료 vs Google AI Plus

<div class="table-responsive-wrapper plan-compare">
<table>
<thead>
<tr>
<th>구분</th>
<th>Free</th>
<th>Plus<br/>($4.99/월)</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>컨텍스트</strong></td>
<td><code>32K</code> 토큰</td>
<td><code>128K</code> 토큰</td>
</tr>
<tr>
<td><strong>사용량</strong></td>
<td>기본 (Flash 중심)</td>
<td>약 2배</td>
</tr>
<tr>
<td><strong>Deep Research</strong></td>
<td>가능 (표준 한도)</td>
<td>한도 2배</td>
</tr>
<tr>
<td><strong>Skills</strong></td>
<td>가능 (18+, 개인)</td>
<td>가능</td>
</tr>
<tr>
<td><strong>Canvas</strong></td>
<td>가능</td>
<td>가능</td>
</tr>
<tr>
<td><strong>Tasks</strong></td>
<td>10개·시간 기반 1일 1회</td>
<td>10개·시간 기반 1일 1회</td>
</tr>
<tr>
<td><strong>Docs 연동</strong></td>
<td>내보내기만</td>
<td>내보내기 중심 (앱 내 지원은 결제 화면 확인)</td>
</tr>
<tr>
<td><strong>스토리지</strong></td>
<td><code>15GB</code></td>
<td><code>400GB</code></td>
</tr>
</tbody>
</table>
</div>

### Google AI Pro vs Google AI Ultra

<div class="table-responsive-wrapper plan-compare">
<table>
<thead>
<tr>
<th>구분</th>
<th>Pro<br/>($19.99/월)</th>
<th>Ultra<br/>(5x/20x)</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>컨텍스트</strong></td>
<td><code>1M</code> 토큰</td>
<td><code>1M</code> 토큰</td>
</tr>
<tr>
<td><strong>사용량</strong></td>
<td>약 4배</td>
<td>Pro 대비 5배 / 20배</td>
</tr>
<tr>
<td><strong>Deep Research</strong></td>
<td>4배 + <code>1M</code> 문맥</td>
<td>5x/20x 한도</td>
</tr>
<tr>
<td><strong>Skills</strong></td>
<td>가능</td>
<td>가능</td>
</tr>
<tr>
<td><strong>Canvas</strong></td>
<td>긴 문서·표에 유리</td>
<td>최고 성능 모델</td>
</tr>
<tr>
<td><strong>Tasks</strong></td>
<td>50개·모니터 포함</td>
<td>50개·모니터 포함</td>
</tr>
<tr>
<td><strong>Docs 연동</strong></td>
<td>Docs · Gmail · Sheets</td>
<td>Pro와 동일 + 최상위</td>
</tr>
<tr>
<td><strong>스토리지</strong></td>
<td><code>5TB</code></td>
<td><code>20TB</code> / <code>30TB</code></td>
</tr>
</tbody>
</table>
</div>

> <strong>표 읽는 법 및 한국 요금 안내</strong>: Ultra는 5x `$99.99/월`, 20x `$199.99/월`이며, <strong>한국 원화(KRW) 결제 금액은 Google Play 또는 웹 가입 화면 기준</strong>으로 확인해야 합니다. Tasks의 스케줄 개수·실행 주기는 보도 기준이며, Google 공식 플랜 페이지에서는 플랜별로 `Limited / More / Expanded / Higher / Highest`로만 표기합니다.

### 무료 플랜 vs 유료 플랜, 어떻게 고르면 좋을까?

- <strong>무료 플랜으로도 Google Docs 정리는 충분히 가능합니다</strong>:
  - 매일 조금씩 주제를 정해 공부하고 노트를 쌓는 목적이라면 <strong>무료 플랜만으로 시작해도 전혀 부족하지 않습니다.</strong>
  - 제미나이 웹에서 <strong>Skills</strong>나 <strong>Canvas</strong>로 개념을 정리하거나 <strong>Deep Research</strong>로 보고서를 만든 뒤, <strong>`Google Docs로 내보내기`</strong>를 누르면 내 Google Drive에 깔끔한 문서로 바로 저장되기 때문입니다. <strong>NotebookLM</strong> 역시 무료로 자료를 묶어 Google Docs로 내보낼 수 있어 가성비가 매우 높습니다.
  - <strong>Tasks</strong>도 한국에서는 무료로 쓸 수 있어, 주 1회 브리핑 정도는 추가 비용 없이 운영할 수 있습니다.
- <strong>유료 플랜(Google AI Pro)이 빛나는 순간</strong>:
  - 여러 개의 긴 PDF 백서를 한 번에 읽히며(`1M` 토큰 컨텍스트) 깊게 파고들거나, Deep Research를 하루에 여러 번 연속으로 돌릴 때 무료 플랜의 한계(`32K` 컨텍스트·혼잡 시간대 스로틀링)가 체감됩니다.
  - 특히 <strong>Google Docs 문서를 열어둔 채 우측 사이드패널에서 문서를 직접 읽히고 고치는 작업</strong>을 자주 한다면 Google AI Pro로 넘어가는 편이 훨씬 매끄럽습니다.

---

## 📚 4. 누구나 따라 하는 Google Docs 학습 루틴 (실전 4단계)

도구가 많아도 루틴이 없으면 채팅창에 질문만 쌓이고 남는 것이 없습니다. 아래 4단계 루틴으로 굴리면 <strong>"질문 → 리서치 → 내 문서화 → 실무·일상 활용 무기 확보"</strong>가 한 사이클로 돌아갑니다.

1. <strong>주제 선정 & Skill 질문 (10분)</strong>
   - 평소 궁금했던 개념이나 업무 중 마주친 낯선 용어(예: *gRPC vs REST, Kubernetes Ingress, DB Deadlock, Zero Trust*)를 하나 고릅니다.
   - 미리 만들어 둔 <strong>'기술 개념 튜터 Skill'</strong>에게 큰 그림과 핵심 트레이드오프부터 묻습니다.
2. <strong>Deep Research 또는 Canvas → Google Docs 내보내기 (15분)</strong>
   - Skill과의 대화로 윤곽이 잡히면 <strong>Deep Research</strong>로 깊이 있는 비교 분석·실무 사례를 조사하거나 <strong>Canvas</strong>로 표·요약본을 다듬은 뒤, 결과를 <strong>Google Docs로 내보내기</strong> 합니다. *(무료 사용자도 여기까지 막힘없이 진행할 수 있습니다.)*
3. <strong>Google Docs에서 '나만의 질문 키워드' 추출 (10분)</strong>
   - 내보낸 Docs 문서의 맨 위에 <strong>`[핵심 메모 & 질문 키워드]`</strong> 섹션을 직접 2\~3줄 덧붙입니다.
   - 유료 사용자라면 Docs 우측 사이드패널 Gemini에게, 무료 사용자라면 제미나이 채팅창이나 <strong>클로드 무료 버전의 Google Docs 플러그인</strong>에 문서를 연결해 *"이 주제와 관련해 실제로 문제를 풀거나 AI에게 다시 질문할 때 꼭 기억해야 할 체크리스트 5가지를 뽑아줘"*라고 시켜 문서 상단에 정리합니다.
4. <strong>Tasks로 감각 유지 (주 1회)</strong>
   - 매주 1회 예약 브리핑으로 관심 분야의 최신 변화만 가볍게 받아보고, 중요한 내용만 기존 Google Docs에 덧붙입니다. *(무료·Plus도 시간 기반 일정은 하루 1회까지 가능하므로 주 1회면 충분합니다.)*

---

## ❓ 5. 자주 묻는 질문(FAQ)

### 무료 플랜으로도 Tasks를 쓸 수 있나요?

한국에서는 2026년 11월 17일부터 무료로 사용할 수 있습니다. 다만 <strong>만 18세 이상 개인 Google 계정 전용</strong>이며 <strong>활동 기록(History)이 활성화</strong>되어 있어야 합니다. 무료·Plus는 활성 스케줄 10개·시간 기반 일정 1일 최대 1회가 기본이고, 회사·학교 계정에서는 사용할 수 없습니다.

### Gems가 사라지나요?

네. 개인 Google 계정의 Gems는 2026년 11월 17일부터 읽기 전용이 되었고, 12월 17일에 Gemini Apps에서 제거됩니다. 기존 Gem은 자동으로 Skills로 전환되며, 새로 만들려면 사이드바 → <strong>Customize → Skills</strong>에서 생성하면 됩니다.

### Google Docs로 내보내기는 무료인가요?

Deep Research·Canvas 결과를 Docs로 <strong>내보내는 것</strong>은 무료 플랜에서도 가능합니다. 다만 Docs 문서 안에서 Gemini 사이드패널을 본격적으로 쓰려면 Google AI Pro 이상 또는 Gemini가 포함된 Google Workspace 유료 플랜이 필요합니다.

### Skills를 Deep Research나 Canvas에서도 쓸 수 있나요?

아직 안 됩니다. Skills는 일반 채팅과 Gmail·Drive 등 Google 연결 앱에서 호출하거나 자동 적용할 수 있지만, 현재 기준으로는 Canvas·Deep Research와는 함께 동작하지 않습니다(업데이트에 따라 달라질 수 있음). 개념 정리는 Skill, 심층 조사는 Deep Research로 나눠 쓰세요.

---

## 🧭 6. 정리

안티그래비티 같은 전문 개발 에이전트 도구가 없어도, <strong>제미나이의 Deep Research · Canvas · Skills · Tasks</strong>와 <strong>Google Docs(및 NotebookLM)</strong> 조합만으로 누구나 훌륭한 개인 학습 에이전트 환경을 구축할 수 있습니다.

유료 구독이 필수는 아닙니다. <strong>무료 플랜으로도 제미나이에서 조사·정리한 내용을 Google Docs로 내보내 나만의 지식 노트를 차곡차곡 쌓을 수 있습니다.</strong> 먼저 무료 환경에서 4단계 루틴을 가볍게 시작해 보시고, 더 긴 문서 컨텍스트와 Docs 내부 사이드패널의 편의성이 필요해지는 시점에 <strong>Google AI Pro</strong> 구독을 검토해 보시는 것을 추천합니다.

> <strong>이름이 바뀐 기능</strong>: Gems는 <strong>Skills</strong>로 전환되었습니다. Tasks는 채팅의 예약 작업(Scheduled actions)과 다른 기능이므로, 메뉴에서는 <strong>Tasks</strong>와 <strong>Scheduled</strong>를 구분해 확인하세요.

> <strong>기준일</strong>: 2026년 11월 29일. 가격은 미국 목록가 기준이며, 기능·한도·지원 국가는 계정과 시점에 따라 달라질 수 있습니다.

> <strong>참고 자료 및 함께 보면 좋은 글</strong>
>
> - [AI 에이전트 브라우저 비교: ChatGPT · Claude · Gemini](/posts/20261117-3-ai-agent-browser-comparison-chatgpt-claude-gemini/)
> - [Google Gemini Apps Help — Gems에서 Skills로 전환](https://support.google.com/gemini/answer/18560919)
> - [Google Gemini Apps Help — Skills 만들기·관리](https://support.google.com/gemini/answer/17094296)
> - [Google Gemini Apps Help — Tasks 예약 만들기](https://support.google.com/gemini/answer/17094710)
> - [Google One — Google AI 요금제 비교](https://one.google.com/about)
