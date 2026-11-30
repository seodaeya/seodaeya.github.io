import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import contentUtils from '@/lib/content';
import gitLastModUtils from '@/lib/gitLastMod';

const { createPlainExcerpt } = contentUtils;
const { resolveContentLastMod } = gitLastModUtils;

function stripFaqMarkup(str) {
  return String(str || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/^>\s*/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFaqItems(markdown) {
  if (!markdown) return [];
  const faqHeadingMatch = markdown.match(/^##\s+.*(?:FAQ|자주\s*묻는\s*질문).*$/im);
  if (!faqHeadingMatch) return [];

  const startIdx = faqHeadingMatch.index + faqHeadingMatch[0].length;
  const rest = markdown.slice(startIdx);
  const nextH2Match = rest.match(/\n##\s+/);
  const faqSection = (nextH2Match ? rest.slice(0, nextH2Match.index) : rest)
    .replace(/\n---\s*[\s\S]*$/, '');

  const items = [];
  const parts = faqSection.split(/\n###\s+/);
  for (let i = 1; i < parts.length; i++) {
    const block = parts[i];
    const newlineIdx = block.indexOf('\n');
    if (newlineIdx === -1) continue;
    const rawQ = block.slice(0, newlineIdx);
    const rawA = block.slice(newlineIdx + 1).split(/\n---/)[0];
    const question = stripFaqMarkup(rawQ);
    const answer = stripFaqMarkup(rawA);
    if (question.length >= 4 && answer.length >= 10) {
      items.push({ question, answer });
    }
  }
  if (items.length < 2) {
    const qBoldRegex = /(?:<strong>|\*\*)Q\d*\.?\s*([\s\S]*?)(?:<\/strong>|\*\*)(?:<br\s*\/?>)?\s*\n+([\s\S]*?)(?=\n\s*(?:<strong>|\*\*)Q\d*\.?|\n---|$)/gi;
    let m;
    while ((m = qBoldRegex.exec(faqSection)) !== null) {
      const question = stripFaqMarkup(m[1]);
      const answer = stripFaqMarkup(m[2]).replace(/^A\.?\s*/i, '');
      if (question.length >= 4 && answer.length >= 10) {
        items.push({ question, answer });
      }
    }
  }
  return items.length >= 2 ? items : [];
}

function readContentDirectory(dir, type) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((fn) => fn.endsWith('.md'))
    .map((filename) => {
      const fc = fs.readFileSync(path.join(dir, filename), 'utf-8');
      const { data: d, content: c } = matter(fc);
      if (d.noindex === true) return null;
      return {
        id: filename.replace('.md', ''),
        type,
        title: d.title || '',
        category: d.category || '',
        date: d.date || '',
        image: d.image || '',
        videoId: d.videoId || null,
        excerpt: createPlainExcerpt(c, 100),
      };
    })
    .filter(Boolean);
}

function getAllSortedIndexableContent(postsDir, videosDir) {
  return [
    ...readContentDirectory(postsDir, 'posts'),
    ...readContentDirectory(videosDir, 'videos'),
  ].sort((a, b) => {
    const timeDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (timeDiff !== 0) return timeDiff;
    return (b.id || '').localeCompare(a.id || '');
  });
}

export function getPostStaticProps(id) {
  const postsDir = path.join(process.cwd(), 'files/posts');
  const videosDir = path.join(process.cwd(), 'files/videos');
  const targetFilename = `${id}.md`;
  const filePath = path.join(postsDir, targetFilename);
  const fileContents = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(fileContents);

  const cleanBodyText = content
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .trim();
  const readingTime = Math.max(1, Math.ceil(cleanBodyText.length / 450));

  const allContent = getAllSortedIndexableContent(postsDir, videosDir);
  const currentIndex = allContent.findIndex(
    (item) => item.id === id && item.type === 'posts'
  );

  const prevPost =
    currentIndex !== -1 && currentIndex < allContent.length - 1
      ? allContent[currentIndex + 1]
      : null;
  const nextPost = currentIndex > 0 ? allContent[currentIndex - 1] : null;

  let seriesNav = null;
  if (data.series) {
    const seriesPosts = fs
      .readdirSync(postsDir)
      .filter((fn) => fn.endsWith('.md'))
      .map((filename) => {
        const fc = fs.readFileSync(path.join(postsDir, filename), 'utf-8');
        const { data: d } = matter(fc);
        return {
          id: filename.replace('.md', ''),
          title: d.title || '',
          date: d.date || '',
          series: d.series || '',
          noindex: d.noindex === true,
        };
      })
      .filter((item) => item.series === data.series && !item.noindex)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    if (seriesPosts.length > 1) {
      seriesNav = {
        title: data.seriesTitle || data.series,
        posts: seriesPosts.map(({ id: postId, title }) => ({ id: postId, title })),
      };
    }
  }

  let views = null;
  try {
    const want = `/posts/${id}`;
    const candidates = [
      path.join(process.cwd(), 'files/trending-posts.json'),
      path.join(process.cwd(), 'files/monthly-baseline-ranking.json'),
    ];
    for (const p of candidates) {
      if (!fs.existsSync(p)) continue;
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      const hit = (parsed.posts || []).find((x) => x.url === want);
      if (hit && typeof hit.views === 'number') {
        views = hit.views;
        break;
      }
    }
  } catch (e) {}

  const relatedPosts = allContent
    .filter(
      (item) =>
        item.category === data.category &&
        !(item.id === id && item.type === 'posts')
    )
    .slice(0, 3);

  const excerpt = (() => {
    const base = (data.excerpt || '').trim();
    if (base.length >= 125 && base.length <= 158) return base;
    const bodyPlain = (createPlainExcerpt(content, 300) || '')
      .replace(/\.\.\.$/, '')
      .trim();
    let combined = base ? `${base} ${bodyPlain}` : bodyPlain;
    combined = combined.replace(/\s+/g, ' ').trim();
    if (combined.length > 155) {
      combined = `${combined.slice(0, 152).trim()}...`;
    }
    return combined || '글 내용을 확인해보세요.';
  })();

  const faqItems = data.noindex === true ? [] : extractFaqItems(content);

  return {
    props: {
      id,
      frontmatter: data,
      excerpt,
      readingTime,
      prevPost,
      nextPost,
      relatedPosts,
      seriesNav,
      views,
      canonicalId: id,
      dateModified: resolveContentLastMod('files/posts', targetFilename, data),
      faqItems,
    },
  };
}

export function getVideoStaticProps(id) {
  const postsDir = path.join(process.cwd(), 'files/posts');
  const videosDir = path.join(process.cwd(), 'files/videos');
  const targetFilename = `${id}.md`;
  const filePath = path.join(videosDir, targetFilename);
  const fileContents = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(fileContents);

  const allContent = getAllSortedIndexableContent(postsDir, videosDir);
  const currentIndex = allContent.findIndex(
    (item) => item.id === id && item.type === 'videos'
  );

  const prevVideo =
    currentIndex !== -1 && currentIndex < allContent.length - 1
      ? allContent[currentIndex + 1]
      : null;
  const nextVideo = currentIndex > 0 ? allContent[currentIndex - 1] : null;

  const relatedVideos = allContent
    .filter(
      (item) =>
        item.category === data.category &&
        !(item.id === id && item.type === 'videos')
    )
    .slice(0, 3);

  return {
    props: {
      id,
      frontmatter: data,
      excerpt: createPlainExcerpt(content, 120) || '영상 정보를 확인해보세요.',
      prevVideo,
      nextVideo,
      relatedVideos,
      dateModified: resolveContentLastMod('files/videos', targetFilename, data),
    },
  };
}
