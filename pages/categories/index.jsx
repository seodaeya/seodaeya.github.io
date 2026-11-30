import Link from 'next/link';
import fs from 'fs';
import path from 'path';
import SEO from '@/components/SEO';
import { toCategorySlug } from '@/lib/site';
import { CATEGORY_INTROS, getCategoryUrl } from '@/lib/categoryMeta';
import { useReadPostsSet, isContentRead } from '@/lib/readingHistory';
import styles from '@/styles/categories.module.css';

export async function getStaticProps() {
  const categoriesFile = path.join(process.cwd(), 'files/categories.json');
  
  let categories = {};
  if (fs.existsSync(categoriesFile)) {
    categories = JSON.parse(fs.readFileSync(categoriesFile, 'utf-8'));
  }

  return {
    props: {
      categories
    }
  };
}

export default function Categories({ categories }) {
  const readSet = useReadPostsSet();

  // Check if post is video or blog post
  const isVideo = (filePath) => {
    return filePath.includes('videos/') || filePath.includes('videos\\');
  };

  return (
    <>
      <SEO 
        title="카테고리별 아티클 & 영상"
        description="전체 카테고리별 기술 아티클 및 유튜브 영상을 한눈에 분류하여 확인하실 수 있습니다."
        url="/categories/"
      />

      <div className={styles.categoriesPage}>
        {/* Category Header */}
        <section className={styles.hero}>
          <h1 className={styles.title}>카테고리 분류</h1>
          <p className={styles.description}>
            기술 아티클과 일상의 기록을 주제별로 모았습니다. 각 카테고리에는 어떤 글을 다루는지,
            어떤 순서로 읽으면 좋은지를 함께 적어두었습니다. 관심 있는 분야를 골라 탐색해 보세요.
          </p>
          
          {/* Quick tags navigation bar */}
          <div className={styles.quickNav}>
            {Object.keys(categories).map(category => (
              <Link 
                key={category} 
                href={getCategoryUrl(category)}
                prefetch={false}
                className="category-badge"
              >
                {category} ({categories[category].length})
              </Link>
            ))}
          </div>
        </section>

        {/* Categories Sections */}
        <div className={styles.sectionList}>
          {Object.keys(categories).map(category => (
            <section 
              key={category} 
              id={`category-${toCategorySlug(category)}`}
              className={styles.categorySection}
            >
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>{category}</h2>
                <span className={styles.sectionCount}>
                  총 {categories[category].length}개의 콘텐츠
                </span>
              </div>

              {CATEGORY_INTROS[category] && (
                <p className={styles.description} style={{ marginBottom: '1.25rem' }}>
                  {CATEGORY_INTROS[category]}
                </p>
              )}

              {/* Grid of contents */}
              <div className="grid-container">
                {categories[category].map(post => {
                  const videoType = isVideo(post.file);
                  const targetUrl = `/${post.file.replace('.md', '')}`;
                  
                  return (
                    <Link 
                      key={post.file} 
                      href={targetUrl}
                      className={`glass-card ${styles.contentCard}`}
                    >
                      <div>
                        <div className={styles.typeRow} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span 
                            className={`${styles.typeBadge} ${videoType ? styles.videoBadge : styles.blogBadge}`}
                          >
                            {videoType ? '🎬 영상' : '📝 아티클'}
                          </span>
                          {isContentRead(post.file, readSet) && (
                            <span className="read-badge">✓ 읽음</span>
                          )}
                        </div>
                        <h3 className={styles.cardTitle}>
                          {post.title}
                        </h3>
                      </div>
                      <div className={styles.cardLink}>
                        자세히 보기 →
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
