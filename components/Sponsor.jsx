import { useState } from 'react';
import { COUPANG_AFFILIATE_PAUSED } from '@/lib/coupangWidget';
import styles from '@/styles/sponsor.module.css';

const KAKAOPAY_DIRECT_URL = "https://qr.kakaopay.com/281006011116104911007615";

export default function Sponsor({ title = "따뜻한 커피 한 잔으로 응원하기", desc }) {
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (COUPANG_AFFILIATE_PAUSED) return null;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(KAKAOPAY_DIRECT_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className={styles.sponsorCard} aria-label="블로그 후원하기">
      <div className={styles.sponsorHeader}>
        <span className={styles.sponsorIcon}>☕</span>
        <h3 className={styles.sponsorTitle}>{title}</h3>
      </div>
      <p className={styles.sponsorDesc}>
        {desc || "이 글이 도움이 되셨나요? 커피 한 잔의 따뜻한 응원은 실수하고 배우며, 사람의 온기를 담은 기록을 꾸준히 이어가는 데 큰 힘이 됩니다."}
      </p>

      {/* Official GitHub Sponsors Card */}
      <div className={styles.githubCardFrame} style={{ marginBottom: '20px' }}>
        <iframe
          src="https://github.com/sponsors/seodaeya/card"
          title="Sponsor seodaeya"
          height="225"
          width="600"
          loading="lazy"
          className={styles.githubCardIframe}
        />
      </div>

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
          >
            <path d="M12 3c-5.523 0-10 3.582-10 8 0 2.85 1.875 5.347 4.717 6.726l-1.196 4.385c-.105.385.312.695.65.475l5.244-3.486c.193.013.388.02.585.02 5.523 0 10-3.582 10-8s-4.477-8-10-8z"/>
          </svg>
          {isQrOpen ? '카카오페이 QR 닫기' : '카카오페이 후원'}
        </button>
      </div>

      {/* In-Place QR & Mobile Link Unfold */}
      {isQrOpen && (
        <div className={styles.inlineQrWrapper}>
          <div className={styles.qrBox}>
            <h4 className={styles.qrTitle}>💛 카카오페이 간편 송금</h4>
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
              <span>📲</span> 모바일 카카오페이 송금 바로가기
            </a>

            <div style={{ margin: '8px 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              - 또는 PC에서 QR 스캔 -
            </div>

            {/* QR Code for PC/Desktop */}
            <div className={styles.qrImageFrame}>
              <img 
                src="/kakaopay-qr.png" 
                alt="카카오페이 송금 QR 코드" 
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
