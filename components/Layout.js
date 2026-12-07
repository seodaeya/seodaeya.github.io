import { useEffect, useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import CoupangSideBanner from './CoupangSideBanner';
import FloatingBookmarkBanner from './FloatingBookmarkBanner';
import SeasonalEffect from './SeasonalEffect';
import { isAdminNoAds } from '@/lib/adPolicy';
import { COUPANG_AFFILIATE_PAUSED } from '@/lib/coupangWidget';
import styles from '@/styles/layout.module.css';

export default function Layout({ children }) {
  const [adminNoAds, setAdminNoAds] = useState(false);

  useEffect(() => {
    if (isAdminNoAds()) setAdminNoAds(true);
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
      <SeasonalEffect />
    </>
  );
}
