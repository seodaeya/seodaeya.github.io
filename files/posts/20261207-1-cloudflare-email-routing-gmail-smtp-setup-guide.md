---
category: "Dev & Software"
title: "Cloudflare 도메인 이메일 무료 설정: 수신·Gmail 발신 가이드"
date: "2026-12-07"
image: "/images/cloudflare_email_routing_gmail_guide_thumbnail.jpg"
tags: ["Cloudflare", "이메일라우팅", "도메인이메일", "GmailSMTP", "SPF", "DMARC", "보안"]
excerpt: "Cloudflare Email Routing으로 도메인 이메일을 무료로 수신하고 Gmail SMTP로 발신하는 방법, 2027년 1월 Gmail Send as 종료 대안과 SPF·Catch-all·앱 비밀번호 보안 수칙을 정리합니다."
---

> <strong>⚠️ 2027년 1월 변경 예고</strong>: Google은 2027년 1월부터 Gmail의 <strong>다른 주소에서 메일 보내기(Send as)</strong>를 Google Workspace로 호스팅되지 않은 서드파티 주소에 대해 종료한다고 공지했습니다. 따라서 이 글의 <strong>Gmail SMTP 발신 설정은 2026년 12월 기준으로만 유효</strong>합니다. 2027년 1월 이후 Gmail UI에서 맞춤 도메인으로 계속 발신하려면 Google Workspace(유료)가 필요하며, 그 외에는 Cloudflare Email Sending(베타), Resend·Brevo·Amazon SES 같은 도메인 DKIM 지원 SMTP를 데스크톱 클라이언트나 앱에서 사용해야 합니다. Cloudflare Email Routing을 이용한 <strong>수신</strong>은 계속 무료로 사용할 수 있습니다.

> <strong>이 글의 위치</strong>: 개인 블로그나 1인 프로젝트를 운영하면서 Google Workspace 같은 유료 메일 호스팅 없이 `contact@example.com` 형태의 도메인 이메일을 쓰고 싶은 분들을 위한 실전 가이드입니다. <strong>Cloudflare Email Routing(무료 수신 전달)</strong>과 <strong>Gmail SMTP(무료 발신 연동)</strong>를 처음부터 끝까지 따라 할 수 있도록 정리했으며, 실전에서 자주 겪는 <strong>SPF 충돌·Catch-all 스팸·앱 비밀번호 관리·DMARC 한계</strong> 같은 보안 포인트까지 함께 다룹니다.

> <strong>3줄 요약</strong>
>
> 1. <strong>무료 수신 구조</strong>: Cloudflare Email Routing을 켜면 `contact@example.com`으로 들어오는 메일을 별도 비용 없이 기존 개인 Gmail(`myname@gmail.com`)로 자동 전달할 수 있습니다.
> 2. <strong>발신(답장) 연동</strong>: Cloudflare Email Routing은 수신 전용이므로, 도메인 주소로 직접 답장·발신하려면 Google 2단계 인증 후 <strong>16자리 앱 비밀번호</strong>를 발급해 Gmail의 <code>smtp.gmail.com</code>(포트 587, TLS)에 연결합니다. 단, Google은 <strong>2027년 1월부터 서드파티 주소의 Send as를 종료</strong>한다고 공지했으므로 그 이후에는 별도 발신 수단이 필요합니다.
> 3. <strong>보안 필수 수칙</strong>: 스팸 방지를 위해 <strong>전체 수신(Catch-all)은 비활성화</strong>하고, 한 도메인에 <strong>SPF(<code>v=spf1</code>) 레코드는 반드시 1개만 유지</strong>하며, 무료 Gmail SMTP 발신 시 DKIM 정렬 한계를 고려해 DMARC 정책을 단계적으로 적용해야 합니다.

---

## 🔍 1. 전체 동작 구조와 시작 전 필수 확인

Cloudflare 도메인 이메일 연동은 <strong>수신(Cloudflare)</strong>과 <strong>발신(Gmail SMTP)</strong> 두 구간을 나눠서 이해하면 설정이 훨씬 명확해집니다. 아래 예시는 모두 독자 환경에 맞춰 `example.com`(내 도메인), `contact@example.com`(만들 주소), `myname@gmail.com`(기존 개인 Gmail)을 기준으로 설명합니다.

<div class="table-responsive-wrapper">
<table>
<thead>
<tr><th align="left">구간</th><th align="left">담당 서비스</th><th align="left">핵심 역할 및 필수 설정</th></tr>
</thead>
<tbody>
<tr><td><strong>수신 (전달)</strong></td><td>Cloudflare Email Routing</td><td><code>contact@example.com</code>으로 온 메일을 <code>myname@gmail.com</code>으로 무료 전달 (MX 3개 + SPF/DKIM TXT 등록)</td></tr>
<tr><td><strong>발신 (답장)</strong></td><td>Gmail (<code>smtp.gmail.com</code>)</td><td>Gmail 편지쓰기에서 보낸사람(From)을 <code>contact@example.com</code>으로 선택해 발송 (Google 2FA + 앱 비밀번호 16자리 필요, 2027년 1월 Send as 종료 예정)</td></tr>
<tr><td><strong>비용</strong></td><td>무료</td><td>도메인 보유 및 Cloudflare DNS 무료 플랜 기준 추가 비용 없음 (무료 Gmail은 하루 500통·한 메시지 500명 한도)</td></tr>
</tbody>
</table>
</div>

### 시작 전 반드시 확인할 주의사항

- <strong>기존 메일 서비스 중단 위험</strong>: 현재 <code>example.com</code>으로 이미 Google Workspace, 네이버 웍스, Zoho Mail 등 다른 메일 서비스를 수신하고 있다면, Email Routing을 켜기 위해 <strong>기존 MX 레코드를 Cloudflare MX로 교체해야 하므로 기존 메일 수신이 중단</strong>됩니다. 기존 MX가 남아 있으면 온보딩이 <code>Non-Cloudflare MX records exist</code>(오류 2008)로 실패할 수 있습니다. 사용 중인 도메인 메일이 없을 때만 진행하세요.
- <strong>DNS 호스팅 전제</strong>: 도메인의 네임서버가 Cloudflare로 연결되어 있어야 합니다.

---

## 📥 2. Cloudflare 이메일 라우팅(수신) 설정 4단계

### 1단계: 이메일 라우팅 진입 및 대상 주소 인증

1. Cloudflare 대시보드에서 대상 도메인(<code>example.com</code>)을 선택하고 <strong>Compute ➔ Email Service ➔ Email Routing</strong>으로 이동합니다. (2026년 11월 UI 기준)
2. 온보딩 화면에서 도메인이 올바르게 선택되었는지 확인하고 <strong>계속</strong>을 누릅니다.
3. <strong>목적지 주소(Destination addresses)</strong>에 실제로 메일을 받아볼 개인 이메일(`myname@gmail.com`)을 입력합니다.
4. 입력한 개인 메일함으로 도착한 Cloudflare 인증 메일의 링크를 클릭합니다. 목적지 주소 상태가 <strong>확인됨(Verified)</strong>으로 바뀌면 완료입니다.

### 2단계: 라우팅 규칙(사용자 지정 주소) 생성

1. <strong>Email Routing ➔ Routing Rules</strong>로 이동해 <strong>Create routing rule</strong>을 클릭합니다.
2. 사용자 지정 주소 앞자리에 원하는 이름(예: `contact`, `hello`)을 입력합니다.
3. 동작은 <strong>이메일로 전송(Send to an email)</strong>, 대상 주소는 방금 인증한 `myname@gmail.com`을 선택한 뒤 저장합니다.

### 3단계: 전체 수신(Catch-all)은 비활성화 유지 (보안 권장)

라우팅 규칙 화면에는 `@example.com` 앞자리에 무엇을 입력하든 처리하는 <strong>Catch-all rule</strong> 항목이 있습니다.

- <strong>권장 설정(스팸·피싱 차단)</strong>: Catch-all은 <strong>Disabled</strong>로 두는 것이 안전합니다. 굳이 켜야 한다면 Action을 <strong>Drop</strong>으로 설정하세요.
- <strong>이유</strong>: Catch-all을 켜 두면 스팸 봇이 무작위 주소(`sales123@example.com` 등)로 뿌리는 대량 스팸과 피싱 메일까지 개인 메일함으로 그대로 유입됩니다. 필요한 주소(`contact`, `support` 등)만 개별 규칙으로 여는 편이 훨씬 안전합니다.
- <strong>참고</strong>: 이름 있는 규칙이 Catch-all보다 우선합니다. Catch-all을 끄면 목록에 없는 주소로 온 메일은 거부됩니다.

### 4단계: DNS 레코드 등록 및 SPF 충돌 해결

규칙을 만들었더라도 DNS 레코드에 오류가 남아 있으면 외부 메일이 도착하지 않습니다. <strong>Email Routing ➔ Settings</strong>에서 레코드 상태를 점검합니다.

1. <strong>기존 SPF 레코드 정리</strong>: <code>v=spf1 -all</code>처럼 다른 발신자를 모두 차단하는 TXT 레코드가 있으면 Cloudflare 라우팅과 충돌합니다. 다른 발신자가 없다면 해당 레코드를 Cloudflare 안내 값으로 교체하고, 다른 발신자가 있다면 삭제하지 말고 아래처럼 하나의 레코드로 병합합니다.
2. <strong>누락된 레코드 추가</strong>: Cloudflare가 제시하는 DNS 레코드 추가/활성화 절차를 따라 아래 값을 등록합니다.
   - MX 3개: <code>route1.mx.cloudflare.net</code>, <code>route2.mx.cloudflare.net</code>, <code>route3.mx.cloudflare.net</code>
   - SPF TXT: <code>v=spf1 include:_spf.mx.cloudflare.net &#126;all</code>
   - DKIM TXT: <code>cf2024-1._domainkey</code> (Cloudflare가 제공하는 공개 키)
3. <strong>활성화 확인</strong>: <strong>Overview</strong>에서 라우팅 상태가 <strong>Active</strong>인지 확인합니다. DNS 레코드의 <strong>Locked/Unlocked</strong>는 둘 다 정상이며, 차이는 Cloudflare가 레코드를 관리하는지 여부입니다. 레코드를 직접 수정해야 한다면 <strong>Email Routing ➔ Settings ➔ Unlock</strong>을 사용합니다. *(Cloudflare DNS 기준 보통 5\~15분, 전 세계 전파는 최대 24시간 걸릴 수 있습니다.)*

---

## 📤 3. Gmail SMTP 발신(답장) 연동 설정 (2026년 12월 기준)

Cloudflare Email Routing은 수신 전용이며, Cloudflare의 발신 서비스는 별도의 <strong>Email Sending</strong>(베타)입니다. 이 글에서는 Gmail UI에서 추가 비용 없이 답장하는 구성을 다루므로, 받은 메일에 답장할 때 개인 Gmail 주소가 노출되지 않으려면 Gmail의 <strong>다른 주소에서 메일 보내기(Send as)</strong> 기능을 연결해야 합니다.

> <strong>⚠️ 2027년 1월 종료 예정</strong>: Google은 2027년 1월부터 Google Workspace로 호스팅되지 않은 서드파티 주소의 Send as를 종료합니다. 아래 설정은 2026년 12월 현재 유효하며, 2027년 1월 이후에는 8장의 대안을 사용해야 합니다.

### 1단계: Google 2단계 인증 및 앱 비밀번호 발급

일반 Google 계정 비밀번호는 보안 정책상 SMTP 로그인에 사용할 수 없습니다. 앱 비밀번호는 <strong>2단계 인증이 켜진 계정에서만</strong> 사용할 수 있으며, 보안 키만으로 2단계 인증을 설정한 계정, 고급 보호 프로그램 계정, 직장·학교 조직 계정에서는 메뉴가 없을 수 있습니다.

1. <strong>Google 계정 관리 ➔ 보안</strong>에서 <strong>2단계 인증</strong>이 켜져 있는지 확인합니다. 꺼져 있다면 먼저 활성화해야 합니다.
2. `https://myaccount.google.com/apppasswords`로 이동해 앱 이름(예: `Domain Mail SMTP`)을 입력하고 <strong>만들기</strong>를 누릅니다.
3. 화면에 표시된 <strong>16자리 영문 앱 비밀번호</strong>를 복사합니다. 창을 닫으면 다시 조회할 수 없으며, <strong>Google 계정 비밀번호를 변경하면 기존 앱 비밀번호가 모두 폐기</strong>됩니다.

> <strong>보안 수칙</strong>: Google은 앱 비밀번호보다 OAuth(Google 계정으로 로그인)를 권장합니다. 발급받은 16자리 앱 비밀번호는 메모장·노션·클라우드 문서에 평문으로 저장하지 마세요. Gmail SMTP 등록을 마친 뒤에는 클립보드를 비우고, 추후 유출이 의심되면 Google 계정 보안 페이지에서 해당 앱 비밀번호만 즉시 폐기(삭제)하면 됩니다.

### 2단계: Gmail에서 다른 이메일 주소(SMTP) 추가

> <strong>전환 기간 주의</strong>: Google은 2026년 3\~4분기 전환 기간에 서드파티 주소의 신규 Send as 구성을 제한할 수 있습니다. 추가가 막히면 이미 설정된 계정을 유지하거나 8장의 대안을 검토하세요.

1. PC 웹브라우저에서 Gmail을 열고 우측 상단 <strong>톱니바퀴(설정) ➔ 모든 설정 보기 ➔ 계정 및 가져오기</strong> 탭으로 이동합니다.
2. <strong>다른 주소에서 메일 보내기</strong> 항목에서 <strong>다른 이메일 주소 추가</strong>를 클릭합니다.
3. 보낸사람 이름과 도메인 이메일 주소(`contact@example.com`)를 입력하고 <strong>별칭으로 처리(Treat as an alias)</strong>는 <strong>체크 해제</strong>합니다. 그래야 다음 단계에서 SMTP 서버를 직접 입력할 수 있습니다.
4. SMTP 서버 입력 화면이 나오면 자동으로 채워진 값이 있다면 지우고 아래 값으로 정확히 입력합니다.

<div class="table-responsive-wrapper">
<table>
<thead>
<tr><th align="left">설정 항목</th><th align="left">입력값</th><th align="left">참고 사항</th></tr>
</thead>
<tbody>
<tr><td><strong>SMTP 서버</strong></td><td><code>smtp.gmail.com</code></td><td>자동 입력된 도메인 SMTP 주소를 반드시 교체</td></tr>
<tr><td><strong>포트</strong></td><td><code>587</code></td><td>TLS 기준 기본 포트 (465 선택 시 SSL 사용)</td></tr>
<tr><td><strong>사용자 이름</strong></td><td><code>myname@gmail.com</code></td><td>본인 Gmail 전체 주소 입력 권장</td></tr>
<tr><td><strong>비밀번호</strong></td><td>16자리 Google 앱 비밀번호</td><td>공백 없이 16자리 영문 입력</td></tr>
<tr><td><strong>보안 연결</strong></td><td>TLS를 사용한 보안 연결 (권장)</td><td>포트 587과 조합</td></tr>
</tbody>
</table>
</div>

> <strong>중요</strong>: Gmail SMTP로 보내면 봉투 발신자(Return-Path)가 <code>gmail.com</code>으로 유지되는 경우가 많아, <code>example.com</code>의 SPF/DKIM 정렬이 실패할 수 있습니다. 이는 4장의 DMARC 설명과 연결됩니다.

5. <strong>계정 추가</strong>를 누르면 `contact@example.com`으로 확인 메일이 발송됩니다. Cloudflare 라우팅을 거쳐 `myname@gmail.com` 받은편지함으로 도착한 확인 메일의 링크를 클릭하거나 <strong>확인 코드</strong>를 입력하면 연동이 끝납니다.
6. 이후 Gmail에서 <strong>편지쓰기</strong>를 눌렀을 때 보낸사람(From) 드롭다운에서 `contact@example.com`을 선택할 수 있습니다. 항상 이 주소로 보내려면 <strong>Send mail as ➔ Make default</strong>로 기본 보낸사람을 바꾸고, <strong>Edit info ➔ Specify a different “reply to” address</strong>에서 답장 주소도 `contact@example.com`으로 지정하세요. From만 바꾸면 답장이 원래 Gmail 주소로 갈 수 있습니다.

---

## 🛡️ 4. 꼭 챙겨야 할 보안·스팸 방지 핵심 4가지

설정이 끝났더라도 메일 인증(SPF·DKIM·DMARC)과 주소 관리 방식을 잘못 잡으면 보낸 메일이 스팸함으로 빠지거나 보안 구멍이 생길 수 있습니다.

<div class="metric-cards">
  <div class="metric-card">
    <p class="metric-card__name">① SPF 레코드 단일화 <span>RFC 7208 필수 규칙</span></p>
    <dl>
      <div><dt>주의할 점</dt><dd>한 도메인에 <code>v=spf1</code> TXT 레코드가 2개 이상 존재하면 <strong>PermError</strong>가 발생해 수신 서버가 메일 인증을 실패 처리함</dd></div>
      <div><dt>권장 값</dt><dd>한 도메인에 SPF TXT는 1개만 유지합니다. Cloudflare 라우팅만 쓴다면 <code>v=spf1 include:_spf.mx.cloudflare.net &#126;all</code>; Google Workspace 등 다른 Google 발신 경로도 있다면 <code>include:_spf.google.com</code>을 같은 레코드에 병합합니다. 단, 무료 Gmail SMTP의 Return-Path는 <code>gmail.com</code>으로 고정되므로 이 include가 Gmail SMTP의 DMARC 정렬을 해결하지는 않습니다. SPF는 DNS 조회 10회 제한이 있으며, Cloudflare가 관리하는 레코드는 수정 전 <strong>Email Routing ➔ Settings ➔ Unlock</strong>이 필요합니다.</dd></div>
    </dl>
  </div>
  <div class="metric-card">
    <p class="metric-card__name">② 무료 Gmail SMTP와 DMARC 한계 <span>DKIM 정렬 주의</span></p>
    <dl>
      <div><dt>구조적 한계</dt><dd>무료 Gmail SMTP는 발신 시 도메인 자체 DKIM 키가 아닌 <code>gmail.com</code> 기본 서명을 사용하고, Return-Path도 <code>gmail.com</code>으로 유지되는 경우가 많아 DMARC의 SPF·DKIM 정렬을 모두 통과하지 못할 수 있음</dd></div>
      <div><dt>권장 전략</dt><dd>무료 Gmail 발신 환경에서는 DMARC를 처음부터 <code>p=reject</code>로 강하게 걸지 말고 <code>v=DMARC1; p=none; rua=mailto:contact@example.com;</code> 모니터링으로 시작. 높은 발신 신뢰도가 필요한 비즈니스·대량 발신은 Google Workspace, Resend, Brevo, Amazon SES 등 도메인 DKIM 서명을 지원하는 정식 SMTP 사용 권장</dd></div>
    </dl>
  </div>
  <div class="metric-card">
    <p class="metric-card__name">③ 서브주소(Subaddressing) 활용 <span>유출 추적 · 자동 분류</span></p>
    <dl>
      <div><dt>기능</dt><dd><strong>Email Routing ➔ Settings</strong>에서 <strong>서브주소 사용</strong>을 켜면 규칙을 추가하지 않아도 <code>contact+service@example.com</code> 형태의 변형 주소를 수신할 수 있음</dd></div>
      <div><dt>보안 이점</dt><dd>사이트별 가입 주소를 구분해 두면 스팸 유출 경로를 즉시 파악하고 Gmail 필터로 자동 보관·차단 가능</dd></div>
    </dl>
  </div>
  <div class="metric-card">
    <p class="metric-card__name">④ 앱 비밀번호 최소 권한 관리 <span>계정 보호</span></p>
    <dl>
      <div><dt>주의할 점</dt><dd>앱 비밀번호는 2단계 인증 계정에서 SMTP 로그인을 가능하게 하는 별도 자격 증명이므로 일반 비밀번호와 동일 수준의 민감 정보</dd></div>
      <div><dt>권장 습관</dt><dd>기기·용도별로 이름을 명확히 구분해 발급하고, 더 이상 쓰지 않는 연동은 Google 보안 페이지에서 즉시 삭제. Google 계정 비밀번호를 변경하면 모든 앱 비밀번호가 폐기됨</dd></div>
    </dl>
  </div>
</div>

> <strong>DKIM 적용 범위</strong>: Cloudflare Email Routing의 DKIM 레코드(<code>cf2024-1._domainkey</code>)는 Cloudflare가 전달(포워딩)하는 메일에 서명하는 용도이며, Gmail SMTP로 보내는 발신 메일에는 적용되지 않습니다.

---

## 🔧 5. 실전에서 가장 많이 막히는 오류 3가지 해결법

### 1) 라우팅 규칙을 만들었는데 테스트 메일이 안 오는 경우

가장 흔한 원인은 두 가지입니다. 첫째는 <strong>DNS 탭에 기존 SPF 레코드가 남아 충돌 경고</strong>가 뜨는 경우, 둘째는 <strong>목적지 Gmail(`myname@gmail.com`)에서 자기 자신의 도메인 주소(`contact@example.com`)로 테스트 발송</strong>한 경우입니다. 기존 MX가 남아 있으면 온보딩 자체가 오류 2008로 실패할 수 있습니다.

같은 계정으로 되돌아오는 테스트는 전달 루프로 처리되어 수신되지 않거나 스팸으로 분류될 수 있어 결과를 해석하기 어렵습니다. 테스트할 때는 <strong>네이버 메일이나 다른 외부 이메일 계정</strong>에서 발송하고, Cloudflare <strong>Email Routing ➔ Activity Log</strong>에서 전달 완료(Forwarded) 기록이 찍히는지 먼저 확인하세요.

### 2) Gmail에서 "Couldn't reach server" 또는 "TLS Negotiation failed"가 뜨는 경우

SMTP 서버·포트·보안 연결 조합이 맞지 않을 때 발생합니다. Gmail의 다른 주소 추가 화면에서 아래 조합을 확인하세요.

- SSL: 포트 <code>465</code>
- TLS: 포트 <code>587</code> (또는 <code>25</code>)
- 서버: <code>smtp.gmail.com</code>
- 사용자 이름: Gmail 전체 주소
- 비밀번호: 16자리 앱 비밀번호

같은 오류가 계속되면 앱 비밀번호를 새로 발급해 다시 입력하고, 회사·학교 네트워크에서 SMTP 포트가 차단되지 않았는지 확인하세요.

### 3) 수신자 측에서 "이 메일이 스팸으로 분류될 수 있음" 경고가 뜨는 경우

도메인에 <code>v=spf1</code> 레코드가 중복 등록되어 인증이 깨졌거나, Gmail SMTP의 Return-Path가 <code>gmail.com</code>으로 고정되어 <code>example.com</code>의 SPF/DKIM 정렬이 실패하는 경우가 많습니다. DNS 탭에서 SPF 레코드가 1개인지 확인하고, Cloudflare가 관리하는 레코드는 <strong>Email Routing ➔ Settings ➔ Unlock</strong> 후 수정하세요. 엄격한 DMARC 검증을 적용하는 수신처로 자주 보낸다면 무료 Gmail SMTP 대신 도메인 DKIM을 지원하는 정식 발신 서비스로 이전하는 것이 근본적인 해결책입니다. Gmail SMTP의 SPF 정렬 문제는 <code>include:_spf.google.com</code> 추가만으로 해결되지 않습니다.

---

## ✅ 6. 설정 완료 최종 체크리스트

설정을 마쳤다면 아래 6가지를 순서대로 확인해 보세요.

- ☐&nbsp;<strong>Cloudflare 상태 확인</strong>: Overview에서 라우팅 상태가 <strong>Active</strong>인지, DNS 레코드가 <strong>Locked/Unlocked</strong>로 표시되는지 확인 (둘 다 정상)
- ☐&nbsp;<strong>Catch-all 비활성화 확인</strong>: 불필요한 스팸 유입을 막기 위해 전체 수신 규칙이 꺼져 있는지 확인
- ☐&nbsp;<strong>외부 계정 수신 테스트</strong>: 본인 Gmail이 아닌 네이버·카카오 등 외부 메일에서 `contact@example.com`으로 발송 시 정상 수신 및 활동 로그 기록 확인
- ☐&nbsp;<strong>Gmail 발신·답장 테스트</strong>: Gmail 편지쓰기에서 보낸사람(From)을 `contact@example.com`으로 변경해 외부 메일로 발송 및 스팸함 유입 여부 확인
- ☐&nbsp;<strong>앱 비밀번호 정리</strong>: 등록 완료 후 클립보드·메모장에 16자리 비밀번호가 남아 있지 않은지 확인
- ☐&nbsp;<strong>2027년 이후 발신 대안 확인</strong>: Gmail Send as 종료 예정이므로 Google Workspace, Cloudflare Email Sending, 전용 SMTP 중 하나를 미리 준비

---

## ❓ 7. 자주 묻는 질문(FAQ)

### Q1. Cloudflare Email Routing은 정말 무료인가요?
네. Cloudflare 무료 플랜에서 도메인당 라우팅 규칙 200개, 계정당 목적지 주소 200개(계정 내 모든 도메인 공유)를 제공하며, 수신 처리량은 무제한입니다. 별도의 메일함 저장 공간을 제공하는 서비스가 아니라 들어오는 메일을 기존 메일함으로 전달(포워딩)하는 방식이기 때문에 유지 비용이 들지 않습니다.

### Q2. 도메인 이메일을 여러 개(contact, support 등) 만들어도 되나요?
가능합니다. 라우팅 규칙에서 원하는 앞자리 주소를 여러 개 생성해 같은 목적지 Gmail로 묶거나, 담당자별 서로 다른 이메일로 분기할 수 있습니다. 단, 스팸 방지를 위해 전체 수신(Catch-all) 대신 실제로 사용할 주소만 개별 등록하는 것을 권장합니다.

### Q3. 무료 Gmail SMTP로 발신하면 상대방에게 내 개인 Gmail 주소가 보이나요?
일반적인 메일함 목록에서는 설정한 `contact@example.com`이 보낸사람으로 표시됩니다. 다만 메일 원본 헤더를 열어 보면 Return-Path가 `gmail.com`으로 표시되거나, Outlook 등 일부 클라이언트에서 `gmail.com 대신 보냄(on behalf of)` 안내가 나타날 수 있습니다. 완전히 독립된 발신 헤더와 도메인 DKIM 서명이 필요하다면 Google Workspace나 전용 SMTP 서비스를 이용해야 합니다. 또한 Gmail의 Send as는 2027년 1월 서드파티 주소에 대해 종료될 예정입니다.

### Q4. Cloudflare DNS에 기존 메일(MX) 레코드가 이미 있으면 어떻게 되나요?
한 도메인의 루트(<code>example.com</code>)에는 하나의 메일 수신 체계만 MX 레코드로 지정할 수 있습니다. 기존 MX가 남아 있으면 Cloudflare Email Routing 온보딩이 <code>Non-Cloudflare MX records exist</code>(오류 2008)로 실패합니다. 기존에 Google Workspace나 네이버 웍스를 사용 중이라면 Cloudflare Email Routing과 동시에 쓸 수 없으므로, 별도의 하위 도메인(예: <code>mail.example.com</code>)을 분리하거나 기존 메일 서비스를 유지하는 편이 안전합니다. 하위 도메인은 별도 온보딩이 필요합니다.

### Q5. 앱 비밀번호를 잃어버렸는데 다시 볼 수 없나요?
Google 보안 정책상 앱 비밀번호는 생성 직후 한 번만 표시되며 다시 조회할 수 없습니다. 잃어버렸거나 다른 기기에 새로 등록해야 한다면 기존 항목을 삭제(폐기)한 뒤 새 앱 비밀번호를 발급해 입력하면 됩니다. Google 계정 비밀번호를 변경해도 기존 앱 비밀번호가 모두 폐기되므로, 비밀번호 변경 후에는 Gmail SMTP용 앱 비밀번호를 다시 발급해야 합니다.

---

## 🧭 8. 정리

Cloudflare Email Routing과 Gmail SMTP 조합은 <strong>2026년 12월까지</strong> 초기 비용 없이 도메인 이메일을 운영할 수 있는 실용적인 방법입니다. 다만 Gmail의 Send as가 2027년 1월 서드파티 주소에 대해 종료되므로, 그 이후에는 아래 대안으로 이전해야 합니다. 수신(Cloudflare Email Routing)은 계속 무료로 유지할 수 있습니다.

<div class="table-responsive-wrapper">
<table>
<thead>
<tr><th align="left">2027년 이후 대안</th><th align="left">비용과 특징</th></tr>
</thead>
<tbody>
<tr><td><strong>Google Workspace</strong></td><td>유료. Gmail UI에서 맞춤 도메인을 계속 사용하며 Send as 종료 영향 없음</td></tr>
<tr><td><strong>Cloudflare Email Sending</strong> (베타)</td><td>Workers Free는 인증된 목적지 주소로만 무료, Workers Paid는 월 3,000통 포함(이후 $0.35/1,000통). Gmail UI 대신 앱·Worker·SMTP 클라이언트에서 사용하며, 임의 수신자에게 보내려면 Workers Paid 필요</td></tr>
<tr><td><strong>Resend·Brevo·Amazon SES 등</strong></td><td>무료 티어/유료. 도메인 DKIM 지원, Gmail UI 대신 데스크톱 클라이언트나 앱에서 사용</td></tr>
</tbody>
</table>
</div>

편의성만 보고 <strong>Catch-all을 열어 두거나, SPF 레코드 중복·DMARC 정책 충돌을 방치하면</strong> 오히려 스팸과 배달 실패로 이어지기 쉽습니다. 오늘 정리한 설정과 보안 체크리스트를 기준으로 점검해 보세요.

> <strong>기준일</strong>: 2026년 12월 7일. Cloudflare Email Service 공식 문서(라우팅·DNS·한도·요금)와 Google 계정 앱 비밀번호·Gmail SMTP·Send as 변경 공지를 기준으로 작성했습니다. Gmail의 Send as는 2027년 1월 서드파티 주소에 대해 종료될 예정이며, 서비스 UI 명칭과 무료 한도는 정책 변경에 따라 달라질 수 있습니다.

> <strong>참고 자료 및 함께 보면 좋은 글</strong>
>
> - [Cloudflare Email Service 공식 문서](https://developers.cloudflare.com/email-service/)
> - [Cloudflare Email Service 한도](https://developers.cloudflare.com/email-service/platform/limits/)
> - [Cloudflare Email Service 요금](https://developers.cloudflare.com/email-service/platform/pricing/)
> - [Google 계정 고객센터: 앱 비밀번호로 로그인하기](https://support.google.com/accounts/answer/185833?hl=ko)
> - [Gmail 고객센터: 다른 주소나 별칭으로 이메일 보내기](https://support.google.com/mail/answer/22370?hl=ko)
> - [Gmail 고객센터: 서드파티 이메일 계정 지원 변경사항](https://support.google.com/mail/answer/17101213?hl=ko)
> - [Gmail 고객센터: 메일 주고받기 한도](https://support.google.com/mail/answer/22839?hl=ko)
> - [Cloudflare 웹 성능 설정: 캐시·SSL·압축 실전 가이드](/posts/20261111-1-cloudflare-web-performance-cache-ssl-guide/)
> - [Cloudflare Speed 추천 설정, 정적 블로그에서 실제로 달라진 것](/posts/20261114-1-cloudflare-speed-recommended-settings-static-blog/)
> - [커스텀 도메인 이전 후 GSC 색인·리다이렉트·브레드크럼 실전 가이드](/posts/20261120-1-custom-domain-migration-gsc-indexing-breadcrumbs-guide/)
