import Link from 'next/link';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import SEO from '@/components/SEO';
import Breadcrumbs from '@/components/Breadcrumbs';
import contentUtils from '@/lib/content';
import { toCategorySlug } from '@/lib/site';
import {
  CATEGORY_INTROS,
  CATEGORY_SEO_DESCRIPTIONS,
  getCategoryUrl,
} from '@/lib/categoryMeta';
import { useReadPostsSet, isContentRead } from '@/lib/readingHistory';
import styles from '@/styles/categories.module.css';

const { createPlainExcerpt } = contentUtils;

export async function getStaticPaths() {
  const categoriesFile = path.join(process.cwd(), 'files/categories.json');
  let categories = {};
  if (fs.existsSync(categoriesFile)) {
    categories = JSON.parse(fs.readFileSync(categoriesFile, 'utf-8'));
  }

  const paths = Object.keys(categories).map((cat) => ({
    params: { slug: toCategorySlug(cat) },
  }));

  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const categoriesFile = path.join(process.cwd(), 'files/categories.json');
  let categories = {};
  if (fs.existsSync(categoriesFile)) {
    categories = JSON.parse(fs.readFileSync(categoriesFile, 'utf-8'));
  }

  const allCategoryList = Object.keys(categories).map((name) => ({
    name,
    slug: toCategorySlug(name),
    count: (categories[name] || []).length,
  }));

  const matchedName =
    Object.keys(categories).find((name) => toCategorySlug(name) === params.slug) || '';
  const rawItems = categories[matchedName] || [];

  const enrichedItems = rawItems.map((item) => {
    let date = '';
    let excerpt = '';
    try {
      const mdPath = path.join(process.cwd(), 'files', item.file);
      if (fs.existsSync(mdPath)) {
        const { data, content } = matter(fs.readFileSync(mdPath, 'utf-8'));
        date = data.date || '';
        excerpt = (data.excerpt || '').trim() || createPlainExcerpt(content, 110);
      }
    } catch (e) {}
    return {
      ...item,
      date,
      excerpt,
    };
  });

  return {
    props: {
      categoryName: matchedName,
      slug: params.slug,
      items: enrichedItems,
      allCategories: allCategoryList,
    },
  };
}

export default function CategoryDetailPage({
  categoryName,
  slug,
  items = [],
  allCategories = [],
}) {
  const readSet = useReadPostsSet();
  const totalCount = allCategories.reduce((sum, c) => sum + c.count, 0);

  const isVideo = (filePath) =>
    filePath.includes('videos/') || filePath.includes('videos\\');

  const formatDate = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return '';
    const match = dateStr.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (match) {
      const [, y, m, d] = match;
      return `${y}. ${m.padStart(2, '0')}. ${d.padStart(2, '0')}`;
    }
    return dateStr;
  };

  const isThinCategory = items.length < 5;

  return (
    <>
      <SEO
        title={`${categoryName} 아티클 모음`}
        description={CATEGORY_SEO_DESCRIPTIONS[categoryName]}
        url={`/categories/${slug}/`}
        noindex={isThinCategory}
      />

      <div className={styles.categoriesPage}>
        <section className={styles.hero}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <Breadcrumbs title={categoryName} />
          </div>
          <h1 className={styles.title}>{categoryName}</h1>
          {CATEGORY_INTROS[categoryName] && (
            <p className={styles.description}>{CATEGORY_INTROS[categoryName]}</p>
          )}

          <nav className={styles.quickNav} aria-label="카테고리 전환">
            <Link href="/categories/" prefetch={false} className="category-badge">
              전체 글 ({totalCount})
            </Link>
            {allCategories.map((cat) => {
              const active = cat.slug === slug;
              return (
                <Link
                  key={cat.slug}
                  href={getCategoryUrl(cat.name)}
                  prefetch={false}
                  className={`category-badge ${active ? styles.activeCategoryTab : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {active ? `✓ ${cat.name} (${cat.count})` : `${cat.name} (${cat.count})`}
                </Link>
              );
            })}
          </nav>
        </section>

        <section className={styles.categorySection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{categoryName}</h2>
            <span className={styles.sectionCount}>총 {items.length}개의 콘텐츠</span>
          </div>

          <div className="grid-container">
            {items.map((post) => {
              const videoType = isVideo(post.file);
              const targetUrl = `/${post.file.replace('.md', '')}/`;

              return (
                <Link
                  key={post.file}
                  href={targetUrl}
                  prefetch={false}
                  className={`glass-card ${styles.contentCard}`}
                >
                  <div>
                    <div
                      className={styles.typeRow}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          className={`${styles.typeBadge} ${
                            videoType ? styles.videoBadge : styles.blogBadge
                          }`}
                        >
                          {videoType ? '🎬 영상' : '📝 아티클'}
                        </span>
                        {isContentRead(post.file, readSet) && (
                          <span className="read-badge">✓ 읽음</span>
                        )}
                      </div>
                      {post.date && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDate(post.date)}
                        </span>
                      )}
                    </div>
                    <h3 className={styles.cardTitle}>{post.title}</h3>
                    {post.excerpt && (
                      <p className={styles.cardExcerpt}>{post.excerpt}</p>
                    )}
                  </div>
                  <div className={styles.cardLink}>자세히 보기 →</div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
