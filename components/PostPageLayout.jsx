import Link from 'next/link';
import { SITE_URL, toCategorySlug } from '@/lib/site';
import SEO from '@/components/SEO';
import Comments from '@/components/Comments';
import Sponsor from '@/components/Sponsor';
import CoupangCarousel from '@/components/CoupangCarousel';
import Breadcrumbs from '@/components/Breadcrumbs';
import TOC from '@/components/TOC';
import SeriesNav from '@/components/SeriesNav';
import BookmarkButton from '@/components/BookmarkButton';
import FontSizeControl from '@/components/FontSizeControl';
import SmartRandomWidget from '@/components/SmartRandomWidget';
import { useTrackReading, useReadPostsSet, isContentRead } from '@/lib/readingHistory';
import { loadMermaid, isLightTheme, getMermaidConfig, adaptMermaidSourceForTheme } from '@/lib/mermaidClient';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import styles from '@/styles/post.module.css';

/**
 * SEO·GEO(첫 화면·도입부 보호)와 클릭률의 균형을 맞추기 위해
 * 본문 <h2> 개수에 따라 자연스러운 섹션 경계로 HTML을 분할한다.
 * - <h2> 5개 이상(긴 글): 1번 섹션 직후(2번째 <h2> 앞) + 후반부(~70% <h2> 앞) 2개 슬롯
 * - <h2> 3~4개(중간 글): 중앙 <h2> 앞 1개 슬롯
 * - <h2> 2개 이하(짧은 글): 본문 내 삽입 없음 (하단 슬롯만 노출)
 */
function splitContentForInArticleBanners(html) {
  if (!html || typeof html !== 'string') return [{ html: html || '', bannerLabel: null }];
  const matches = Array.from(html.matchAll(/<h2(?:\s|>)/gi));
  if (matches.length < 3) return [{ html, bannerLabel: null }];

  const splitPoints = [];
  if (matches.length >= 5) {
    const firstIdx = matches[1].index;
    const secondHeadingOrder = Math.max(3, Math.floor(matches.length * 0.7));
    const secondIdx = matches[Math.min(secondHeadingOrder, matches.length - 1)].index;
    splitPoints.push({ index: firstIdx, label: '쿠팡 파트너스 추천 상품 (본문 초반)' });
    if (secondIdx > firstIdx) {
      splitPoints.push({ index: secondIdx, label: '쿠팡 파트너스 추천 상품 (본문 후반)' });
    }
  } else {
    splitPoints.push({
      index: matches[Math.floor(matches.length / 2)].index,
      label: '쿠팡 파트너스 추천 상품 (본문 중간)',
    });
  }

  const segments = [];
  let cursor = 0;
  splitPoints.forEach((pt) => {
    segments.push({ html: html.slice(cursor, pt.index), bannerLabel: pt.label });
    cursor = pt.index;
  });
  segments.push({ html: html.slice(cursor), bannerLabel: null });
  return segments;
}

const PostContent = React.memo(function PostContent({ content }) {
  const segments = React.useMemo(
    () => splitContentForInArticleBanners(content),
    [content]
  );

  return (
    <div id="post-content" className={styles.content}>
      {segments.map((seg, idx) => (
        <React.Fragment key={idx}>
          <div dangerouslySetInnerHTML={{ __html: seg.html }} />
          {seg.bannerLabel && <CoupangCarousel ariaLabel={seg.bannerLabel} />}
        </React.Fragment>
      ))}
    </div>
  );
});

function ReadingProgressBar() {
  const [readingProgress, setReadingProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollTop || document.body.scrollTop;
      const windowHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (windowHeight > 0) {
        setReadingProgress((totalScroll / windowHeight) * 100);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div
      className={styles.readingProgressBar}
      style={{ width: `${readingProgress}%` }}
      role="progressbar"
      aria-valuenow={Math.round(readingProgress)}
      aria-valuemin="0"
      aria-valuemax="100"
    />
  );
}

export default function PostPageLayout({
  id,
  frontmatter,
  contentHtml,
  excerpt,
  readingTime,
  prevPost,
  nextPost,
  relatedPosts,
  seriesNav,
  views,
  canonicalId,
  dateModified,
  faqItems,
}) {
  const postId = canonicalId || id;
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedInsta, setCopiedInsta] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = React.useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  useTrackReading(`posts/${postId}`);
  const readSet = useReadPostsSet();

  const openLightbox = (src, alt) => {
    setLightboxImg({ src, alt });
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const closeLightbox = () => {
    setLightboxImg(null);
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
    setIsDragging(false);
  };

  const clampZoom = (val) => Math.min(3, Math.max(0.5, Number(val.toFixed(2))));

  const handleZoomIn = (e) => {
    e?.stopPropagation();
    setZoomScale((prev) => clampZoom(prev + 0.4));
  };

  const handleZoomOut = (e) => {
    e?.stopPropagation();
    setZoomScale((prev) => {
      const next = clampZoom(prev - 0.4);
      if (next <= 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handleZoomReset = (e) => {
    e?.stopPropagation();
    setZoomScale(1);
    setPanOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    const contentEl = document.getElementById('post-content');
    const handleImgClick = (e) => {
      const target = e.target;
      if (target && target.tagName === 'IMG' && target.src) {
        openLightbox(target.src, target.alt || '');
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') closeLightbox();
    };
    contentEl?.addEventListener('click', handleImgClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      contentEl?.removeEventListener('click', handleImgClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [id]);

  useEffect(() => {
    if (!lightboxImg) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxImg]);

  useEffect(() => {
    // 1. Wrap any remaining tables into isolated scroll containers
    const rawTables = document.querySelectorAll('#post-content table');
    rawTables.forEach((table) => {
      if (
        !table.parentElement.classList.contains('table-responsive-wrapper') &&
        !table.parentElement.classList.contains(styles.tableResponsiveWrapper)
      ) {
        const wrapper = document.createElement('div');
        wrapper.className = styles.tableResponsiveWrapper || 'table-responsive-wrapper';
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
      }
    });

    // 2. Auto-inject 1-Click Copy Buttons into code blocks
    const preBlocks = document.querySelectorAll('#post-content pre');
    preBlocks.forEach((pre) => {
      if (
        pre.closest('.mermaid') ||
        pre.querySelector('.language-mermaid') ||
        pre.parentElement.classList.contains(styles.codeBlockWrapper)
      ) {
        return;
      }
      const wrapper = document.createElement('div');
      wrapper.className = styles.codeBlockWrapper;

      const COPY_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
      const CHECK_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
      const ERROR_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = styles.copyCodeBtn;
      copyBtn.innerHTML = `${COPY_ICON_SVG}<span>복사</span>`;
      copyBtn.setAttribute('aria-label', '코드 복사');

      copyBtn.onclick = async () => {
        try {
          const codeText = pre.querySelector('code')?.innerText || pre.innerText;
          await navigator.clipboard.writeText(codeText);
          copyBtn.innerHTML = `${CHECK_ICON_SVG}<span>복사됨</span>`;
          copyBtn.classList.add(styles.copyCodeBtnCopied);
          setTimeout(() => {
            copyBtn.innerHTML = `${COPY_ICON_SVG}<span>복사</span>`;
            copyBtn.classList.remove(styles.copyCodeBtnCopied);
          }, 2000);
        } catch (err) {
          copyBtn.innerHTML = `${ERROR_ICON_SVG}<span>실패</span>`;
        }
      };

      const codeEl = pre.querySelector('code');
      const langMatch = codeEl?.className?.match(/(?:language|lang)-([a-zA-Z0-9_+#-]+)/);
      const langLabel = langMatch ? langMatch[1].toUpperCase() : 'CODE';

      const header = document.createElement('div');
      header.className = styles.codeBlockHeader;

      const langSpan = document.createElement('span');
      langSpan.className = styles.codeBlockLang;
      langSpan.textContent = langLabel;

      header.appendChild(langSpan);
      header.appendChild(copyBtn);

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });

    // 3. Auto-render Mermaid diagrams if present
    //    다이어그램이 화면 근처에 들어올 때만 npm mermaid(ESM)를 동적 import한다.
    //    CDN UMD 빌드(약 1MB gzip) 대신 webpack이 분할한 flowchart 청크만 받는다.
    const mermaidBlocks = document.querySelectorAll('pre code.language-mermaid, pre code.lang-mermaid');
    let mermaidCleanup = null;

    if (mermaidBlocks.length > 0) {
      let started = false;
      let cancelled = false;
      let observer = null;
      let themeObserver = null;
      let renderedNodes = [];
      let lastIsLight = isLightTheme();

      const runMermaidNodes = async (mermaid, nodes, isLight) => {
        mermaid.initialize(getMermaidConfig(isLight));
        nodes.forEach((div) => {
          const rawCode = div.dataset.mermaidSrc || '';
          div.removeAttribute('data-processed');
          div.innerHTML = '';
          div.textContent = adaptMermaidSourceForTheme(rawCode, isLight);
        });
        await mermaid.run({ nodes });
      };

      const renderMermaid = async () => {
        if (started || cancelled) return;
        started = true;

        try {
          const mermaid = await loadMermaid();
          if (cancelled) return;

          const currentIsLight = isLightTheme();
          lastIsLight = currentIsLight;

          const nodes = [];
          document
            .querySelectorAll('pre code.language-mermaid, pre code.lang-mermaid')
            .forEach((block) => {
              const pre = block.parentElement;
              const rawCode = block.textContent.trim();
              const div = document.createElement('div');
              div.className = 'mermaid';
              div.dataset.mermaidSrc = rawCode;
              div.style.textAlign = 'center';
              div.style.margin = '20px 0';
              pre.parentNode.replaceChild(div, pre);
              nodes.push(div);
            });

          renderedNodes = nodes;
          await runMermaidNodes(mermaid, nodes, currentIsLight);

          if (!cancelled && typeof MutationObserver !== 'undefined') {
            themeObserver = new MutationObserver(() => {
              const nextIsLight = isLightTheme();
              if (nextIsLight === lastIsLight || cancelled || renderedNodes.length === 0) return;
              lastIsLight = nextIsLight;
              runMermaidNodes(mermaid, renderedNodes, nextIsLight).catch((err) => {
                console.warn('[mermaid] 테마 전환 재렌더링 실패:', err);
              });
            });
            themeObserver.observe(document.documentElement, {
              attributes: true,
              attributeFilter: ['class'],
            });
          }
        } catch (err) {
          console.warn('[mermaid] 다이어그램 렌더링을 건너뜁니다:', err);
        }
      };

      const firstBlock = mermaidBlocks[0];
      const firstPre = firstBlock.closest('pre');

      if ('IntersectionObserver' in window && firstPre) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              observer.disconnect();
              renderMermaid();
            }
          },
          { rootMargin: '800px 0px' }
        );
        observer.observe(firstPre);
      } else {
        renderMermaid();
      }

      mermaidCleanup = () => {
        cancelled = true;
        observer?.disconnect();
        themeObserver?.disconnect();
      };
    }

    return () => {
      mermaidCleanup?.();
    };
  }, [id, contentHtml]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const handleKakaoShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = frontmatter.title || '아티클';
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: excerpt,
          url: shareUrl,
        });
        return;
      } catch (err) {}
    }
    window.open(
      `https://sharer.kakao.com/talk/friends/picker/link?url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'width=450,height=600'
    );
  };

  const handleInstagramShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = frontmatter.title || '아티클';
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          url: shareUrl,
        });
        return;
      } catch (err) {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedInsta(true);
      setTimeout(() => setCopiedInsta(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return '';
    const match = dateStr.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (match) {
      const [, year, month, day] = match;
      return `${year}년 ${parseInt(month, 10)}월 ${parseInt(day, 10)}일`;
    }
    return dateStr;
  };

  return (
    <>
      <SEO
        title={frontmatter.title}
        description={excerpt}
        excerpt={excerpt}
        category={frontmatter.category}
        image={frontmatter.image}
        url={`/posts/${postId}/`}
        type="article"
        date={frontmatter.date}
        dateModified={dateModified}
        noindex={frontmatter.noindex === true}
        faqItems={faqItems}
      />

      {/* Reading Progress Bar (Fixed Top) */}
      <ReadingProgressBar />

      <div className={styles.postWrapper}>
        <article className={styles.articleBody}>
          {/* Breadcrumbs Navigation */}
          <Breadcrumbs category={frontmatter.category} title={frontmatter.title} />

          {/* Back Link */}
          <div className={styles.backLinkArea}>
            <Link href="/" className={styles.backLink}>
              ← 홈으로 돌아가기
            </Link>
          </div>

          {/* Post Header */}
          <header className={styles.postHeader}>
            {frontmatter.category && (
              <Link
                href={`/categories/${toCategorySlug(frontmatter.category)}/`}
                className="category-badge"
                style={{ marginBottom: '16px' }}
              >
                {frontmatter.category}
              </Link>
            )}
            <h1 className={styles.title}>{frontmatter.title}</h1>
            <div className={styles.metaInfo}>
              <span className={styles.metaItem}>
                작성일: <time>{formatDate(frontmatter.date)}</time>
              </span>
              {dateModified && dateModified.slice(0, 10) !== String(frontmatter.date || '').slice(0, 10) && (
                <>
                  <span className={styles.metaSeparator}>|</span>
                  <span className={styles.metaItem}>
                    최종 수정일: <time>{formatDate(dateModified)}</time>
                  </span>
                </>
              )}
              <span className={styles.metaSeparator}>|</span>
              <span className={styles.metaItem}>작성자: NaRD</span>
              <span className={styles.metaSeparator}>|</span>
              <span className={styles.metaItem} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                읽는 시간: 약 {readingTime}분
              </span>
              {views != null && (
                <>
                  <span className={styles.metaSeparator}>|</span>
                  <span className={styles.metaItem} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    조회수: 약 {views.toLocaleString()}회
                  </span>
                </>
              )}
            </div>
            {/* 독서 도구: 북마크 저장 + 글꼴 크기 조절 (로컬 저장, 로그인 불필요) */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '14px', flexWrap: 'wrap' }}>
              <BookmarkButton id={postId} title={frontmatter.title} />
              <FontSizeControl />
            </div>
          </header>

          {/* 핵심 요약 (Quick Summary) — 보일러플레이트 없는 순수 팩트 요약 카드 */}
          {excerpt && (
            <aside className={styles.aiSummaryBox} aria-label="핵심 요약">
              <div className={styles.aiSummaryTitle}>
                <svg className={styles.aiIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="8" y1="6" x2="21" y2="6" />
                  <line x1="8" y1="12" x2="21" y2="12" />
                  <line x1="8" y1="18" x2="21" y2="18" />
                  <line x1="3" y1="6" x2="3.01" y2="6" />
                  <line x1="3" y1="12" x2="3.01" y2="12" />
                  <line x1="3" y1="18" x2="3.01" y2="18" />
                </svg>
                <strong>핵심 요약 (Quick Summary)</strong>
              </div>
              <p className={styles.aiSummaryText} style={{ margin: 0 }}>
                {excerpt}
              </p>
            </aside>
          )}

          {/* Post Content (첫 화면·도입부 보호 후 글 길이에 맞춰 본문 내 배너 자동 배치) */}
          <PostContent content={contentHtml} />

          {/* 시리즈 연재 네비게이션 */}
          {seriesNav && (
            <SeriesNav title={seriesNav.title} posts={seriesNav.posts} currentId={postId} />
          )}

          {/* 쿠팡 파트너스 캐러셀 (본문 종료 직후 하단) */}
          <CoupangCarousel ariaLabel="쿠팡 파트너스 추천 상품 (본문 하단)" />

          {/* Social Share Bar: 100% Official Brand Vector SVGs */}
          <section className={styles.shareSection} aria-label="이 아티클 공유하기">
            <div className={styles.shareLabel}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-light)' }}>
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
              <strong>이 아티클 공유하기</strong>
            </div>
            <div className={styles.shareButtons}>
              {/* 1. 카카오톡 */}
              <button
                type="button"
                className={`${styles.shareBtn} ${styles.shareBtnKakao}`}
                onClick={handleKakaoShare}
                aria-label="카카오톡으로 공유하기"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3c-4.97 0-9 3.185-9 7.115 0 2.557 1.708 4.8 4.27 6.054l-1.085 3.984c-.1.365.31.67.625.46L11.5 17.5c.165.01.332.015.5.015 4.97 0 9-3.185 9-7.115S16.97 3 12 3z" />
                </svg>
                <span>카카오톡</span>
              </button>

              {/* 2. Instagram */}
              <button
                type="button"
                className={`${styles.shareBtn} ${styles.shareBtnInstagram}`}
                onClick={handleInstagramShare}
                aria-label="Instagram으로 공유하기"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span>{copiedInsta ? '스토리 링크 복사됨!' : 'Instagram'}</span>
              </button>

              {/* 3. X */}
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(frontmatter.title || '')}&url=${encodeURIComponent(`${SITE_URL}/posts/${postId}/`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.shareBtn} ${styles.shareBtnX}`}
                aria-label="X로 공유하기"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>X</span>
              </a>

              {/* 4. Threads */}
              <a
                href={`https://service.threads.net/share?text=${encodeURIComponent(`${frontmatter.title || ''} ${SITE_URL}/posts/${postId}/`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.shareBtn} ${styles.shareBtnThreads}`}
                aria-label="Threads로 공유하기"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z" />
                </svg>
                <span>Threads</span>
              </a>

              {/* 5. 링크 복사 */}
              <button
                type="button"
                className={`${styles.shareBtn} ${styles.shareBtnCopy}`}
                onClick={handleCopyUrl}
                aria-label="URL 링크 복사"
              >
                {copiedUrl ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                )}
                <span>{copiedUrl ? '복사 완료!' : '링크 복사'}</span>
              </button>
            </div>
          </section>

          {/* Sponsor KakaoPay Support Box */}
          <Sponsor />

          {/* Prev/Next Navigation Section */}
          <div className={styles.prevNextSection}>
            {prevPost ? (
              <Link href={`/${prevPost.type}/${prevPost.id}/`} className={styles.navCard}>
                <span className={styles.navLabel}>← 이전 아티클</span>
                <span className={styles.navTitle}>{prevPost.title}</span>
              </Link>
            ) : (
              <div />
            )}
            {nextPost ? (
              <Link href={`/${nextPost.type}/${nextPost.id}/`} className={`${styles.navCard} ${styles.navCardNext}`}>
                <span className={styles.navLabel}>다음 아티클 →</span>
                <span className={styles.navTitle}>{nextPost.title}</span>
              </Link>
            ) : (
              <div />
            )}
          </div>

          {/* Related Posts Section */}
          {relatedPosts && relatedPosts.length > 0 && (
            <section className={styles.relatedPostsSection}>
              <h3 className={styles.sectionTitle}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
                카테고리 관련 글 추천
              </h3>
              <div className={styles.relatedPostsGrid}>
                {relatedPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/${post.type}/${post.id}/`}
                    className={styles.relatedCard}
                  >
                    {post.image && (
                      <div className={styles.relatedCardImageWrapper}>
                        <img
                          src={post.image}
                          alt={post.title}
                          width="1280"
                          height="720"
                          className={styles.relatedCardImage}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div className={styles.relatedCardMeta}>
                      <div className={styles.relatedCardBadges}>
                        <span className="category-badge" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>{post.category}</span>
                        {isContentRead(`${post.type}/${post.id}`, readSet) && (
                          <span className="read-badge">✓ 읽음</span>
                        )}
                      </div>
                      <span className={styles.relatedCardDate}>{formatDate(post.date)}</span>
                    </div>
                    <h4 className={styles.relatedCardTitle}>{post.title}</h4>
                    <p className={styles.relatedCardExcerpt}>{post.excerpt}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Smart Random Recommendation Card */}
          <SmartRandomWidget variant="card" currentKey={`posts/${postId}`} />

          {/* Giscus Comments widget */}
          <Comments key={id} />
        </article>

        {/* Floating Table of Contents */}
        <TOC contentSelector="#post-content" id={id} />
      </div>

      {lightboxImg && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.lightboxOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="이미지 크게 보기"
          onClick={closeLightbox}
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.25 : -0.25;
            setZoomScale((prev) => {
              const next = clampZoom(prev + delta);
              if (next <= 1) setPanOffset({ x: 0, y: 0 });
              return next;
            });
          }}
        >
          <button
            type="button"
            className={styles.lightboxCloseBtn}
            aria-label="이미지 확대 닫기"
            onClick={closeLightbox}
          >
            ✕
          </button>
          <div className={styles.lightboxStage} onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxImg.src}
              alt={lightboxImg.alt}
              draggable={false}
              className={styles.lightboxImage}
              style={{
                transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale})`,
                cursor: zoomScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                transition: isDragging ? 'none' : 'transform 0.16s ease-out',
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (zoomScale > 1) {
                  handleZoomReset();
                } else {
                  setZoomScale(2);
                }
              }}
              onPointerDown={(e) => {
                if (zoomScale <= 1) return;
                e.preventDefault();
                setIsDragging(true);
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  ox: panOffset.x,
                  oy: panOffset.y,
                };
              }}
              onPointerMove={(e) => {
                if (!isDragging) return;
                setPanOffset({
                  x: dragStartRef.current.ox + (e.clientX - dragStartRef.current.x),
                  y: dragStartRef.current.oy + (e.clientY - dragStartRef.current.y),
                });
              }}
              onPointerUp={() => setIsDragging(false)}
              onPointerCancel={() => setIsDragging(false)}
            />
          </div>
          <div className={styles.lightboxControls} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.lightboxCtrlBtn} onClick={handleZoomOut} aria-label="축소">
              －
            </button>
            <span className={styles.lightboxZoomLabel}>{Math.round(zoomScale * 100)}%</span>
            <button type="button" className={styles.lightboxCtrlBtn} onClick={handleZoomIn} aria-label="확대">
              ＋
            </button>
            <button type="button" className={styles.lightboxCtrlBtn} onClick={handleZoomReset} aria-label="원래 크기로">
              맞춤
            </button>
          </div>
          {lightboxImg.alt && (
            <p className={styles.lightboxCaption}>{lightboxImg.alt}</p>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
