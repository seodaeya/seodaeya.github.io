import test from 'node:test';
import assert from 'node:assert/strict';
import { computeReadHistoryRecommendations } from '../lib/readingRecommender.mjs';

const SAMPLE_POOL = [
  {
    id: 'ai-1',
    key: 'posts/ai-1',
    url: '/posts/ai-1/',
    title: '모두의 AI 출시 총정리',
    category: 'AI & Intelligence',
    tags: ['모두의AI', 'AI에이전트'],
    keywords: ['모두의ai', '출시', '에이전트'],
    type: 'posts',
  },
  {
    id: 'ai-2',
    key: 'posts/ai-2',
    url: '/posts/ai-2/',
    title: '피클 AI 에이전트 보안 분석',
    category: 'AI & Intelligence',
    tags: ['AI에이전트', '보안'],
    keywords: ['피클', '에이전트', '보안'],
    type: 'posts',
  },
  {
    id: 'diy-1',
    key: 'posts/diy-1',
    url: '/posts/diy-1/',
    title: '싼타페 자가 정비 가이드',
    category: 'Hardware & DIY',
    tags: ['싼타페', 'DIY'],
    keywords: ['싼타페', '자가', '정비'],
    type: 'posts',
  },
  {
    id: 'diy-2',
    key: 'posts/diy-2',
    url: '/posts/diy-2/',
    title: '전동 모션데스크 조립 후기',
    category: 'Hardware & DIY',
    tags: ['DIY', '모션데스크'],
    keywords: ['전동', '모션데스크', '조립'],
    type: 'posts',
  },
];

test('returns empty recommendations when reading history is empty', () => {
  const result = computeReadHistoryRecommendations({
    allPool: SAMPLE_POOL,
    readKeys: [],
  });
  assert.equal(result.readCount, 0);
  assert.deepEqual(result.recommendations, []);
  assert.deepEqual(result.topTags, []);
});

test('excludes already-read posts and excludeKeys from recommendations', () => {
  const result = computeReadHistoryRecommendations({
    allPool: SAMPLE_POOL,
    readKeys: ['posts/ai-1'],
    excludeKeys: ['posts/diy-2'],
    limit: 5,
  });
  assert.equal(result.readCount, 1);
  const keys = result.recommendations.map((r) => r.key);
  assert.ok(!keys.includes('posts/ai-1'));
  assert.ok(!keys.includes('posts/diy-2'));
  assert.equal(result.recommendations[0].key, 'posts/ai-2');
  assert.match(result.recommendations[0].reason, /AI에이전트/);
});

test('recency weighting prioritizes tags from the most recently read post', () => {
  // Most recent read: posts/ai-1 (AI), older read: posts/diy-1 (DIY)
  const result = computeReadHistoryRecommendations({
    allPool: SAMPLE_POOL,
    readKeys: ['posts/ai-1', 'posts/diy-1'],
    limit: 5,
  });
  assert.equal(result.readCount, 2);
  assert.equal(result.recommendations[0].key, 'posts/ai-2');
  assert.equal(result.recommendations[1].key, 'posts/diy-2');
  assert.ok(result.recommendations[0].score > result.recommendations[1].score);
});
