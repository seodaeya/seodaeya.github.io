function shortenTitle(title = '', maxLen = 20) {
  if (!title) return '';
  const clean = title.split(':')[0].trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen)}…`;
}

/**
 * 읽은 글 목록(MRU 순서: 0번이 가장 최근 열람)과 전체 콘텐츠 풀을 받아
 * 최근성 가중치(recency weight) + 태그·키워드·카테고리 유사도 기반으로
 * 아직 읽지 않은 맞춤 추천 글을 계산하는 순수 함수.
 */
export function computeReadHistoryRecommendations({
  allPool = [],
  readKeys = [],
  excludeKeys = [],
  limit = 6,
  maxRecentSeeds = 20,
} = {}) {
  if (!Array.isArray(allPool) || allPool.length === 0 || !Array.isArray(readKeys) || readKeys.length === 0) {
    return {
      recommendations: [],
      topTags: [],
      topCategories: [],
      readCount: 0,
    };
  }

  const poolByKey = new Map(allPool.map((item) => [item.key, item]));
  const readSet = new Set(readKeys);
  const excludedSet = new Set(excludeKeys.filter(Boolean));

  // 유효한 읽은 글만 최근순으로 최대 maxRecentSeeds편 추출
  const recentReadItems = [];
  for (const key of readKeys) {
    const found = poolByKey.get(key);
    if (found) {
      recentReadItems.push(found);
      if (recentReadItems.length >= maxRecentSeeds) break;
    }
  }

  if (recentReadItems.length === 0) {
    return {
      recommendations: [],
      topTags: [],
      topCategories: [],
      readCount: 0,
    };
  }

  const tagWeights = new Map();
  const tagCounts = new Map();
  const tagDisplayNames = new Map();
  const categoryWeights = new Map();
  const categoryCounts = new Map();

  recentReadItems.forEach((item, idx) => {
    // 최근 읽은 글일수록 높은 가중치 부여 (0번: 1.80, 1번: 1.59, 3번: 1.39, 10번: 1.18)
    const recencyWeight = 1 + 0.8 / (1 + idx * 0.35);

    if (item.category) {
      categoryWeights.set(item.category, (categoryWeights.get(item.category) || 0) + recencyWeight);
      categoryCounts.set(item.category, (categoryCounts.get(item.category) || 0) + 1);
    }

    (item.tags || []).forEach((tag) => {
      if (!tag || typeof tag !== 'string') return;
      const lower = tag.trim().toLowerCase();
      if (!lower) return;
      tagWeights.set(lower, (tagWeights.get(lower) || 0) + recencyWeight);
      tagCounts.set(lower, (tagCounts.get(lower) || 0) + 1);
      if (!tagDisplayNames.has(lower)) tagDisplayNames.set(lower, tag.trim());
    });
  });

  const topTags = Array.from(tagWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([lower]) => ({
      tag: tagDisplayNames.get(lower) || lower,
      count: tagCounts.get(lower) || 1,
    }));

  const topCategories = Array.from(categoryWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => ({
      category,
      count: categoryCounts.get(category) || 1,
    }));

  // 아직 읽지 않았고 제외 목록에도 없는 후보군
  const candidates = allPool.filter(
    (item) => !readSet.has(item.key) && !excludedSet.has(item.key)
  );

  const scored = candidates.map((candidate) => {
    let bestReadMatch = null;
    let bestPairScore = -1;
    let bestPairTags = [];
    let totalTagScore = 0;

    const candidateMatchedTags = [];
    (candidate.tags || []).forEach((t) => {
      const lower = String(t || '').trim().toLowerCase();
      if (tagWeights.has(lower)) {
        totalTagScore += 3.2 * (tagWeights.get(lower) || 1);
        candidateMatchedTags.push(t);
      }
    });

    recentReadItems.forEach((readItem, idx) => {
      const recencyMultiplier = 1 + 0.65 / (1 + idx * 0.4);
      let pairScore = 0;
      const sharedTags = [];
      const readTagLower = new Set((readItem.tags || []).map((t) => String(t || '').toLowerCase()));
      const readKeywords = new Set(readItem.keywords || []);

      (candidate.tags || []).forEach((t) => {
        if (readTagLower.has(String(t || '').toLowerCase())) {
          pairScore += 4;
          sharedTags.push(t);
        }
      });

      (candidate.keywords || []).forEach((kw) => {
        if (readKeywords.has(kw) && !readTagLower.has(kw)) {
          pairScore += 1.5;
        }
      });

      if (candidate.category && candidate.category === readItem.category) {
        pairScore += 2;
      }

      const weightedPair = pairScore * recencyMultiplier;
      if (weightedPair > bestPairScore) {
        bestPairScore = weightedPair;
        bestReadMatch = readItem;
        bestPairTags = sharedTags;
      }
    });

    const catBonus = candidate.category && categoryWeights.has(candidate.category)
      ? 1.8 * (categoryWeights.get(candidate.category) || 1)
      : 0;

    const totalScore = totalTagScore + bestPairScore + catBonus;
    const shortReadTitle = shortenTitle(bestReadMatch?.title || '', 20);
    const displayTags = bestPairTags.length > 0 ? bestPairTags : candidateMatchedTags;

    let reason = '최근 읽은 글 취향 맞춤 추천';
    if (shortReadTitle && displayTags.length > 0) {
      reason = `최근 읽은 「${shortReadTitle}」와 #${displayTags.slice(0, 2).join(' #')} 연관`;
    } else if (shortReadTitle && candidate.category === bestReadMatch?.category) {
      reason = `최근 읽은 「${shortReadTitle}」와 같은 ${candidate.category} 분야`;
    }

    return {
      ...candidate,
      score: Number(totalScore.toFixed(2)),
      matchedTags: displayTags.slice(0, 3),
      sourceReadTitle: bestReadMatch?.title || '',
      isUnread: true,
      reason,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const validReadCount = allPool.filter((item) => readSet.has(item.key)).length;

  return {
    recommendations: scored.slice(0, limit),
    topTags,
    topCategories,
    readCount: validReadCount,
  };
}
