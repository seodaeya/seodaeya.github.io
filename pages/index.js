import Link from 'next/link';
import dynamic from 'next/dynamic';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { useState, useEffect, useRef } from 'react';
import SEO from '@/components/SEO';
import contentUtils from '@/lib/content';
import { useReadPostsSet, isContentRead } from '@/lib/readingHistory';
import styles from '@/styles/home.module.css';

const SearchSeasonalFX = dynamic(() => import('@/components/SearchSeasonalFX'), {
  ssr: false,
});

const ReadingRecommendationsSection = dynamic(
  () => import('@/components/ReadingRecommendationsSection'),
  { ssr: false }
);

const { createPlainExcerpt, createRichExcerpt } = contentUtils;

export async function getStaticProps() {
  const postsDir = path.join(process.cwd(), 'files/posts');
  const videosDir = path.join(process.cwd(), 'files/videos');
  
  // Read all blog posts
  let posts = [];
  if (fs.existsSync(postsDir)) {
    const filenames = fs.readdirSync(postsDir);
    posts = filenames.filter(fn => fn.endsWith('.md')).map(filename => {
      const filePath = path.join(postsDir, filename);
      const fileContents = fs.readFileSync(filePath, 'utf8');
      const { data, content } = matter(fileContents);
      // noindex: true 콘텐츠도 블로그 방문자가 홈 목록에서 열람할 수 있도록 포함 (검색엔진 색인은 페이지 자체의 noindex 메타로 제어)
      
      return {
        title: data.title || filename.replace('.md', ''),
        category: data.category || 'Tech',
        tags: Array.isArray(data.tags) ? data.tags : [],
        date: data.date || '',
        file: `posts/${filename}`,
        excerpt: createPlainExcerpt(content, 120) || '글 내용을 확인해보세요.',
        excerptHtml: createRichExcerpt(content, 120) || '글 내용을 확인해보세요.',
      };
    }).filter(Boolean);
  }

  // Read all video posts
  let videos = [];
  if (fs.existsSync(videosDir)) {
    const filenames = fs.readdirSync(videosDir);
    videos = filenames.filter(fn => fn.endsWith('.md')).map(filename => {
      const filePath = path.join(videosDir, filename);
      const fileContents = fs.readFileSync(filePath, 'utf8');
      const { data, content } = matter(fileContents);
      // noindex: true 콘텐츠도 블로그 방문자가 홈 목록에서 열람할 수 있도록 포함 (검색엔진 색인은 페이지 자체의 noindex 메타로 제어)
      
      return {
        title: data.title || filename.replace('.md', ''),
        category: data.category || 'Vlog',
        tags: Array.isArray(data.tags) ? data.tags : [],
        date: data.date || '',
        file: `videos/${filename}`,
        videoId: data.videoId || null,
        excerpt: createPlainExcerpt(content, 80) || '유튜브 영상을 감상해 보세요.',
        excerptHtml: createRichExcerpt(content, 80) || '유튜브 영상을 감상해 보세요.',
      };
    }).filter(Boolean);
  }

  const sortDate = (a, b) => {
    const timeDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (timeDiff !== 0) return timeDiff;
    return (b.file || b.id || '').localeCompare(a.file || a.id || '');
  };

  posts.sort(sortDate);
  videos.sort(sortDate);

  // Read trending / curated flagship posts with metadata
  const trendingPath = path.join(process.cwd(), 'files/trending-posts.json');
  let trendingData = { updatedAt: '매일 00:00 KST 기준', posts: [] };
  if (fs.existsSync(trendingPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(trendingPath, 'utf8'));
      if (Array.isArray(parsed)) {
        trendingData = { updatedAt: '매일 00:00 KST 기준', posts: parsed };
      } else {
        trendingData = parsed;
      }
    } catch (e) {
      trendingData = { updatedAt: '매일 00:00 KST 기준', posts: [] };
    }
  }

  return {
    props: {
      allPosts: posts,
      allVideos: videos,
      trendingData,
    },
  };
}

export default function Home({ allPosts = [], allVideos = [], trendingData = { updatedAt: '', posts: [] } }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActivity, setSearchActivity] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [visiblePostCount, setVisiblePostCount] = useState(6);
  const [visibleVideoCount, setVisibleVideoCount] = useState(6);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isInfoTooltipOpen, setIsInfoTooltipOpen] = useState(false);
  const [isFeaturedVideoPlaying, setIsFeaturedVideoPlaying] = useState(false);
  const tooltipRef = useRef(null);
  const readSet = useReadPostsSet();

  // Click outside to close info tooltip
  useEffect(() => {
    if (!isInfoTooltipOpen) return;

    const handleClickOutside = (event) => {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target)) {
        setIsInfoTooltipOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsInfoTooltipOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isInfoTooltipOpen]);
  const trendingPosts = trendingData?.posts || [];
  const trendingUpdatedAt = trendingData?.updatedAt || '매일 00:00 KST 기준';
  const trendingBaselineDate = trendingData?.baselineDate || '매월 1일 기준';
  const featuredVideo = allVideos.length > 0 ? allVideos[0] : null;

  const formatDate = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return '';
    // 타임존 변환(UTC vs 클라이언트 로컬)으로 인한 1일 밀림 및 React Hydration mismatch(#418) 방지
    const match = dateStr.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (match) {
      const [, year, month, day] = match;
      return `${year}. ${month.padStart(2, '0')}. ${day.padStart(2, '0')}`;
    }
    return dateStr;
  };

  const cleanQuery = searchQuery.trim().toLowerCase();
  const isFiltering = Boolean(cleanQuery) || selectedCategory !== 'ALL';

  const categoryOrder = ['AI & Intelligence', 'Dev & Software', 'Lifestyle & Tech', 'Hardware & DIY'];
  const availableCategories = categoryOrder.filter((cat) =>
    allPosts.some((p) => p.category === cat)
  );

  // 검색어·카테고리 필터가 없을 때는 정적 HTML 내 전체 크롤링 링크 보장을 위해 전체 목록을 DOM에 유지하고 CSS로 단계별 노출 제어
  const matchesQuery = (item) =>
    !cleanQuery ||
    item.title.toLowerCase().includes(cleanQuery) ||
    item.excerpt.toLowerCase().includes(cleanQuery) ||
    item.category.toLowerCase().includes(cleanQuery) ||
    (Array.isArray(item.tags) && item.tags.some((t) => String(t).toLowerCase().includes(cleanQuery)));

  const displayedPosts = isFiltering
    ? allPosts.filter(
        (post) =>
          (selectedCategory === 'ALL' || post.category === selectedCategory) &&
          matchesQuery(post)
      )
    : allPosts;

  const displayedVideos = isFiltering
    ? allVideos.filter(
        (video) =>
          (selectedCategory === 'ALL' || video.category === selectedCategory) &&
          matchesQuery(video)
      )
    : allVideos;

  return (
    <>
      <SEO 
        title="여전히, 나는 사람이다. | 기술과 일상의 기록"
        description="인공지능 트렌드부터 손끝의 일상까지, 직접 겪고 기록하는 이야기. IT 기기 리뷰, 개발 경험, 일상의 팁을 나눕니다."
        url="/"
      />

      <div className={styles.homeContainer}>
        {/* 1. Hero Section */}
        <section className={styles.heroSection}>
          <div className={styles.heroSubtitleContainer}>
            <span className={styles.heroSubtitleText}>Human Warmth & AI Co-Learning</span>
          </div>
          <h1 className={styles.heroTitle}>여전히, 나는 사람이다.</h1>
          <p className={styles.heroTagline}>
            완벽하지 않기에 배우고, 실수하기에 도전합니다.<br />
            AI라는 스마트한 도구 위에서 피어나는 가장 인간다운 생각과 일상의 기록.
          </p>
          <div className={styles.heroActions}>
            <Link href="/about/" prefetch={false} className={styles.primaryButton}>
              블로그 이야기 읽기 ✨
            </Link>
            <a href="#feed" className={styles.secondaryButton}>
              최근 콘텐츠 둘러보기 ↓
            </a>
          </div>
        </section>

        {/* 2. Interactive Search Bar */}
        <section className={styles.searchSection}>
          <div className={styles.searchInputWrapper}>
            <SearchSeasonalFX value={searchQuery} activityCount={searchActivity} />
            <input 
              type="text" 
              placeholder="제목, 내용, 태그로 검색해 보세요 (예: Gemini, 보안, 모션데스크, DIY)..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchActivity((c) => c + 1);
              }}
              className={styles.searchInput}
              aria-label="블로그 콘텐츠 검색"
            />
            {searchQuery ? (
              <button 
                type="button" 
                onClick={() => {
                  setSearchQuery('');
                  setSearchActivity((c) => c + 1);
                }}
                style={{
                  position: 'absolute',
                  right: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '1.1rem',
                  padding: '4px'
                }}
                aria-label="검색어 지우기"
              >
                ✕
              </button>
            ) : (
              <svg 
                className={styles.searchIcon} 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                strokeWidth="2.5" 
                fill="none" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            )}
          </div>
          {availableCategories.length > 0 && (
            <div className={styles.categoryFilterRow} role="group" aria-label="카테고리 빠른 필터">
              <button
                type="button"
                className={styles.filterChip}
                aria-pressed={selectedCategory === 'ALL'}
                onClick={() => setSelectedCategory('ALL')}
              >
                {selectedCategory === 'ALL' && <span aria-hidden="true">✓</span>}
                <span>전체 ({allPosts.length})</span>
              </button>
              {availableCategories.map((cat) => {
                const count = allPosts.filter((p) => p.category === cat).length;
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={styles.filterChip}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === cat ? 'ALL' : cat))
                    }
                  >
                    {isSelected && <span aria-hidden="true">✓</span>}
                    <span>{cat} ({count})</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2.5. Bulletproof Live Leaderboard (헤더 + 1위 카드 + 2~5위 서랍) */}
        {!cleanQuery && trendingPosts && trendingPosts.length > 0 && (() => {
          const rank1 = trendingPosts[0];
          const remainingRanks = trendingPosts.slice(1);

          const getChangeClass = (change) => {
            if (change === 'up') return styles.changeUp;
            if (change === 'down') return styles.changeDown;
            if (change === 'new') return styles.changeNew;
            return styles.changeSame;
          };

          return (
            <section 
              className={`${styles.leaderboardSection} ${isLeaderboardOpen ? styles.leaderboardSectionExpanded : ''}`} 
              aria-label="월간 인기 아티클 랭킹"
            >
              <h2 className="sr-only">월간 인기 아티클 랭킹</h2>
              {/* Header Row: Unified Minimalist Live Pill + Toggle Button */}
              <div className={styles.leaderboardHeaderRow}>
                <div className={styles.leaderboardPillWrapper} ref={tooltipRef}>
                  <button
                    type="button"
                    className={`${styles.leaderboardLivePill} ${isInfoTooltipOpen ? styles.leaderboardLivePillActive : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsInfoTooltipOpen(!isInfoTooltipOpen);
                    }}
                    aria-label="월간 인기 순위 안내 툴팁 열기"
                    aria-expanded={isInfoTooltipOpen}
                  >
                    <span className={styles.livePulseContainer}>
                      <span className={styles.livePulseDot} />
                    </span>
                    <span className={styles.liveBadgeTitle}>월간 인기 아티클</span>
                    <span className={styles.liveInfoTrigger} title="집계 기준 안내">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="16" x2="12" y2="12"/>
                        <line x1="12" y1="8" x2="12.01" y2="8"/>
                      </svg>
                    </span>
                  </button>

                  {/* Tooltip Popover Box with Crisp Border Arrow */}
                  {isInfoTooltipOpen && (
                    <div className={styles.infoTooltipBox} role="tooltip" onClick={(e) => e.stopPropagation()}>
                      <div className={styles.infoTooltipHeader}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent-light)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10"/>
                          <line x1="12" y1="16" x2="12" y2="12"/>
                          <line x1="12" y1="8" x2="12.01" y2="8"/>
                        </svg>
                        <strong>월간 인기 순위 집계 안내</strong>
                      </div>
                      <p className={styles.infoTooltipText}>
                        매월 1일 기준 순위표를 바탕으로 한 달간 GA4 실측 페이지뷰와 독자 관심도의 일일 변화를 감지하여 매일 자정 무렵(KST) 순위가 갱신됩니다. 카드의 ▲/▼ 수치는 월초(1일) 대비 순위 변동폭입니다.
                      </p>
                      <div className={styles.infoTooltipFooter}>
                        <span className={styles.footerDot} />
                        <span>월간 기준:</span> <strong>{trendingBaselineDate} (매일 갱신)</strong>
                      </div>
                    </div>
                  )}
                </div>

                <button 
                  type="button" 
                  className={styles.expandToggleBtn}
                  onClick={() => setIsLeaderboardOpen(!isLeaderboardOpen)}
                  aria-label="인기 아티클 1~5위 전체보기 토글"
                >
                  <span>{isLeaderboardOpen ? '접기 ▲' : '1~5위 순위보기 ▼'}</span>
                </button>
              </div>

              {/* 1st Place Hero Card */}
              <Link href={rank1.url} prefetch={false} className={styles.leaderboardRank1Card}>
                <div className={styles.rankBadgeGroup}>
                  <span className={styles.rank1Badge}>🥇 1위</span>
                  <span className={`${styles.changePill} ${getChangeClass(rank1.change)}`}>
                    {rank1.changeText || '-'}
                  </span>
                  {rank1.badge && (
                    <span className={styles.leaderboardTag}>{rank1.badge}</span>
                  )}
                </div>
                <h3 className={styles.leaderboardTitleText}>{rank1.title}</h3>
              </Link>

              {/* 2위 ~ 5위 확장 서랍 (PC 호버 또는 토글 클릭 시 노출) */}
              <div className={`${styles.leaderboardExpandable} ${isLeaderboardOpen ? styles.leaderboardExpandableActive : ''}`}>
                {remainingRanks.map((post, idx) => {
                  const currentRank = idx + 2;
                  const rankBadgeClass = currentRank === 2 ? styles.rank2Badge : currentRank === 3 ? styles.rank3Badge : styles.rankNormalBadge;
                  const rankLabel = currentRank === 2 ? '🥈 2위' : currentRank === 3 ? '🥉 3위' : `${currentRank}위`;

                  return (
                    <Link key={idx} href={post.url} prefetch={false} className={styles.leaderboardItem}>
                      <div className={styles.rankBadgeGroup}>
                        <span className={rankBadgeClass}>{rankLabel}</span>
                        <span className={`${styles.changePill} ${getChangeClass(post.change)}`}>
                          {post.changeText || '-'}
                        </span>
                        {post.badge && (
                          <span className={styles.leaderboardTag}>{post.badge}</span>
                        )}
                      </div>
                      <h4 className={styles.leaderboardItemTitleText}>{post.title}</h4>
                    </Link>
                  );
                })}
                {/* 2~5위 하단 전체 랭킹 종합 순위 바로가기 버튼 */}
                <Link href="/ranking/" prefetch={false} className={styles.leaderboardViewAllCta}>
                  <span>🏆</span> <strong>실시간 전체 랭킹 종합 순위표 보러가기 →</strong>
                </Link>
              </div>
            </section>
          );
        })()}

        {/* 3. Featured YouTube Content Showcase (검색어가 없을 때만 노출) */}
        {featuredVideo && !cleanQuery && (
          <section className="glass-card">
            <div className={styles.featuredShowcase}>
              <div className="video-wrapper">
                {isFeaturedVideoPlaying ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${featuredVideo.videoId}?autoplay=1`}
                    title={featuredVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsFeaturedVideoPlaying(true)}
                    aria-label={`${featuredVideo.title} 영상 재생`}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      padding: 0,
                      border: 0,
                      background: '#000',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${featuredVideo.videoId}/hqdefault.jpg`}
                      alt={featuredVideo.title}
                      width="480"
                      height="360"
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: 0.9,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        width: '68px',
                        height: '48px',
                        borderRadius: '14px',
                        background: 'rgba(239, 68, 68, 0.92)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                      }}
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                  </button>
                )}
              </div>
              <div className={styles.showcaseContent}>
                <span className={styles.badgeYouTube}>
                  <svg className={styles.badgeIcon} viewBox="0 0 24 24">
                    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.517 3.545 12 3.545 12 3.545s-7.517 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.871.508 9.388.508 9.388.508s7.517 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                  Featured Video
                </span>
                <h2 className={styles.showcaseTitle}>
                  <Link href={`/${featuredVideo.file.replace('.md', '')}/`} prefetch={false}>
                    {featuredVideo.title}
                  </Link>
                </h2>
                <p
                  className={styles.showcaseDesc}
                  dangerouslySetInnerHTML={{ __html: featuredVideo.excerptHtml }}
                />
                <div style={{ marginTop: '8px' }}>
                  <span className="category-badge">{featuredVideo.category}</span>
                  <span style={{ marginLeft: '12px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {formatDate(featuredVideo.date)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3.5. 최근 읽은 글 기준 맞춤 추천 (읽은 기록이 있는 방문자에게만 표시) */}
        {!cleanQuery && selectedCategory === 'ALL' && (
          <ReadingRecommendationsSection compact={true} />
        )}

        {/* 4. Dual Column Feeds */}
        {displayedPosts.length === 0 && displayedVideos.length === 0 ? (
          <div className={styles.noResultsGlobal}>
            <span style={{ fontSize: '2rem', marginBottom: '16px', display: 'block' }}>🔍</span>
            입력하신 검색어 <strong>&quot;{searchQuery}&quot;</strong>에 맞는 콘텐츠가 없습니다.
          </div>
        ) : (
          <section 
            id="feed" 
            className={`${styles.feedSection} ${(displayedPosts.length === 0 || displayedVideos.length === 0) ? styles.singleColumnFeed : ''}`}
          >
            {/* Left Column: Blog Posts */}
            {displayedPosts.length > 0 && (
              <div>
                <div className={styles.columnHeader}>
                  <h2 className={styles.columnTitle}>
                    <span className={styles.columnIcon}>📝</span>{' '}
                    {isFiltering
                      ? `${selectedCategory === 'ALL' ? '검색된 블로그 글' : selectedCategory} (${displayedPosts.length})`
                      : '최근 블로그 글'}
                  </h2>
                  <Link href="/categories/" prefetch={false} className={styles.viewAllLink}>
                    카테고리 전체보기 →
                  </Link>
                </div>
                <div className={styles.feedList}>
                  {displayedPosts.map((post, idx) => (
                    <Link 
                      key={post.file} 
                      href={`/${post.file.replace('.md', '')}/`} 
                      prefetch={false}
                      className={styles.miniCard}
                      style={!isFiltering && idx >= visiblePostCount ? { display: 'none' } : undefined}
                    >
                      <div className={styles.miniCardHeader}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                          <span className="category-badge">{post.category}</span>
                          {isContentRead(post.file, readSet) && (
                            <span className="read-badge">✓ 읽음</span>
                          )}
                        </div>
                        <span className={styles.cardMeta}>{formatDate(post.date)}</span>
                      </div>
                      <h3 className={styles.cardTitle}>{post.title}</h3>
                      <p
                        className={styles.cardExcerpt}
                        dangerouslySetInnerHTML={{ __html: post.excerptHtml }}
                      />
                    </Link>
                  ))}
                </div>
                {!isFiltering && visiblePostCount < allPosts.length && (
                  <button
                    type="button"
                    className={styles.loadMoreBtn}
                    onClick={() => setVisiblePostCount(prev => prev + 6)}
                  >
                    <span>↓</span> 블로그 글 더보기 ({Math.min(visiblePostCount, allPosts.length)}/{allPosts.length})
                  </button>
                )}
              </div>
            )}

            {/* Right Column: YouTube Videos */}
            {displayedVideos.length > 0 && (
              <div>
                <div className={styles.columnHeader}>
                  <h2 className={styles.columnTitle}>
                    <span className={styles.columnIcon}>📺</span> {cleanQuery ? `검색된 영상 콘텐츠 (${displayedVideos.length})` : '최근 영상 콘텐츠'}
                  </h2>
                  <a 
                    href="https://www.youtube.com/@Na.R.D." 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className={styles.viewAllLink}
                  >
                    채널 바로가기 →
                  </a>
                </div>
                <div className={styles.feedList}>
                  {displayedVideos.map((video, idx) => (
                    <Link 
                      key={video.file} 
                      href={`/${video.file.replace('.md', '')}/`} 
                      prefetch={false}
                      className={`${styles.miniCard} ${styles.videoMiniCard}`}
                      style={!cleanQuery && idx >= visibleVideoCount ? { display: 'none' } : undefined}
                    >
                      <div className={styles.videoCardGrid}>
                        <div className={styles.videoThumbnailWrapper}>
                          {video.videoId ? (
                            <>
                              <img 
                                src={`https://img.youtube.com/vi/${video.videoId}/mqdefault.jpg`} 
                                alt={video.title}
                                width="320"
                                height="180"
                                className={styles.videoThumbnail}
                                loading="lazy"
                              />
                              <div className={styles.playOverlay}>
                                <svg className={styles.playIcon} viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </div>
                            </>
                          ) : (
                            <div style={{ width: '100%', height: '100%', background: 'var(--bg-tertiary)' }} />
                          )}
                        </div>
                        <div className={styles.videoCardInfo}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span className="category-badge" style={{ padding: '2px 8px', fontSize: '0.7rem' }}>
                                {video.category}
                              </span>
                              {isContentRead(video.file, readSet) && (
                                <span className="read-badge">✓ 읽음</span>
                              )}
                            </div>
                            <span className={styles.cardMeta}>{formatDate(video.date)}</span>
                          </div>
                          <h3 className={styles.cardTitle} style={{ fontSize: '1rem' }}>{video.title}</h3>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                {!cleanQuery && visibleVideoCount < allVideos.length && (
                  <button
                    type="button"
                    className={styles.loadMoreBtn}
                    onClick={() => setVisibleVideoCount(prev => prev + 6)}
                  >
                    <span>↓</span> 영상 콘텐츠 더보기 ({Math.min(visibleVideoCount, allVideos.length)}/{allVideos.length})
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* 쿠팡 파트너스 캐러셀 (애드센스 승인 심사 기간 비활성화) */}
      </div>
    </>
  );
}
