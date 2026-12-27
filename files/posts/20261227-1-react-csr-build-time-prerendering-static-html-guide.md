---
category: "Dev & Software"
title: "Next.js 없는 React CSR, 프리렌더링으로 정적 HTML 생성"
date: "2026-12-27"
image: "/images/react_csr_prerendering_guide_thumbnail.jpg"
tags: ["React", "CSR", "프리렌더링", "Vite", "SEO"]
excerpt: "Next.js 도입 없이 일반 React(Vite) CSR 앱에서 빌드 타임 프리렌더링으로 라우트별 정적 HTML을 생성하는 실전 전략을 정리했습니다. renderToString과 헤드리스 브라우저 비교, 하이드레이션·데이터 주입 주의점까지 확인하세요."
---

> <strong>핵심 요약</strong>: Next.js로 프레임워크를 갈아엎지 않아도, 일반 React(Vite) CSR 프로젝트에 <strong>빌드 타임 프리렌더링(Build-Time Prerendering)</strong>을 붙이면 빌드 시점에 라우트별 정적 HTML(<code>dist/about/index.html</code> 등)을 미리 생성할 수 있습니다. 빈 <code>&lt;div id="root"&gt;&lt;/div&gt;</code> 대신 완성된 마크업과 메타 태그를 즉시 내려주어 SEO·SNS 미리보기·초기 FCP/LCP를 개선하면서도, 브라우저에서는 기존 SPA 인터랙션을 그대로 유지하는 실전 아키텍처를 정리했습니다.

## 1. Next.js 없는 React CSR 환경에서 발생하는 문제

Vite나 기존 CRA 기반으로 구축된 순수 React SPA(CSR) 앱은 개발 경험이 가볍고 정적 스토리지(S3, Cloudflare Pages, GitHub Pages, Nginx)에 바로 올릴 수 있다는 장점이 큽니다. 하지만 실제 서비스를 공개하고 유입을 받기 시작하면 단일 <code>index.html</code> 구조 특유의 한계가 곧바로 드러납니다.

1. <strong>빈 HTML 셸과 검색엔진 색인 지연</strong>: 서버가 내려주는 초기 응답이 <code>&lt;div id="root"&gt;&lt;/div&gt;</code> 한 줄뿐이므로, 검색 크롤러가 JavaScript를 실행하는 2단계 렌더링 큐(Rendering Queue)를 기다려야 본문을 읽습니다. Google Search Central 문서에 따르면 Google은 JavaScript 웹 앱을 크롤링 ➔ 렌더링 ➔ 색인 3단계로 처리하며, Googlebot은 크롤링 큐와 별도로 렌더링 큐에 페이지를 넣습니다. 크롤링 예산이 빠듯한 신규 도메인에서는 색인이 지연되거나 일부 페이지가 빈 문서로 평가될 수 있습니다.
2. <strong>SNS·메신저 미리보기(OG 태그) 미노출</strong>: 카카오톡, 슬랙, 디스코드, X(트위터), 링크드인의 링크 미리보기는 최초 HTTP 응답의 <code>&lt;head&gt;</code>에 있는 메타 태그를 기준으로 만들어지는 경우가 많습니다. 클라이언트에서 <code>document.title</code>이나 메타 태그를 바꿔도 모든 공유 링크가 동일한 기본 제목·썸네일로 노출됩니다.
3. <strong>AI 검색 크롤러(GEO) 파싱 누락</strong>: Vercel이 2024년 12월에 공개한 AI 크롤러 분석에서는 테스트한 주요 AI 크롤러(OpenAI, Anthropic, Meta, ByteDance, Perplexity) 모두 JavaScript를 렌더링하지 않았습니다. 측정 시점이 2024년 말이라는 한계는 있지만, AI 검색·에이전트 유입을 노린다면 정적 HTML 본문이 여전히 가장 확실한 수단입니다. 반면 Googlebot은 JavaScript를 렌더링하므로 "모든 크롤러가 JS를 실행하지 않는다"고 일반화하면 안 됩니다.
4. <strong>초기 페인트(FCP·LCP) 워터폴 지연</strong>: 브라우저는 HTML 수신 ➔ JS 번들 다운로드 ➔ 파싱·실행 ➔ React 마운트까지 마쳐야 첫 화면을 그립니다. 네트워크가 느린 모바일 환경에서는 흰 화면(Blank Screen) 시간이 길어집니다.

<div class="table-responsive-wrapper plan-compare">
<table>
  <thead>
    <tr>
      <th>구분</th>
      <th>순수 React CSR</th>
      <th>빌드 타임 프리렌더링 (Vite + React)</th>
      <th>풀스택 SSR (Next.js 등)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>초기 HTML 응답</strong></td>
      <td>빈 <code>#root</code> 셸 1개</td>
      <td>라우트별 완성된 정적 HTML</td>
      <td>요청 시 서버 렌더링 또는 SSG/ISR</td>
    </tr>
    <tr>
      <td><strong>별도 Node 서버</strong></td>
      <td>불필요 (정적 호스팅)</td>
      <td>불필요 (정적 호스팅 유지)</td>
      <td>SSR/ISR 사용 시 필요</td>
    </tr>
    <tr>
      <td><strong>SEO · OG 미리보기</strong></td>
      <td>취약 (JS 실행 의존)</td>
      <td>우수 (정적 HTML·메타 즉시 노출)</td>
      <td>최상 (동적 라우트 포함)</td>
    </tr>
    <tr>
      <td><strong>기존 CSR 전환 비용</strong></td>
      <td>-</td>
      <td>낮음 (엔트리·빌드 스크립트 추가)</td>
      <td>높음 (라우팅·프레임워크 전면 마이그레이션)</td>
    </tr>
  </tbody>
</table>
</div>

즉, <strong>"프레임워크를 Next.js로 바꿀 여유는 없지만 정적 호스팅을 유지한 채 SEO와 초기 로딩 속도를 끌어올려야 하는 상황"</strong>에서 가장 현실적인 해법이 빌드 타임 프리렌더링입니다.

---

## 2. 빌드 타임 프리렌더링 구현 방식 3가지

Next.js 없이 React 앱에서 빌드 시 정적 HTML을 뽑아내는 실전 방식은 크게 세 가지로 나뉩니다. 프로젝트의 코드 구조와 CI 환경에 맞춰 선택해야 합니다.

### 방식 A. Vite SSR 빌드 + <code>renderToString</code> + <code>hydrateRoot</code> (권장)

Vite 공식 SSR 문서는 클라이언트 빌드와 SSR 빌드를 나눠 만드는 파이프라인을 안내합니다. 다만 이 API를 라이브러리·프레임워크 저자를 위한 저수준(Low-level) API로 규정하고, 앱을 만드는 경우에는 상위 SSR 플러그인과 도구를 먼저 확인하라고 권합니다. 이 글의 방식은 그 저수준 파이프라인을 그대로 이용해, 헤드리스 브라우저를 띄우지 않고 Node.js 빌드 스크립트에서 <code>react-dom/server</code>의 <code>renderToString</code>으로 각 라우트의 HTML 문자열을 직접 렌더링해 <code>dist/</code> 폴더에 기록하는 접근입니다.

> <strong>React 19를 쓴다면 — <code>prerenderToNodeStream</code> 대안</strong>: React 공식 문서는 <code>renderToString</code>이 스트리밍과 데이터 대기를 지원하지 않고 Suspense도 제한적으로만 처리한다고 명시하며, 정적 프리렌더에는 <code>react-dom/static</code>의 <code>prerenderToNodeStream</code>(Node.js) 또는 <code>prerender</code>를 권장합니다. <code>prerenderToNodeStream</code>은 Suspense 경계의 데이터 로딩이 끝날 때까지 기다린 뒤 HTML을 만들지만, 앱 컴포넌트가 <code>&lt;html&gt;</code> 전체 문서를 렌더해야 하고 빌드 스크립트도 그에 맞게 바뀝니다. Vite의 <code>index.html</code> 템플릿에 본문을 끼워 넣는 이 글의 패턴에서는 <code>renderToString</code>이 단순하며, 데이터가 Suspense에 걸려 있지 않다면 충분합니다. <code>React.lazy</code> 라우트나 Suspense 기반 데이터 로딩 결과를 정적 HTML에 포함해야 한다면 <code>prerenderToNodeStream</code>을 선택하세요.

- <strong>0단계 — <code>index.html</code> 템플릿과 마커</strong>: 프리렌더 스크립트가 치환할 위치를 주석 마커로 남겨둡니다. 개발 서버에서는 마커가 주석으로 남아 있고, 빌드 후에는 스크립트가 마커를 실제 HTML로 바꿉니다.

```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>서비스명</title>
    <!--app-meta-->
  </head>
  <body>
    <div id="root"><!--app-html--></div>
    <!--app-state-->
    <script type="module" src="/src/entry-client.jsx"></script>
  </body>
</html>
```

- <strong>1단계 — 서버 엔트리(<code>src/entry-server.jsx</code>)</strong>: Node.js에는 <code>window.location</code>이 없으므로 <code>BrowserRouter</code> 대신 <code>StaticRouter</code>에 현재 경로를 주입합니다. React Router v7부터 <code>react-router-dom</code>은 <code>react-router</code>를 재수출하는 호환 패키지가 되었고 <code>react-router-dom/server</code> 서브패스는 없습니다. <code>StaticRouter</code>와 <code>BrowserRouter</code> 모두 <code>react-router</code> 루트에서 import합니다(v7·v8 모두 동작).

```jsx
// src/entry-server.jsx
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App';

export function render(url, initialData = {}) {
  const html = renderToString(
    <StaticRouter location={url}>
      <App initialData={initialData} />
    </StaticRouter>
  );
  return { html };
}
```

- <strong>2단계 — 클라이언트 엔트리(<code>src/entry-client.jsx</code>)</strong>: 이미 그려진 정적 DOM을 버리지 않고 이벤트 리스너만 연결하는 <code>hydrateRoot</code>를 사용합니다. 이때 <code>container.hasChildNodes()</code>로 분기하면 개발 서버의 <code>&lt;!--app-html--&gt;</code> 주석 노드 때문에 항상 true가 되고, 다른 경로의 프리렌더 HTML을 SPA fallback으로 받은 경우에도 엉뚱한 DOM에 하이드레이션을 시도합니다. 프리렌더 스크립트가 <code>#root</code>에 심은 <code>data-prerendered</code> 경로와 현재 경로가 일치할 때만 <code>hydrateRoot</code>를 호출합니다.

```jsx
// src/entry-client.jsx
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';

const container = document.getElementById('root');
const initialData = window.__INITIAL_DATA__ ?? {};
const app = (
  <BrowserRouter>
    <App initialData={initialData} />
  </BrowserRouter>
);

// 프리렌더 스크립트가 채운 문서에만 data-prerendered="<경로>"가 붙습니다.
const pathname = window.location.pathname.endsWith('/')
  ? window.location.pathname
  : `${window.location.pathname}/`;

if (container.dataset.prerendered === pathname) {
  hydrateRoot(container, app);
} else {
  // dev 서버이거나, 다른 경로의 프리렌더 HTML을 fallback으로 받은 경우
  container.replaceChildren();
  createRoot(container).render(app);
}
```

- <strong>3단계 — 빌드 후 프리렌더 스크립트(<code>scripts/prerender.mjs</code>)</strong>: 클라이언트 번들(<code>vite build</code>)과 서버 엔트리 번들(<code>vite build --ssr</code>)을 만든 뒤, 지정한 라우트 목록을 순회하며 템플릿의 마커를 라우트별 HTML·메타 태그·초기 데이터로 치환해 파일로 저장합니다.

```javascript
// scripts/prerender.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SITE_URL = 'https://example.com';
const distDir = path.resolve('dist');
const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

for (const marker of ['<div id="root">', '<!--app-html-->', '<!--app-meta-->', '<!--app-state-->']) {
  if (!template.includes(marker)) {
    throw new Error(`템플릿에 ${marker} 마커가 없습니다. 클라이언트 빌드부터 다시 실행하세요.`);
  }
}

const { render } = await import(
  pathToFileURL(path.resolve('dist-ssr/entry-server.js')).href
);

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

const routes = [
  {
    path: '/',
    title: '홈 | 서비스명',
    desc: '서비스 핵심 소개 문구',
    ogImage: '/og/home.jpg',
    load: async () => ({ featured: ['첫 번째 글', '두 번째 글'] }),
  },
  {
    path: '/about/',
    title: '소개 | 서비스명',
    desc: '팀과 제품 소개 페이지',
    ogImage: '/og/about.jpg',
    load: async () => ({}),
  },
  {
    path: '/pricing/',
    title: '요금제 | 서비스명',
    desc: '플랜별 기능 및 요금 안내',
    ogImage: '/og/pricing.jpg',
    load: async () => ({}),
  },
];

for (const route of routes) {
  const data = await route.load();
  const { html } = render(route.path, data);
  const canonical = new URL(route.path, SITE_URL).href;

  const metaTags = [
    `<meta name="description" content="${escapeHtml(route.desc)}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.desc)}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${new URL(route.ogImage, SITE_URL).href}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    ');

  const serialized = JSON.stringify(data).replace(/</g, '\\u003c');
  const stateScript = `<script>window.__INITIAL_DATA__ = ${serialized};</script>`;

  const pageHtml = template
    .replace('<div id="root">', `<div id="root" data-prerendered="${route.path}">`)
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(route.title)}</title>`)
    .replace('<!--app-meta-->', () => metaTags)
    .replace('<!--app-html-->', () => html)
    .replace('<!--app-state-->', () => stateScript);

  const outFile = path.join(distDir, route.path, 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, pageHtml, 'utf-8');
}
```

스크립트에서 놓치기 쉬운 포인트가 몇 가지 있습니다.

- <strong>치환은 반드시 함수 replacer로</strong>: <code>.replace('&lt;!--app-html--&gt;', html)</code>처럼 문자열을 그대로 넘기면 React가 만든 HTML 안의 <code>$&amp;</code>, <code>$'</code> 같은 패턴이 특수 치환되어 본문이 깨질 수 있습니다. <code>() =&gt; html</code> 형태로 넘겨야 합니다.
- <strong>마커 검증과 재실행 안전성</strong>: 마커가 없으면 <code>replace</code>는 아무 일도 하지 않고 조용히 넘어갑니다. 위처럼 템플릿에 마커가 있는지 먼저 확인하고, 이미 프리렌더된 <code>dist/index.html</code>을 다시 템플릿으로 읽지 않도록 항상 클라이언트 빌드부터 다시 실행합니다.
- <strong>메타 값 이스케이프와 상태 직렬화</strong>: 제목·설명에 <code>"</code>나 <code>&amp;</code>가 들어가면 메타 태그 속성이 깨지므로 HTML 이스케이프가 필요합니다. <code>JSON.stringify</code> 결과의 <code>&lt;</code>는 <code>\u003c</code>로 바꿔 <code>&lt;/script&gt;</code> 조기 종료를 막습니다.
- <strong>OG·canonical까지 한 번에</strong>: SNS 미리보기와 중복 URL 정리를 위해 <code>description</code>만이 아니라 <code>canonical</code>, <code>og:title</code>, <code>og:description</code>, <code>og:url</code>, <code>og:image</code>, <code>twitter:card</code>도 라우트별로 주입합니다. <code>sitemap.xml</code>도 같은 <code>routes</code> 배열에서 생성하면 단일 소스로 관리할 수 있습니다.

- <strong><code>package.json</code> 빌드 스크립트 연결</strong>:

```json
{
  "type": "module",
  "scripts": {
    "build:client": "vite build --outDir dist",
    "build:server": "vite build --ssr src/entry-server.jsx --outDir dist-ssr",
    "build": "npm run build:client && npm run build:server && node scripts/prerender.mjs"
  }
}
```

<code>"type": "module"</code>이 없는 <code>package.json</code>에서는 Vite가 SSR 번들을 <code>entry-server.mjs</code>로 출력하므로 위 스크립트의 <code>entry-server.js</code> import가 실패합니다. Vite 기본 React 템플릿처럼 <code>"type": "module"</code>을 명시하거나, 실제 출력 파일명에 맞춰 import 경로를 바꾸세요.

빌드가 끝나면 <code>dist/index.html</code>, <code>dist/about/index.html</code>, <code>dist/pricing/index.html</code>이 물리 파일로 생성되고, <code>dist-ssr/</code>는 배포 대상에서 제외하면 됩니다.

<strong>빌드 타임 데이터 로딩 — <code>useEffect</code> 데이터는 정적 HTML에 들어가지 않습니다</strong>

<code>renderToString</code>은 동기 함수라 컴포넌트가 <code>useEffect</code>에서 불러오는 데이터를 기다리지 않습니다. 프리렌더링을 붙였는데도 정적 HTML에 로딩 스피너만 보인다면 대부분 이 때문입니다. 위 예시처럼 프리렌더 스크립트가 라우트별 데이터를 미리 불러 <code>render(url, data)</code>로 넘기고, 같은 데이터를 <code>window.__INITIAL_DATA__</code>로 직렬화해 두면 서버·클라이언트 첫 렌더가 같은 데이터를 사용합니다.

```jsx
// src/App.jsx — 빌드 타임 데이터를 초기 상태로 사용
function Featured({ initialData }) {
  const [items, setItems] = useState(initialData.featured ?? []);

  useEffect(() => {
    if (initialData.featured) return; // 프리렌더된 데이터가 있으면 재요청하지 않음
    fetch('/api/featured').then((res) => res.json()).then(setItems);
  }, [initialData]);

  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}
```

데이터를 Suspense나 <code>use()</code>로 읽는 구조라면 <code>renderToString</code>이 fallback을 HTML에 굳히므로, 앞에서 언급한 <code>prerenderToNodeStream</code>으로 넘어가는 편이 낫습니다.

### 방식 B. 헤드리스 브라우저 스냅샷 (Puppeteer / Playwright / <code>@prerenderer/rollup-plugin</code>)

기존 레거시 React 코드에 <code>window</code>, <code>document</code>, <code>ResizeObserver</code>, 브라우저 전용 차트·에디터 라이브러리가 강하게 결합되어 있어 Node.js에서 <code>renderToString</code>이 바로 돌지 않을 때 선택하는 방식입니다.

1. 기존처럼 <code>vite build</code>로 <code>dist/</code>를 생성합니다.
2. 빌드 후처리 단계에서 로컬 정적 서버를 잠깐 띄우고 Puppeteer나 Playwright(또는 <code>@prerenderer/rollup-plugin</code>)로 대상 라우트에 접속합니다.
3. 앱이 초기 렌더링과 데이터 로딩을 마친 뒤 <code>document.dispatchEvent(new Event('render-event'))</code>를 발생시키면, 최종 DOM(<code>page.content()</code>)을 그대로 <code>dist/&lt;route&gt;/index.html</code>에 덮어씁니다.

<strong>장점</strong>은 기존 CSR 컴포넌트를 거의 고치지 않고도 정적 HTML을 얻을 수 있다는 점이고, <strong>단점</strong>은 Chromium 바이너리 의존성 때문에 CI 빌드 시간과 메모리 사용량이 늘고(페이지 수와 앱 복잡도에 따라 차이가 큼), 비동기 타이밍 제어를 잘못하면 로딩 스피너가 찍힌 HTML이 저장될 수 있다는 점입니다.

### 방식 C. 라우트별 정적 메타 태그 HTML 주입

검색 본문 렌더링보다 <strong>카카오톡·슬랙 공유 시 OG 태그와 <code>&lt;title&gt;</code>, <code>&lt;link rel="canonical"&gt;</code> 분리</strong>가 1순위 목표라면, 빌드 후처리 스크립트만으로 <code>dist/index.html</code>을 라우트별 폴더에 복제하면서 <code>&lt;head&gt;</code> 메타 태그만 주입하는 초경량 전략도 유효합니다. 본문 DOM이 비어 있다는 한계는 남지만, 빌드 시간이 수십 ms 수준이고 React 하이드레이션 자체가 일어나지 않습니다.

<div class="table-responsive-wrapper plan-compare">
<table>
  <thead>
    <tr>
      <th>비교 항목</th>
      <th>A. <code>renderToString</code> (Vite SSR)</th>
      <th>B. 헤드리스 브라우저 스냅샷</th>
      <th>C. 메타 태그만 정적 주입</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>빌드 속도 (CI)</strong></td>
      <td>매우 빠름 (수백 ms)</td>
      <td>느림 (Chromium 구동 필요)</td>
      <td>가장 빠름 (수십 ms)</td>
    </tr>
    <tr>
      <td><strong>본문 HTML 포함</strong></td>
      <td>○ (초기 FCP·LCP 개선)</td>
      <td>○ (초기 FCP·LCP 개선)</td>
      <td>✕ (<code>#root</code> 비어 있음)</td>
    </tr>
    <tr>
      <td><strong>레거시 코드 수정량</strong></td>
      <td>중 (브라우저 전역 객체 가드 필요)</td>
      <td>최소 (기존 CSR 코드 유지)</td>
      <td>없음 (스크립트만 추가)</td>
    </tr>
    <tr>
      <td><strong>주요 주의점</strong></td>
      <td>Hydration 불일치·<code>window</code> 참조</td>
      <td>스피너 캡처 방지·CI 메모리</td>
      <td>본문 SEO·GEO 개선은 제한적</td>
    </tr>
  </tbody>
</table>
</div>

---

## 3. 실전 적용 시 반드시 마주치는 트러블슈팅 4가지

프리렌더링을 처음 붙이면 대부분 아래 네 가지 문제 중 최소 두 가지는 겪게 됩니다. 미리 방어 코드를 넣어두면 시행착오를 크게 줄일 수 있습니다.

### 3-1. Hydration Mismatch (서버 HTML과 클라이언트 첫 렌더 불일치)

빌드 시점에 생성된 HTML과 브라우저가 <code>hydrateRoot</code>를 실행할 때 계산한 첫 렌더 결과가 다르면 React가 경고를 띄우거나 DOM을 통째로 다시 그립니다(성능 저하 + 화면 깜빡임).

- <strong>대표 원인</strong>: 렌더 함수 본문에서 <code>new Date()</code>, <code>Math.random()</code>, <code>window.innerWidth</code>, <code>localStorage.getItem()</code>으로 분기하는 코드. React 공식 문서는 <code>typeof window !== 'undefined'</code> 같은 환경 분기와 <code>window.matchMedia</code> 같은 브라우저 전용 API도 대표 원인으로 꼽습니다.
- <strong>해결 원칙</strong>: 초기 렌더는 서버·클라이언트가 100% 동일한 결정론적(Deterministic) 값을 반환하게 두고, 브라우저 전용 상태(다크모드 저장값, 로그인 상태, 로컬 북마크 등)는 <code>useEffect</code> 내부에서 마운트 이후 반영합니다. 빌드 타임 데이터도 <code>window.__INITIAL_DATA__</code>처럼 같은 값을 초기 상태로 넘겨야 첫 렌더가 일치합니다.

### 3-2. <code>ReferenceError: window is not defined</code> (방식 A)

<code>renderToString</code>은 Node.js 환경에서 실행되므로 모듈 최상단이나 렌더 본문에서 <code>window</code>, <code>document</code>, <code>navigator</code>에 직접 접근하면 빌드가 즉시 중단됩니다.

- 직접 접근 코드는 <code>if (typeof window !== 'undefined')</code> 가드로 감싸거나 <code>useEffect</code> 안으로 이동합니다.
- 외부 서드파티 라이브러리(캔버스, 지도, 차트, 에디터 등)가 import 시점부터 <code>window</code>를 참조한다면 <code>useEffect</code> 내부 동적 <code>import()</code>로 브라우저 전용 로딩을 분리합니다. <code>React.lazy</code>는 서버 렌더 중에도 해당 컴포넌트를 렌더하면 로드되므로, 서버에서 건너뛰어야 하는 라이브러리는 <code>useEffect</code>와 조합해야 합니다.

### 3-3. 라우트별 Canonical·OG 태그와 끝 슬래시(<code>/</code>) 정합성

프리렌더링으로 <code>dist/about/index.html</code> 폴더 구조를 만들면 <code>/about</code> 요청을 호스팅이 어떻게 처리하는지는 플랫폼마다 다릅니다.

- <strong>GitHub Pages</strong>와 <strong>Nginx</strong>(디렉터리 <code>location</code>)는 <code>/about</code> 요청을 <code>/about/</code>로 <code>301</code> 리다이렉트합니다.
- <strong>Amazon S3 웹사이트 엔드포인트</strong>는 <code>/about</code> 객체를 찾지 못하면 <code>about/index.html</code>을 찾아 <code>302 Found</code>로 <code>/about/</code>을 가리킵니다.
- <strong>Cloudflare Pages</strong> 공식 문서는 <code>/about/index.html</code>을 <code>/about/</code>로 리다이렉트한다고만 설명하며, <code>/about</code>을 <code>/about/</code>로 리다이렉트한다고 보장하지는 않습니다. 매칭되는 파일이 없으면 루트 <code>index.html</code>로 fallback합니다.

따라서 배포 후 <code>curl -I https://example.com/about</code>으로 실제 상태코드와 <code>Location</code> 값을 확인하고, 그 최종 URL 형식에 맞춰 <code>&lt;link rel="canonical"&gt;</code>, <code>og:url</code>, <code>sitemap.xml</code>, 내부 <code>&lt;Link to="..."&gt;</code>를 모두 통일해야 합니다. 끝 슬래시가 붙은 URL이 최종본이라면 모든 내부 링크와 canonical도 끝 슬래시를 포함해야 Google Search Console에서 리디렉션·중복 페이지 신호가 쌓이지 않습니다.

- 빌드 검증 스크립트에서 생성된 모든 <code>dist/&lt;route&gt;/index.html</code>에 고유한 <code>&lt;title&gt;</code>, <code>&lt;meta name="description"&gt;</code>, <code>&lt;link rel="canonical"&gt;</code>이 들어갔는지 자동 체크하면 배포 실수를 막을 수 있습니다.
- Cloudflare Pages처럼 루트 <code>index.html</code>을 SPA fallback으로 내려주는 호스팅에서는 프리렌더된 홈 HTML이 다른 경로 요청에 서빙될 수 있습니다. 2단계 클라이언트 엔트리의 <code>data-prerendered</code> 경로 비교가 이 경우 하이드레이션을 건너뛰고 <code>createRoot</code>로 새로 그리게 해 줍니다.

### 3-4. 헤드리스 프리렌더링 시 API 호출 및 중복 스크립트 차단 (방식 B)

헤드리스 브라우저로 스냅샷을 뜰 때 Google Analytics(GA4), 광고 스크립트, 서드파티 채팅 위젯이 함께 실행되면 <strong>빌드할 때마다 가짜 트래픽이 집계되거나 동적 삽입된 <code>&lt;script&gt;</code> 태그가 정적 HTML에 박혀 런타임에 2중 실행</strong>되는 사고가 발생합니다.

- 프리렌더링 실행 시 커스텀 플래그(예: <code>window.__PRERENDER__ = true</code> 또는 전용 <code>User-Agent</code>)를 주입해 분석·광고·채팅 스크립트 로드를 건너뛰도록 가드를 걸어야 합니다.
- 정적 페이지에 필요한 공개 데이터는 빌드 타임에 JSON 파일로 미리 뽑아두고, 프리렌더링 중에는 외부 API 대신 로컬 정적 데이터를 읽게 하면 빌드 안정성과 속도가 모두 올라갑니다.

---

## 4. 프리렌더링 vs Next.js(SSR) 선택 기준

모든 React CSR 프로젝트에 프리렌더링이 만능은 아닙니다. 아래 기준으로 경계를 그어두면 과잉 설계(Over-engineering)와 뒤늦은 마이그레이션을 모두 피할 수 있습니다.

- <strong>빌드 타임 프리렌더링이 최적인 경우</strong>:
  - 공개 페이지 수가 수십\~수천 개 이내인 서비스(마케팅 랜딩, 제품 소개, 요금제, 기술 문서, 블로그, 도구형 웹 앱).
  - 정적 호스팅(Cloudflare Pages, GitHub Pages, S3/CDN) 인프라를 그대로 유지해 서버 운영비와 장애 포인트를 0에 가깝게 두고 싶은 경우.
  - 기존 Vite + React Router 코드베이스를 최소 변경으로 SEO·OG·LCP만 빠르게 끌어올려야 하는 경우.
- <strong>Next.js 등 SSR/ISR 프레임워크 전환을 검토해야 하는 경우</strong>:
  - 상품·게시물·사용자 프로필 등 동적 URL이 수만 개 이상이고 실시간으로 추가·수정되어 매번 전체 빌드를 돌릴 수 없는 경우.
  - 요청 시점의 쿠키·세션·지역 정보에 따라 서버에서 다른 HTML을 즉시 조립해 내려줘야 하는 경우.

---

## 5. 빌드 후 검증 체크리스트

프리렌더링은 "빌드가 통과했는지"보다 "생성된 HTML이 맞는지"가 중요합니다. 배포 전에 아래 항목을 확인하면 마커 치환 누락이나 메타 태그 오류를 조기에 잡을 수 있습니다.

1. <strong>마커 잔존 여부</strong>: <code>grep -rn "&lt;!--app-" dist</code> 결과가 비어 있어야 합니다. 남아 있으면 마커가 치환되지 않은 것이므로 빌드 스크립트가 실패하도록 검증 로직을 넣어둡니다.
2. <strong>원본 HTML 확인</strong>: <code>python3 -m http.server 4173 -d dist</code>로 <code>dist/</code>를 띄우고 <code>curl -s http://localhost:4173/about/ | grep -E "&lt;title&gt;|canonical|og:url|data-prerendered"</code>처럼 라우트별 메타 태그와 본문이 들어갔는지 확인합니다. 브라우저의 페이지 소스 보기(View Source)에서도 검증합니다.
3. <strong>배포 산출물 분리</strong>: <code>dist-ssr/</code>는 서버 번들이므로 배포 대상에서 제외합니다. <code>dist/</code>만 업로드하는지 배포 스크립트와 <code>.gitignore</code>로 확인합니다.
4. <strong>성능·색인 도구</strong>: Lighthouse나 PageSpeed Insights로 LCP·CLS·INP를 측정하고, Google Search Console URL 검사(실시간 테스트)와 Open Graph 디버거로 색인·공유 미리보기를 확인합니다.
5. <strong>SPA fallback 정책</strong>: GitHub Pages는 매칭되는 파일이 없으면 <code>404.html</code>을 내려주므로 클라이언트 라우팅 fallback이 필요하면 <code>404.html</code>을 따로 준비해야 합니다. Cloudflare Pages는 문서상 매칭 실패 시 루트 <code>index.html</code>로 fallback하며, 이때는 <code>data-prerendered</code> 경로 비교 덕분에 하이드레이션 대신 <code>createRoot</code> 경로를 탑니다.

---

## 자주 묻는 질문 (FAQ)

### Q1. 프리렌더링을 적용하면 React SPA의 빠른 화면 전환(클라이언트 라우팅)이 사라지나요?
사라지지 않습니다. 프리렌더링은 사용자가 처음 URL에 진입했을 때 내려주는 첫 HTML 문서만 미리 채워둘 뿐입니다. 브라우저가 JS 번들을 로드하고 <code>hydrateRoot</code>로 연결을 마치면, 이후 페이지 이동은 기존 React Router 기반의 SPA 클라이언트 라우팅 그대로 부드럽게 동작합니다.

### Q2. <code>react-snap</code>을 지금(2026년) 새로 도입해도 괜찮을까요?
신규 도입은 권장하지 않습니다. <code>react-snap</code>의 마지막 npm 릴리스는 2018년 12월의 1.23.0이고, 2018년 세대인 <code>puppeteer ^1.8.0</code>에 의존합니다. GitHub 저장소도 사실상 2019년 이후 코드 변경이 멈춘 상태라(마지막 커밋은 2022년 README 수정) 최신 Node.js, React 19(<code>hydrateRoot</code>), Vite 8 환경과의 호환성을 기대하기 어렵습니다. 새 프로젝트라면 Vite SSR 빌드 기반의 <code>renderToString</code> 스크립트(방식 A)나 <code>prerenderToNodeStream</code>을 우선 검토하고, 헤드리스 브라우저가 꼭 필요하다면 Playwright 기반 커스텀 후처리 스크립트가 낫습니다. <code>@prerenderer/rollup-plugin</code>은 최신 0.3.12(2024년 5월)가 <code>rollup ^3||^4</code>만 peer로 선언하고 있어, Vite 8(Rolldown 기반)과 Rollup 5 환경에서는 peer 호환성을 먼저 확인해야 합니다.

### Q3. 프리렌더링을 적용했는데도 모바일 LCP가 크게 줄지 않는다면 무엇을 확인해야 하나요?
정적 HTML이 즉시 도착하더라도 <code>&lt;head&gt;</code>에 렌더 블로킹 CSS/웹폰트가 있거나 히어로 이미지가 늦게 발견되면(<code>fetchpriority="high"</code>·preload 누락) LCP가 지연됩니다. <code>width</code>·<code>height</code> 누락은 주로 CLS 원인이므로 React 19에서는 <code>fetchPriority</code> prop과 함께 챙겨야 합니다. 또한 <code>hydrateRoot</code> 시점에 거대한 JS 번들이 메인 스레드를 점유하면 INP가 떨어지므로 라우트 단위 코드 스플리팅(<code>React.lazy</code>)을 점검하되, <code>renderToString</code>은 Suspense fallback을 정적 HTML에 그대로 굳히므로 lazy 경계가 있는 라우트는 빌드 타임에 미리 로드하거나 <code>prerenderToNodeStream</code>을 검토해야 합니다.

### Q4. 프리렌더링된 HTML에 로그인 사용자 정보나 개인화 UI가 포함되면 어떻게 하나요?
빌드 타임 HTML은 모든 방문자에게 동일하게 배포되는 공용 정적 파일이므로, 절대 인증 토큰이나 특정 사용자의 개인 데이터가 포함되어서는 안 됩니다. 공용 레이아웃과 SEO 핵심 콘텐츠만 프리렌더링하고, 로그인 상태·장바구니·개인 추천 영역은 클라이언트 마운트 이후(<code>useEffect</code>) 안전하게 불러오는 하이브리드 구조로 분리해야 합니다.

---

> <strong>참고 자료 (기준일: 2026년 12월 27일)</strong>
>
> - [Vite 공식 문서 — Server-Side Rendering (SSR) & Pre-Rendering (SSG)](https://vite.dev/guide/ssr.html)
> - [Vite 공식 React SSR 예제 — create-vite-extra template-ssr-react](https://github.com/bluwy/create-vite-extra/tree/master/template-ssr-react)
> - [React 공식 문서 — `renderToString` (`react-dom/server`)](https://react.dev/reference/react-dom/server/renderToString)
> - [React 공식 문서 — `prerenderToNodeStream` (`react-dom/static`)](https://react.dev/reference/react-dom/static/prerenderToNodeStream)
> - [React 공식 문서 — `hydrateRoot` (`react-dom/client`)](https://react.dev/reference/react-dom/client/hydrateRoot)
> - [React Router 공식 문서 — Declarative routing](https://reactrouter.com/start/declarative/routing)
> - [Google Search Central — JavaScript SEO 기본 사항 이해하기](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
> - [Vercel — The rise of the AI crawler (2024-12-17)](https://vercel.com/blog/the-rise-of-the-ai-crawler)
> - [Amazon S3 공식 문서 — Configuring an index document](https://docs.aws.amazon.com/AmazonS3/latest/userguide/IndexDocumentSupport.html)
> - [Nginx 공식 문서 — ngx_http_core_module](https://nginx.org/en/docs/http/ngx_http_core_module.html)
> - [Cloudflare Pages 공식 문서 — Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)
> - [GitHub — react-snap 저장소](https://github.com/stereobooster/react-snap)
> - 관련 글: <a href="/posts/20260805-1-seo-geo-ai-search-strategy/">SEO·GEO AI 검색 최적화 전략 가이드</a>, <a href="/posts/20261026-1-webfont-import-lcp-render-blocking/">웹폰트 @import와 LCP 렌더 블로킹 개선기</a>, <a href="/posts/20261114-1-cloudflare-speed-recommended-settings-static-blog/">정적 블로그를 위한 Cloudflare Speed 권장 설정</a>
