---
category: "Dev & Software"
title: "Raycast 실전 가이드: Spotlight 대체와 Jira·윈도우 연동"
date: "2026-12-27"
image: "/images/raycast_jira_confluence_windows_guide_thumbnail.jpg"
tags: ["Raycast", "Jira", "Confluence", "Windows", "생산성도구"]
excerpt: "macOS Spotlight을 대체하는 런처 Raycast로 Jira 티켓 검색·등록과 Confluence 문서 조회를 단축키 하나로 처리하는 방법을 정리했습니다. Windows 버전과 Cloud Sync로 Mac·PC 환경을 통합하는 실전 팁까지 확인하세요."
---

> <strong>핵심 요약</strong>: <strong>Raycast</strong>는 macOS Spotlight을 대체하는 초고속 키보드 런처에서 출발해, 이제는 <strong>Windows까지 지원하는 크로스 플랫폼 워크스페이스 허브</strong>로 진화했습니다. 클립보드 히스토리·스니펫·창 분할 같은 기본 생산성 기능은 물론, Raycast Store 익스텐션과 <strong>Quicklinks</strong>로 브라우저 탭을 뒤지지 않고도 <strong>Jira 티켓 조회·등록과 Confluence 문서 검색</strong>을 몇 초 안에 처리할 수 있습니다. 회사에서는 Windows PC를 쓰고 집에서는 Mac을 쓰는 개발자·PL에게 특히 강력한 도구입니다.

## 1. Spotlight 대신 Raycast를 쓰는 이유

macOS 기본 Spotlight이나 Windows 시작 메뉴 검색도 앱 실행과 간단한 파일 찾기는 가능합니다. 하지만 실무에서 하루에도 수십 번 반복하는 <strong>클립보드 재사용, 창 배치, 사내 웹 도구 이동, 텍스트 상용구 입력</strong>까지 한 번에 해결하려면 별도 유틸리티를 여러 개 설치해야 합니다. Raycast는 이 기능들을 하나의 명령 팔레트에 통합해 키보드에서 손을 떼지 않고 작업 흐름을 이어갈 수 있게 해 줍니다.

- <strong>초고속 앱·파일·계산기 런처</strong>: macOS 기본 단축키(<code>⌥ Space</code>)로 호출하며, Spotlight의 <code>⌘ Space</code>를 해제한 뒤 그대로 넘겨받을 수도 있습니다. 앱 실행, 파일 검색, 수식 계산, 단위·환율·시간대 변환(예: <code>100 usd in gbp</code>, <code>5pm ldn in sf</code>)을 즉시 처리합니다.
- <strong>Clipboard History (클립보드 이력)</strong>: 방금 복사한 코드, 에러 로그, 이슈 링크, 이미지를 검색해 바로 붙여넣기할 수 있습니다. 무료 플랜은 1일·1주·1개월·3개월 중 보관 기간을 고르고, Pro는 6개월·1년·무제한을 선택합니다.
- <strong>Snippets (텍스트 자동 확장)</strong>: 자주 쓰는 JQL 쿼리, 배포 체크리스트 문구, 이메일 서명 등을 짧은 키워드(예: <code>;jql</code>)로 자동 치환합니다.
- <strong>Window Management (창 분할)</strong>: 별도의 창 관리 앱 없이 단축키로 화면 좌우 50:50 분할, 중앙 정렬, 모니터 간 이동을 실행합니다. Pro에서는 크기·위치를 지정한 커스텀 창 명령과 레이아웃도 만들 수 있습니다.
- <strong>Quicklinks (동적 URL 단축 실행)</strong>: 자주 여는 사내 대시보드나 검색 URL에 <code>{argument name="query"}</code> 플레이스홀더를 넣어 명령창에서 곧바로 특정 이슈나 문서를 엽니다.

<div class="table-responsive-wrapper plan-compare">
<table>
  <thead>
    <tr>
      <th>비교 항목</th>
      <th>macOS Spotlight / Windows 검색</th>
      <th>Raycast (무료 기본)</th>
      <th>Raycast Pro (유료 확장)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>앱·파일·계산기</strong></td>
      <td>○ (OS 기본 제공)</td>
      <td>○ (빠른 인덱싱·시간대 변환)</td>
      <td>○ (동일)</td>
    </tr>
    <tr>
      <td><strong>클립보드·스니펫·창 분할</strong></td>
      <td>△ (제한적 또는 별도 앱 필요)</td>
      <td>○ (기본 내장, 클립보드 3개월 보관)</td>
      <td>○ (무제한 클립보드 이력·커스텀 창 명령)</td>
    </tr>
    <tr>
      <td><strong>Jira·Confluence 익스텐션</strong></td>
      <td>✕ (미지원)</td>
      <td>○ (Raycast Store 무료 설치)</td>
      <td>○ (동일)</td>
    </tr>
    <tr>
      <td><strong>Mac ↔ Windows 동기화</strong></td>
      <td>✕ (OS 종속)</td>
      <td>△ (수동 내보내기/가져오기: <code>.rayconfig</code>·Quicklinks JSON)</td>
      <td>○ (Cloud Sync 자동 동기화)</td>
    </tr>
  </tbody>
</table>
</div>

---

## 2. Jira · Confluence 연동 실전 설정

프로젝트 리더(PL)나 운영(SM)·개발 실무에서 가장 많은 컨텍스트 스위칭이 일어나는 지점이 바로 브라우저 탭입니다. Jira 티켓 번호를 확인하려고 탭을 열었다가, Confluence 위클리 문서를 찾고, 다시 IDE로 돌아오는 과정에서 집중력이 끊깁니다. Raycast의 Atlassian 연동은 이 왕복을 키보드 단축키 하나로 줄여줍니다.

### 2-1. Jira 익스텐션 설치 및 인증 (Cloud / 온프레미스)

1. Raycast를 열고(기본 단축키: macOS <code>⌥ Space</code>, Windows <code>Alt + Space</code>; Spotlight를 대체했다면 macOS <code>⌘ Space</code>) <code>Store</code>를 입력해 <strong>Raycast Store</strong>로 들어갑니다.
2. <strong>Jira</strong>(공식 Raycast 익스텐션)를 검색해 설치합니다.
3. 최초 커맨드(<code>Search Issues</code> 또는 <code>Create Issue</code>)를 실행하면 <strong>Atlassian OAuth 로그인</strong> 창이 열리며, 권한을 승인하면 즉시 연동됩니다.
4. OAuth 대신 <strong>API Token</strong> 방식이 필요한 환경이라면 <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener noreferrer">Atlassian Account Security 페이지</a>에서 토큰을 발급받은 뒤, 커맨드 화면에서 액션 패널(<code>⌘ K</code> / Windows <code>Ctrl + K</code>) ➔ <strong>Configure Extension</strong>에 아래 3가지를 입력합니다.
   - <strong>Jira Site URL</strong>: <code>your-site.atlassian.net</code> (공식 README 기준 <code>https://</code> 없이 도메인만 입력)
   - <strong>Email</strong>: Atlassian 계정 이메일
   - <strong>API Token</strong>: 발급받은 API 토큰
5. <strong>사내 온프레미스(Data Center) 환경</strong>이라면 Cloud용 대신 Self-Hosted 익스텐션을 설치합니다. Jira·Confluence를 함께 쓰려면 <strong>Atlassian (Self-Hosted)</strong>(PAT 인증, Jira·Confluence Base URL과 PAT 4개 필드 모두 필수—한쪽만 쓸 때는 쓰지 않는 쪽에 임의 값 입력)를, Jira만 쓴다면 <strong>Jira (Self-Hosted)</strong>(Jira Server/Data Center 9.0+, Basic 또는 Bearer PAT)를 선택합니다.

설정이 끝나면 다음 두 커맨드를 중심으로 일상적인 티켓 업무를 처리하고, 담당자·프로젝트별 목록은 <code>Open Issues</code>(내 담당), <code>Reported Issues</code>, <code>Watched Issues</code>, <code>Active Sprints</code>, <code>My Filters</code>, <code>Recently Updated Issues</code> 커맨드로 바로 확인할 수 있습니다.
- <strong><code>Search Issues</code></strong>: 이슈 키(<code>PROJ-123</code>, 숫자만 입력하면 프로젝트 키와 조합), 제목·설명 키워드, 프로젝트 드롭다운, <code>jql:</code> 접두사로 JQL을 직접 입력해 검색합니다. <code>Enter</code>로 <code>Show Details</code>를 열고, <code>⌘ K</code>(<code>Ctrl + K</code>) 액션 패널에서 <code>Open in Browser</code>, <code>Change Status</code>, <code>Assign to Me</code>, <code>Copy Issue URL</code>, <code>Copy Markdown Link</code> 등을 실행합니다.
- <strong><code>Create Issue</code></strong>: 프로젝트, 이슈 유형, 요약, 설명, 담당자, 우선순위, 라벨, 컴포넌트, 수정 버전, 마감일, 첨부파일을 입력해 브라우저를 열지 않고 즉시 티켓을 등록합니다.

### 2-2. Confluence 익스텐션 연동

1. Raycast Store에서 <strong>Confluence</strong>를 설치합니다(Data Center 환경은 Jira·Confluence를 함께 지원하는 <strong>Atlassian (Self-Hosted)</strong>를 사용합니다).
2. <code>Search</code> 또는 <code>Recent</code> 커맨드 실행 시 Atlassian OAuth 로그인을 승인합니다.
3. 회의 중 급하게 스펙 문서나 주간 보고서를 찾아야 할 때 키워드만 입력하면 페이지·블로그·화이트보드 목록이 즉시 뜨고, 액션 패널에서 <code>Open in Browser</code>, <code>Copy URL</code>, <code>Edit in Browser</code>를 실행할 수 있습니다. <code>Popular</code>, <code>People</code>, <code>Go</code>, <code>Create Page</code>/<code>Create Blog</code>/<code>Create Whiteboard</code>, <code>Switch Site</code> 커맨드도 함께 제공됩니다.

### 2-3. PL·개발자 실무용 Quicklinks 추천 세트

익스텐션 UI보다 특정 필터가 걸린 보드나 고정 문서를 바로 여는 일이 더 잦다면 <strong>Quicklinks</strong>(<code>Create Quicklink</code>)가 빠릅니다. URL에는 <code>{argument name="issue"}</code>처럼 <code>{argument}</code> 형식의 플레이스홀더만 치환되며(최대 3개), <code>{query}</code>·<code>{issue}</code> 같은 임의 이름은 동작하지 않습니다. Alias(별칭)는 Quicklink를 저장한 뒤 <code>Settings → Quicklinks</code> 또는 <code>Search Quicklinks</code>의 액션 패널(<code>Configure Command</code> → <code>Set Alias</code>)에서 지정합니다.

<div class="table-responsive-wrapper">
<table>
  <thead>
    <tr>
      <th>Quicklink 이름</th>
      <th>Alias 예시</th>
      <th>URL 패턴 예시</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Jira 이슈 키 직행</strong></td>
      <td><code>ji</code></td>
      <td><code>https://your-site.atlassian.net/browse/{argument name="issue"}</code></td>
    </tr>
    <tr>
      <td><strong>프로젝트 정렬 리스트</strong></td>
      <td><code>jproj</code></td>
      <td><code>https://your-site.atlassian.net/jira/software/projects/PROJ/list</code></td>
    </tr>
    <tr>
      <td><strong>Confluence 통합 검색</strong></td>
      <td><code>cf</code></td>
      <td><code>https://your-site.atlassian.net/wiki/search?text={argument name="query"}</code></td>
    </tr>
    <tr>
      <td><strong>주간 위클리 · 일일 점검표</strong></td>
      <td><code>wk</code> / <code>dc</code></td>
      <td>팀 Confluence 주간 위클리 URL 또는 사내 WBS 대시보드 URL</td>
    </tr>
  </tbody>
</table>
</div>

예를 들어 Alias를 <code>ji</code>로 지정해 두면 Raycast를 열고 <code>ji</code> ➔ <code>Space</code> ➔ <code>PROJ-123</code> ➔ <code>Enter</code>만으로 해당 Jira 티켓 페이지가 즉시 열립니다. Alias 뒤에 Space를 누르면 첫 번째 인자 입력 필드로 포커스가 이동합니다.

---

## 3. 맥(macOS)을 넘어 윈도우(Windows)까지: 크로스 플랫폼 장점

오랫동안 Raycast는 "맥을 써야 하는 이유 중 하나"로 꼽히는 macOS 전용 앱이었습니다. 2025년 11월 20일 <strong>Raycast for Windows</strong> 퍼블릭 베타가 공개됐고, 2026년 5월 14일 macOS용 Raycast v2 퍼블릭 베타를 거쳐 2026년 8월 25일 <strong>Raycast 2.0이 정식 출시(베타 종료)</strong>되면서 <strong>Mac과 Windows를 오가는 개발자·직장인의 작업 환경 격차가 크게 줄어들었습니다.</strong> Windows 버전은 기존 설치본이 v2로 업데이트되며, Windows 10 21H2 이상 또는 Windows 11을 지원합니다.

### 3-1. Mac과 Windows를 함께 쓸 때 체감되는 3가지 장점

1. <strong>동일한 단축키와 근육 기억(Muscle Memory) 유지</strong>: 회사에서는 사내 보안 정책상 Windows PC를 쓰고, 퇴근 후 개인 작업이나 개발은 MacBook으로 하는 경우가 흔합니다. 양쪽 OS에 모두 Raycast를 깔아두면 앱 실행, 파일 검색, 클립보드 히스토리, 스니펫, 창 분할, Quicklinks, Jira·Confluence 조회 같은 공통 지원 기능을 거의 같은 방식으로 쓸 수 있어 OS 전환 스트레스가 줄어듭니다. 전체 화면 토글·Spaces 이동(macOS), 가상 데스크톱 1\~9(Windows)처럼 OS별 전용 커맨드만 차이가 있습니다.
2. <strong>확장 생태계 공유</strong>: Raycast 확장 API는 macOS와 Windows를 함께 지원하며, 네이티브 코드가 필요 없는 익스텐션은 두 OS에서 그대로 동작합니다(Windows 공식 FAQ). Jira(공식)·Confluence·GitHub·Linear 같은 핵심 협업 도구 익스텐션도 macOS·Windows를 모두 지원하므로 Windows에서도 같은 UI와 액션 패널을 사용할 수 있습니다.
3. <strong>Cloud Sync로 워크플로우 자동 동기화 (Raycast Pro)</strong>: Raycast Pro의 <strong>Cloud Sync</strong>를 활성화하면 Quicklinks, Snippets, Notes, AI 대화·AI 명령·프리셋, 테마, 창 관리 레이아웃, 설치한 익스텐션 목록이 맥·윈도우·iOS 기기 사이에 백그라운드로 동기화됩니다(익스텐션은 기기별로 활성화 필요, iOS는 레거시 Cloud Sync 경유). 회사 Windows PC에서 등록한 Jira Quicklink나 JQL 스니펫이 집 MacBook에도 그대로 반영됩니다.

### 3-2. macOS vs Windows 단축키·운영 차이 요약

<div class="table-responsive-wrapper">
<table>
  <thead>
    <tr>
      <th>동작</th>
      <th>macOS 기본 단축키</th>
      <th>Windows 기본 단축키</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Raycast 호출</strong></td>
      <td><code>⌥ Space</code> (또는 Spotlight 대체 <code>⌘ Space</code>)</td>
      <td><code>Alt + Space</code> (설정에서 변경 가능)</td>
    </tr>
    <tr>
      <td><strong>액션 패널 열기</strong></td>
      <td><code>⌘ K</code></td>
      <td><code>Ctrl + K</code></td>
    </tr>
    <tr>
      <td><strong>환경 설정 열기</strong></td>
      <td><code>⌘ ,</code></td>
      <td><code>Ctrl + ,</code></td>
    </tr>
  </tbody>
</table>
</div>

*(참고: AppleScript, macOS 시스템 설정 전용 커맨드, Spaces 이동 등 일부 macOS 전용 기능은 Windows에서 동작하지 않고, 가상 데스크톱 제어 등 Windows 전용 커맨드도 있습니다. Jira·Confluence·Quicklinks·Snippets·Clipboard History·Window Management 같은 핵심 업무 기능은 두 OS 모두에서 지원되며, 익스텐션별 지원 OS는 Store 페이지의 Platforms 표기로 확인할 수 있습니다.)*

---

## 4. 실무 도입 시 보안·운영 체크리스트

사내 협업 도구(Jira·Confluence)와 연결하는 만큼, 편의성 못지않게 보안과 계정 관리 기준을 먼저 챙겨야 합니다.

- <strong>API Token · PAT 수명 관리</strong>: 공용 PC나 공유 계정에 토큰을 입력하지 말고, 개인 업무 기기에서만 사용합니다. 토큰 이름은 <code>Raycast-Jira-WorkPC</code>처럼 기기별로 구분해 발급하고, 프로젝트 종료나 기기 교체 시 Atlassian Security 페이지에서 즉시 폐기합니다.
- <strong>Site URL 입력 형식 확인</strong>: 공식 README 기준 Cloud 익스텐션의 Jira Site URL은 <code>https://</code> 없이 도메인만(<code>your-site.atlassian.net</code>) 입력합니다. OAuth 로그인 시에도 여러 Atlassian 사이트에 접근 가능한 계정이라면 <code>Jira Site URL</code>을 지정해 원하는 사이트를 고정하는 것이 좋습니다.
- <strong>기업 보안 정책과 Cloud Sync 범위 분리</strong>: 회사 Windows PC에서 Raycast를 설치할 때는 사내 소프트웨어 반입 정책과 OAuth 외부 앱 승인 여부를 먼저 확인합니다. Cloud Sync는 자격 증명·비밀번호를 동기화하지 않지만 사내 기밀 URL이나 민감한 메모는 넘어갈 수 있으므로, <code>Settings → Cloud Sync → Synced Content</code>에서 카테고리별 동기화 여부를 점검해야 합니다.
- <strong>즉시 조회(Raycast)와 대량 자동화(CLI) 역할 분리</strong>: 단건 티켓 검색·등록과 문서 열기는 Raycast가 가장 빠르지만, WBS 대시보드 동기화나 수십 건의 이슈 일괄 생성·보고서 취합은 Atlassian 공식 CLI인 <code>acli</code>나 Atlassian REST API를 호출하는 스크립트로 분리해 운영하는 편이 유지보수에 유리합니다.

---

## 자주 묻는 질문 (FAQ)

### Q1. Raycast는 무료로도 Jira·Confluence 연동과 Windows 버전을 쓸 수 있나요?
네, 무료 플랜에서도 앱·파일 런처, Clipboard History(최근 3개월 보관), Snippets, Window Management 기본 커맨드, Quicklinks, Raycast Store의 Jira·Confluence 익스텐션을 사용할 수 있고 Windows에서도 무료로 내려받을 수 있습니다. 다만 무제한 클립보드 이력, 커스텀 창 관리 커맨드·레이아웃, Cloud Sync, AI 기능, 무제한 딕테이션, 번역기, 커스텀 테마 등은 Raycast Pro에 포함됩니다.

### Q2. macOS Spotlight 단축키(<code>⌘ Space</code>)를 Raycast로 바꿔도 문제가 없나요?
문제가 없습니다. macOS <strong>시스템 설정 ➔ 키보드 ➔ 키보드 단축키 ➔ Spotlight</strong>에서 기본 <code>⌘ Space</code> 체크를 해제한 뒤, Raycast 설정에서 Hotkey를 <code>⌘ Space</code>로 지정하면 기존 Spotlight 자리에 자연스럽게 대체됩니다. 필요하면 Spotlight는 <code>⌥ Space</code> 등 보조 단축키로 남겨둘 수도 있습니다.

### Q3. 사내 Jira가 클라우드가 아니라 온프레미스(Data Center)인데 연동할 수 있나요?
가능합니다. Data Center 환경에서는 <strong>Atlassian (Self-Hosted)</strong>(Jira·Confluence 통합, PAT 인증) 또는 Jira 전용 <strong>Jira (Self-Hosted)</strong>(Jira Server/Data Center 9.0+)를 설치하고, 각 제품 프로필에서 발급한 <strong>PAT(Personal Access Token)</strong>와 사내 Base URL을 입력하면 됩니다. <code>Atlassian (Self-Hosted)</code>는 Jira·Confluence 설정을 모두 요구하므로 한쪽만 쓸 때는 쓰지 않는 쪽에 임의 값을 넣으면 됩니다. 사내 네트워크에 접근 가능해야 하며, VPN이 필요하면 VPN 연결 상태에서 사용합니다.

### Q4. Raycast의 Cloud Sync에 Jira API 토큰이나 사내 비밀번호도 동기화되나요?
아니요. 공식 문서 기준 자격 증명과 비밀번호는 동기화 대상에서 제외됩니다. Cloud Sync는 Quicklinks, Snippets, Notes, AI 대화·명령·프리셋, 테마, 창 레이아웃 등 워크플로우 설정을 동기화하며, 동기화 데이터는 로컬 DB·전송 구간·서버 DB에서 암호화됩니다. 다만 사내 내부망 전용 URL을 Quicklinks나 Snippets에 저장한 경우 동기화될 수 있으므로, 회사 기기에서는 <code>Settings → Cloud Sync → Synced Content</code>에서 카테고리별로 켜고 끄는 것이 안전합니다.

---

> <strong>참고 자료 (기준일: 2026년 12월 27일)</strong>
>
> - Raycast Manual: [Quicklinks](https://manual.raycast.com/quicklinks), [Dynamic Placeholders](https://manual.raycast.com/dynamic-placeholders), [Command Aliases & Hotkeys](https://manual.raycast.com/command-aliases-and-hotkeys)
> - Raycast Manual: [Cloud Sync](https://manual.raycast.com/cloud-sync), [Import & Export](https://manual.raycast.com/import-export), [Window Management](https://manual.raycast.com/window-management), [Clipboard History](https://manual.raycast.com/clipboard-history)
> - Raycast Manual: [New in Raycast v2](https://manual.raycast.com/new-in-v2), [Raycast Pricing](https://www.raycast.com/pricing), [Raycast for Windows](https://www.raycast.com/windows)
> - Raycast Blog: [Raycast for Windows — public beta (2025-11-20)](https://www.raycast.com/blog/raycast-for-windows), [The New Raycast (2026-05-14)](https://www.raycast.com/blog/the-new-raycast), [Changelog — Raycast 2.0 (2026-08-25)](https://www.raycast.com/changelog/macos/2-0)
> - Raycast Store: [Jira](https://www.raycast.com/raycast/jira), [Confluence](https://www.raycast.com/tbrown/confluence), [Atlassian (Self-Hosted)](https://www.raycast.com/tofrankie/atlassian-data-center), [Jira (Self-Hosted)](https://www.raycast.com/ernest0n/jira-self-hosted)
> - Atlassian: [Manage API tokens for your Atlassian account](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/), [Using Personal Access Tokens (Data Center)](https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html), [Atlassian CLI (acli) 소개](https://developer.atlassian.com/cloud/acli/guides/introduction/)
> - 관련 글: <a href="/posts/20261003-1-crocell-cflip-retro-esc-mapping-karabiner-guide/">Karabiner로 macOS 키 매핑 최적화하기</a>, <a href="/posts/20261223-1-github-dependabot-npm-vulnerability-patch-guide/">GitHub Dependabot 취약점 패치 실전 가이드</a>
