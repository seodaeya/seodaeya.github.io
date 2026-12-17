import { useState } from 'react';
import { COUPANG_AFFILIATE_PAUSED } from '@/lib/coupangWidget';
import styles from '@/styles/sponsor.module.css';

const KAKAOPAY_DIRECT_URL = "https://qr.kakaopay.com/281006011116104911007615";
const GITHUB_SPONSORS_URL = "https://github.com/sponsors/seodaeya";

export default function Sponsor({ title = "따뜻한 커피 한 잔으로 응원하기", desc }) {
  const [isQrOpen, setIsQrOpen] = useState(false);

  if (COUPANG_AFFILIATE_PAUSED) return null;

  return (
    <section className={styles.sponsorCard} aria-label="블로그 후원하기">
      <div className={styles.sponsorHeader}>
        <span className={styles.sponsorIconBadge} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </span>
        <h3 className={styles.sponsorTitle}>{title.replace(/\s*☕\s*/g, '')}</h3>
      </div>

      <p className={styles.sponsorDesc}>
        {desc || "이 글이 도움이 되셨나요? 따뜻한 응원은 오픈소스 프로젝트와 기술·일상 기록을 꾸준히 이어가는 데 큰 힘이 됩니다."}
      </p>

      {/* Native Bespoke GitHub Sponsors Profile Card */}
      <a
        href={GITHUB_SPONSORS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.ghProfileCard}
        aria-label="GitHub Sponsors에서 서대석(NaRD) 후원하기"
      >
        <div className={styles.ghProfileLeft}>
          <div className={styles.ghAvatarRing}>
            <img
              src="/na_rd.jpeg"
              alt="NaRD 프로필"
              width="48"
              height="48"
              loading="lazy"
              decoding="async"
              className={styles.ghAvatar}
            />
          </div>
          <div className={styles.ghProfileMeta}>
            <div className={styles.ghProfileNameRow}>
              <strong className={styles.ghProfileName}>서대석 (NaRD)</strong>
              <span className={styles.ghProfileBadge}>GitHub Sponsors</span>
            </div>
            <p className={styles.ghProfileBio}>
              오픈소스 프로젝트와 nardlog.com 기술·일상 아카이브를 응원해 주세요
            </p>
          </div>
        </div>
        <span className={styles.ghSponsorCta}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          <span>후원하기</span>
        </span>
      </a>

      <div className={styles.sponsorActions}>
        {/* KakaoPay Toggle Button */}
        <button 
          type="button"
          className={`${styles.kakaoPayButton} ${isQrOpen ? styles.kakaoPayButtonActive : ''}`}
          onClick={() => setIsQrOpen(!isQrOpen)}
          aria-expanded={isQrOpen}
          aria-label="카카오페이 QR 코드 펼치기"
        >
          <svg 
            className={styles.kakaoIcon} 
            viewBox="0 0 24 24" 
            fill="#191919"
            aria-hidden="true"
          >
            <path d="M12 3c-5.523 0-10 3.582-10 8 0 2.85 1.875 5.347 4.717 6.726l-1.196 4.385c-.105.385.312.695.65.475l5.244-3.486c.193.013.388.02.585.02 5.523 0 10-3.582 10-8s-4.477-8-10-8z"/>
          </svg>
          {isQrOpen ? '카카오페이 QR 닫기' : '카카오페이 간편 후원'}
        </button>
      </div>

      {/* In-Place QR & Mobile Link Unfold */}
      {isQrOpen && (
        <div className={styles.inlineQrWrapper}>
          <div className={styles.qrBox}>
            <h4 className={styles.qrTitle}>카카오페이 간편 송금</h4>
            <p className={styles.qrSubtitle}>
              <strong>스마트폰</strong>에서는 아래 바로가기 버튼을 누르면 카카오페이로 즉시 연결됩니다.
            </p>

            {/* Mobile Direct Deep-link Button */}
            <a 
              href={KAKAOPAY_DIRECT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.directMobileButton}
            >
              모바일 카카오페이 송금 바로가기 →
            </a>

            <div style={{ margin: '8px 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              또는 PC에서 QR 스캔
            </div>

            {/* QR Code for PC/Desktop */}
            <div className={styles.qrImageFrame}>
              <img 
                src="/kakaopay-qr.png" 
                alt="카카오페이 송금 QR 코드" 
                width="180"
                height="180"
                className={styles.qrImage}
              />
            </div>

            <p className={styles.qrGuideText}>
              소중한 응원은 더 깊이 있는 지식 공유와<br />
              따뜻한 일상 아카이빙을 위해 감사히 사용하겠습니다.
            </p>

            <button 
              type="button" 
              className={styles.qrCloseTextBtn}
              onClick={() => setIsQrOpen(false)}
            >
              QR 접기 ✕
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
