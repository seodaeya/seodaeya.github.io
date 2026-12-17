import Link from 'next/link';
import styles from '@/styles/layout.module.css';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.footerContainer}>
        <div className={styles.footerInfo}>
          <p className={styles.footerLogo}>여전히, 나는 사람이다.</p>
          <p className={styles.footerDescription}>
            AI가 세상을 분석하고 답할 때, 한 사람의 시선으로 바라보고 경험한 이야기들을 남깁니다.
            기술, 일상, 그리고 지극히 주관적인 생각들의 기록.
          </p>
          <div style={{ marginTop: '14px' }}>
            <a
              href="https://github.com/sponsors/seodaeya"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub Sponsors에서 서대석(NaRD) 후원하기"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '7px 14px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #db2777, #ec4899)',
                color: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(219, 39, 119, 0.28)',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              <span>GitHub Sponsors</span>
            </a>
          </div>
        </div>

        <div className={styles.footerLinks}>
          <p className={styles.footerLinksHeading}>사이트 안내</p>
          <ul>
            <li>
              <Link href="/about/" prefetch={false}>블로그 소개</Link>
            </li>
            <li>
              <Link href="/contact/" prefetch={false}>연락처</Link>
            </li>
            <li>
              <Link href="/privacy/" prefetch={false}>개인정보처리방침</Link>
            </li>
            <li>
              <a 
                href="https://www.youtube.com/@Na.R.D." 
                target="_blank" 
                rel="noopener noreferrer"
              >
                유튜브 채널 (@Na.R.D.)
              </a>
            </li>
            <li>
              <a 
                href="https://www.instagram.com/nard_log/" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Instagram (@nard_log)
              </a>
            </li>
            <li>
              <a 
                href="https://www.threads.com/@nard_log" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                Threads (@nard_log)
              </a>
            </li>
            <li>
              <a 
                href="https://github.com/seodaeya" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                GitHub
              </a>
            </li>
            <li>
              <a href="mailto:seodaeya@gmail.com" className={styles.footerEmailLink}>
                ✉️ 문의: seodaeya@gmail.com
              </a>
            </li>
            <li>
              <a href="/rss.xml" target="_blank" rel="noopener noreferrer" className={styles.footerRssLink}>
                📡 RSS 피드 구독
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className={styles.footerBottom}>
        <p suppressHydrationWarning>© {currentYear} NaRD. All rights reserved. | Built with Next.js & Human Spirit</p>
      </div>
    </footer>
  );
}
