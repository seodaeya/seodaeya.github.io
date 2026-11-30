import Link from 'next/link';
import { SITE_URL, toCategorySlug } from '@/lib/site';
import styles from '@/styles/breadcrumbs.module.css';

export default function Breadcrumbs({ category, title }) {
  const siteUrl = SITE_URL;
  const catSlug = category ? toCategorySlug(category) : '';
  const categoryAnchorUrl = catSlug
    ? `${siteUrl}/categories/#category-${catSlug}`
    : `${siteUrl}/categories/`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: '홈',
        item: `${siteUrl}/`,
      },
      ...(category
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: category,
              item: categoryAnchorUrl,
            },
          ]
        : []),
      {
        '@type': 'ListItem',
        position: category ? 3 : 2,
        name: title,
      },
    ],
  };

  return (
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Link href="/" className={styles.crumbLink}>
        홈
      </Link>
      <span className={styles.separator}>/</span>
      {category && (
        <>
          <Link 
            href={`/categories/#category-${catSlug}`} 
            className={styles.crumbLink}
          >
            {category}
          </Link>
          <span className={styles.separator}>/</span>
        </>
      )}
      <span className={styles.current}>{title}</span>
    </nav>
  );
}
