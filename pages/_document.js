import { Html, Head, Main, NextScript } from 'next/document';
import { ADMIN_NOADS_DURATION_MS, ADMIN_NOADS_KEY } from '@/lib/adminNoAds.mjs';

export default function Document() {
  return (
    <Html lang="ko" data-scroll-behavior="smooth">
      <Head>
        {/* Google AdSense Account Verification Meta (Script is conditionally loaded in SEO.js only on indexable pages) */}
        <meta name="google-adsense-account" content="ca-pub-9646087317436086" />

        {/* Monetag 개별 존 2종 (Vignette + In-Page Push, OnClick Popunder 제외 · 운영자 1시간 차단 + 초기 FCP/LCP 보호 지연 로드) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k=${JSON.stringify(ADMIN_NOADS_KEY)};var u=new URL(window.location.href);var found=null;u.searchParams.forEach(function(v,key){if(key.toLowerCase()==='isadmin'){found={key:key,val:String(v).toLowerCase()};}});if(found){if(found.val==='true'||found.val==='1'){localStorage.setItem(k,String(Date.now()+${ADMIN_NOADS_DURATION_MS}));}else if(found.val==='false'||found.val==='0'){localStorage.removeItem(k);}u.searchParams.delete(found.key);window.history.replaceState(null,'',u.pathname+(u.search||'')+(u.hash||''));}var expiresAt=Number(localStorage.getItem(k));if(Number.isSafeInteger(expiresAt)&&expiresAt>Date.now())return;localStorage.removeItem(k);}catch(e){}var loaded=false;function loadMonetag(){if(loaded)return;loaded=true;var zones=[{zone:'12439896',src:'https://n6wxm.com/vignette.min.js'},{zone:'12439898',src:'https://nap5k.com/tag.min.js'}];var target=document.head||document.documentElement;zones.forEach(function(z){var s=document.createElement('script');s.dataset.zone=z.zone;s.src=z.src;s.async=true;s.setAttribute('data-cfasync','false');target.appendChild(s);});}var evs=['scroll','touchstart','pointerdown','keydown'];for(var i=0;i<evs.length;i++){window.addEventListener(evs[i],loadMonetag,{passive:true,once:true});}window.addEventListener('load',function(){if('requestIdleCallback' in window){requestIdleCallback(function(){setTimeout(loadMonetag,4000);},{timeout:6000});}else{setTimeout(loadMonetag,4000);}},{once:true});})();`,
          }}
        />

        {/* Static Hosting Security Meta Directives */}
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />

        {/*
          웹폰트 로딩.
          <link rel="stylesheet">를 기본값으로 두면 cross-origin 폰트 CSS(fonts.googleapis.com)와
          80KB .woff2 파일(fonts.gstatic.com)이 초기 렌더 차단 경로에 포함되어 모바일 FCP/LCP를 지연시킵니다.
          media="print"로 비차단 로드한 뒤 첫 페인트 직후 media="all"로 전환하여 렌더링 차단을 제거합니다.
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          id="google-fonts-css"
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&display=swap"
          media="print"
        />
        <link
          id="pretendard-fonts-css"
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
          media="print"
        />
        <noscript>
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&display=swap"
          />
          <link
            rel="stylesheet"
            href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
          />
        </noscript>

      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
