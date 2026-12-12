import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toggleBookmarkItem } from '@/components/BookmarkButton';
import { getAllContentPool, useBookmarksList } from '@/lib/readingHistory';
import styles from '@/styles/floatingBookmarkBanner.module.css';

const HIDDEN_PATHS = new Set(['/bookmarks', '/404']);

/**
 * 전 페이지 우측 하단에 고정 노출되는 컴팩트 북마크 플로팅 배너.
 * - 글/영상 상세 페이지: 현재 콘텐츠 북마크 토글 + 북마크 서재(/bookmarks/) 바로가기
 * - 홈/목록/일반 페이지: 북마크 서재(/bookmarks/) 바로가기 + 저장 건수 배지
 */
export default function FloatingBookmarkBanner() {
  const router = useRouter();
  const bookmarks = useBookmarksList();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const cleanPath = useMemo(() => {
    const raw = (router.asPath || router.pathname || '/').split('?')[0].split('#')[0];
    return raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  }, [router.asPath, router.pathname]);

  const currentItem = useMemo(() => {
    if (!cleanPath.startsWith('/posts/') && !cleanPath.startsWith('/videos/')) {
      return null;
    }
    return getAllContentPool().find((item) => item.url === cleanPath) || null;
  }, [cleanPath]);

  if (!mounted || HIDDEN_PATHS.has(cleanPath)) {
    return null;
  }

  const bookmarkCount = bookmarks.length;
  const isSaved = currentItem
    ? bookmarks.some((b) => b.id === currentItem.id)
    : false;

  const handleToggle = () => {
    if (!currentItem) return;
    toggleBookmarkItem(currentItem.id, currentItem.title);
  };

  return (
    <aside className={styles.banner} aria-label="북마크 빠른 실행">
      {currentItem && (
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={isSaved}
          className={`${styles.toggleBtn} ${isSaved ? styles.toggleBtnSaved : ''}`}
        >
          <span aria-hidden="true">{isSaved ? '✓' : '🔖'}</span>
          <span>{isSaved ? '저장됨' : '북마크'}</span>
        </button>
      )}
      <Link
        href="/bookmarks/"
        prefetch={false}
        className={styles.libraryLink}
        aria-label={`북마크 서재 열기 (${bookmarkCount}편 저장됨)`}
      >
        {!currentItem && <span aria-hidden="true">🔖</span>}
        <span>{currentItem ? '서재' : '내 북마크'}</span>
        <span className={styles.countBadge} aria-hidden="true">
          {bookmarkCount}
        </span>
      </Link>
    </aside>
  );
}
