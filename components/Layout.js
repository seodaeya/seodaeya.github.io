import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Header from './Header';
import Footer from './Footer';
import CoupangSideBanner from './CoupangSideBanner';
import FloatingBookmarkBanner from './FloatingBookmarkBanner';
import { isAdminNoAds } from '@/lib/adPolicy';
import { COUPANG_AFFILIATE_PAUSED } from '@/lib/coupangWidget';
import styles from '@/styles/layout.module.css';

const SeasonalEffect = dynamic(() => import('./SeasonalEffect'), { ssr: false });

export default function Layout({ children }) {
  const [adminNoAds, setAdminNoAds] = useState(false);
  const [showSeasonal, setShowSeasonal] = useState(false);

  useEffect(() => {
    if (isAdminNoAds()) setAdminNoAds(true);

    // 초기 FCP/LCP·TBT 보호: 첫 사용자 상호작용 또는 페이지 로드 후 유휴 시점에 캔버스 효과 마운트
    let activated = false;
    let timerId = null;
    const activate = () => {
      if (activated) return;
      activated = true;
      setShowSeasonal(true);
    };

    const events = ['scroll', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, activate, { passive: true, once: true }));

    const scheduleIdle = () => {
      timerId = window.setTimeout(activate, 3500);
    };
    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, activate));
      window.removeEventListener('load', scheduleIdle);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  return (
    <>
      <div
        className={styles.layout}
        data-adsense-review={COUPANG_AFFILIATE_PAUSED ? 'true' : undefined}
        data-admin-noads={adminNoAds ? 'true' : undefined}
      >
        <Header />
        <main className={styles.main}>{children}</main>
        <Footer />
      </div>
      {/*
        좌측 여백 배너 및 우측 하단 플로팅 배너는 `.layout` 바깥에 둔다.
        `.layout` 의 overflow-x: clip 과 main 내부 transform 애니메이션에 영향을 받지 않아야
        position: fixed 가 뷰포트 기준으로 정확히 동작한다.
      */}
      <CoupangSideBanner />
      <FloatingBookmarkBanner />
      {showSeasonal && <SeasonalEffect />}
    </>
  );
}
