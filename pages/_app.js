import { useEffect } from 'react';
import { useRouter } from 'next/router';
import '@/styles/globals.css';
import Layout from '@/components/Layout';
import Head from 'next/head';

export default function App({ Component, pageProps }) {
  const router = useRouter();

  useEffect(() => {
    // 1. 페이지 전환 시 즉시 상단 스크롤 처리
    const handleStart = (url) => {
      if (url.includes('#')) return;
      
      document.documentElement.style.scrollBehavior = 'auto';
      document.body.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    const handleComplete = (url) => {
      // GA4 SPA Pageview 자동 전송 (Next.js 클라이언트 사이드 라우트 변경 감지)
      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-QEKBH49RMK';
        window.gtag('config', gaId, {
          page_path: url,
        });
      }

      if (url.includes('#')) return;

      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      setTimeout(() => {
        document.documentElement.style.scrollBehavior = '';
        document.body.style.scrollBehavior = '';
      }, 50);
    };

    router.events.on('routeChangeStart', handleStart);
    router.events.on('routeChangeComplete', handleComplete);

    // 2. View Transitions API를 활용한 자연스러운 화면 전환 (Progressive Enhancement)
    const originalPush = router.push;
    const originalReplace = router.replace;

    if (typeof window !== 'undefined' && document.startViewTransition) {
      router.push = async (...args) => {
        return new Promise((resolve, reject) => {
          document.startViewTransition(async () => {
            try {
              await originalPush.apply(router, args);
              resolve();
            } catch (err) {
              reject(err);
            }
          });
        });
      };

      router.replace = async (...args) => {
        return new Promise((resolve, reject) => {
          document.startViewTransition(async () => {
            try {
              await originalReplace.apply(router, args);
              resolve();
            } catch (err) {
              reject(err);
            }
          });
        });
      };
    }
    
    return () => {
      router.events.off('routeChangeStart', handleStart);
      router.events.off('routeChangeComplete', handleComplete);
      router.push = originalPush;
      router.replace = originalReplace;
    };
  }, [router]);
  // 로컬 스토리지와 OS 설정을 확인하여 첫 로드 시 화면 깜빡임을 방지하는 블로킹 스크립트
  const themeInitScript = `
    (function() {
      try {
        var theme = localStorage.getItem('theme');
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        // 라이트 모드로 설정되었거나, 설정이 없고 OS 기본이 다크가 아닐 경우 light 클래스 추가
        if (theme === 'light' || (!theme && !prefersDark)) {
          document.documentElement.classList.add('light');
        } else {
          document.documentElement.classList.remove('light');
        }
      } catch (e) {}
    })();
  `;

  return (
    <>
      <Head>
        {/* 테마 감지 인라인 스크립트 (FOUC 방지) */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* 웹폰트 비차단 활성화 및 Microsoft Clarity 지연 로드 (초기 FCP/LCP 대역폭 및 메인 스레드 경합 방지) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function activateFonts() {
                  var fl = document.getElementById('google-fonts-css');
                  if (fl && fl.media !== 'all') fl.media = 'all';
                  var pl = document.getElementById('pretendard-fonts-css');
                  if (pl && pl.media !== 'all') pl.media = 'all';
                }
                if (document.readyState === 'complete') {
                  if ('requestIdleCallback' in window) {
                    requestIdleCallback(activateFonts);
                  } else {
                    setTimeout(activateFonts, 1200);
                  }
                } else {
                  window.addEventListener('load', function() {
                    if ('requestIdleCallback' in window) {
                      requestIdleCallback(activateFonts);
                    } else {
                      setTimeout(activateFonts, 1200);
                    }
                  }, { once: true });
                }

                var clarityLoaded = false;
                function initClarity() {
                  if (clarityLoaded) return;
                  clarityLoaded = true;
                  (function(c,l,a,r,i,t,y){
                      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i+"?ref=bwt";
                      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                  })(window, document, "clarity", "script", "xc3emzy1ib");
                }
                var evs = ['scroll', 'touchstart', 'pointerdown', 'mousemove', 'keydown'];
                for (var i = 0; i < evs.length; i++) {
                  window.addEventListener(evs[i], initClarity, { passive: true, once: true });
                }
                window.addEventListener('load', function() {
                  if ('requestIdleCallback' in window) {
                    requestIdleCallback(function() {
                      setTimeout(initClarity, 7000);
                    }, { timeout: 9000 });
                  } else {
                    setTimeout(initClarity, 7000);
                  }
                }, { once: true });
              })();
            `
          }}
        />
      </Head>
      <Layout>
        {/* 페이지 진입 시 부드러운 페이드인 애니메이션 적용 */}
        <div className="page-reveal" key={Component.name}>
          <Component {...pageProps} />
        </div>
      </Layout>
    </>
  );
}
