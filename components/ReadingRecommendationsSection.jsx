import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getReadHistoryBasedRecommendations,
  READ_UPDATED_EVENT,
} from '@/lib/readingHistory';

/**
 * 사용자가 최근 읽은 글(localStorage: nard-read-posts)을 분석해
 * 아직 읽지 않은 연관 글을 3개씩 큐레이션해 보여주는 클라이언트 전용 섹션.
 * - 읽은 기록이 0편이면 렌더링하지 않아 첫 방문자 화면을 깔끔하게 유지한다.
 */
export default function ReadingRecommendationsSection({
  excludeKeys = [],
  maxItems = 3,
  compact = false,
}) {
  const [recData, setRecData] = useState(null);
  const [pageOffset, setPageOffset] = useState(0);

  const excludeSignature = Array.isArray(excludeKeys) ? excludeKeys.join('|') : '';

  useEffect(() => {
    const sync = () => {
      const next = getReadHistoryBasedRecommendations('', excludeKeys, 9);
      setRecData(next);
    };
    sync();
    window.addEventListener(READ_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(READ_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [excludeSignature]);

  if (!recData || recData.readCount === 0 || recData.recommendations.length === 0) {
    return null;
  }

  const totalRecs = recData.recommendations.length;
  const visibleCount = Math.min(maxItems, totalRecs);
  const visibleRecs = Array.from({ length: visibleCount }, (_, i) => {
    return recData.recommendations[(pageOffset + i) % totalRecs];
  });

  return (
    <section
      className="bookmark-curation-section"
      style={compact ? { marginTop: '0', marginBottom: '28px' } : undefined}
      aria-label="최근 읽은 글 기반 맞춤 추천"
    >
      <div className="bookmark-curation-header">
        <div>
          <span className="smart-random-kicker">READING HISTORY CURATION</span>
          <h2 className="bookmark-curation-title">
            최근 읽은 글 기준 맞춤 추천
          </h2>
          <p className="bookmark-curation-desc">
            최근 읽으신 <strong>{recData.readCount}편</strong>의 관심 태그와 주제를 바탕으로 아직 읽지 않은 연관 글을 골랐습니다.
          </p>
        </div>
        {totalRecs > visibleCount && (
          <button
            type="button"
            onClick={() => setPageOffset((prev) => (prev + visibleCount) % totalRecs)}
            className="bookmark-curation-shuffle-btn"
          >
            다른 추천 글 보기
          </button>
        )}
      </div>

      {recData.topTags.length > 0 && (
        <div className="bookmark-dna-bar">
          <span className="bookmark-dna-label">최근 관심 키워드:</span>
          {recData.topTags.slice(0, compact ? 6 : 8).map(({ tag, count }) => (
            <span key={tag} className="smart-random-tag-pill">
              #{tag} {count > 1 ? `(${count})` : ''}
            </span>
          ))}
        </div>
      )}

      <div className="bookmark-curation-grid">
        {visibleRecs.map((item) => (
          <Link key={item.key} href={item.url} prefetch={false} className="bookmark-curation-card">
            <div className="bookmark-curation-card-meta">
              <span className="smart-random-reason-pill">{item.reason}</span>
              <span className="category-badge" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                {item.type === 'videos' ? '영상 · ' : ''}
                {item.category}
              </span>
            </div>
            <h3 className="bookmark-curation-card-title">{item.title}</h3>
            {Array.isArray(item.matchedTags) && item.matchedTags.length > 0 && (
              <div className="bookmark-curation-card-tags">
                {item.matchedTags.map((t) => (
                  <span key={t} className="smart-random-tag-pill">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
