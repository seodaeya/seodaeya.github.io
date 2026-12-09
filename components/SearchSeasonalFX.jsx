import { useEffect, useRef, useState } from 'react';
import { resolveEffectPreference } from '@/lib/effectPreference';

const PREF_KEY = 'nard-effect-pref-v3';
const WEATHER_CACHE_KEY = 'nard-local-weather-v3';
const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000;

const SUPPORTED_THEMES = new Set([
  'winter',
  'spring',
  'summer',
  'autumn',
  'rain',
  'thunder',
  'sunny',
  'matrix',
  'starfield',
  'bubbles',
  'confetti',
]);

function resolveSearchTheme(effect) {
  if (!effect) return null;
  if (effect === 'snow') return 'winter';
  return SUPPORTED_THEMES.has(effect) ? effect : null;
}

function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function readInitialEffect() {
  if (typeof window === 'undefined') return null;
  const fromDom = document.documentElement.dataset.activeEffect;
  if (typeof fromDom === 'string' && fromDom !== '') return fromDom;
  if (
    fromDom === '' &&
    Object.prototype.hasOwnProperty.call(document.documentElement.dataset, 'activeEffect')
  ) {
    return null;
  }

  try {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const raw = window.localStorage.getItem(PREF_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    const resolved = resolveEffectPreference(saved, prefersReduced);
    if (!resolved.enabled) return null;
    if (resolved.mode && resolved.mode !== 'auto') return resolved.mode;

    const cachedRaw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached?.effect && Date.now() - Number(cached.ts || 0) < WEATHER_CACHE_TTL_MS) {
        return cached.effect;
      }
    }
    return getCurrentSeason();
  } catch {
    return getCurrentSeason();
  }
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildFrostClusters(boxW, boxH) {
  const rand = createSeededRandom(20261209);
  const clusters = [];

  const makeBranches = (originX, originY, baseAngle, maxLen, depth) => {
    const segs = [];
    const grow = (x, y, angle, len, d, threshold) => {
      if (d <= 0 || len < 4) return;
      const x2 = x + Math.cos(angle) * len;
      const y2 = y + Math.sin(angle) * len;
      segs.push({ x1: x, y1: y, x2, y2, w: Math.max(0.55, d * 0.42), threshold });
      const forks = d === depth ? 3 : 2;
      for (let i = 0; i < forks; i++) {
        const spread = (i - (forks - 1) / 2) * (0.45 + rand() * 0.25) + (rand() - 0.5) * 0.18;
        grow(
          x + (x2 - x) * (0.45 + rand() * 0.45),
          y + (y2 - y) * (0.45 + rand() * 0.45),
          angle + spread,
          len * (0.58 + rand() * 0.22),
          d - 1,
          Math.min(0.95, threshold + 0.14 + rand() * 0.12)
        );
      }
    };
    grow(originX, originY, baseAngle, maxLen, depth, 0.05 + rand() * 0.18);
    return segs;
  };

  const seeds = [
    { x: boxW - 4, y: 6, a: Math.PI * 0.82, len: 34 },
    { x: boxW - 2, y: boxH * 0.42, a: Math.PI * 0.98, len: 38 },
    { x: boxW - 6, y: boxH - 6, a: Math.PI * 1.18, len: 32 },
    { x: boxW - 42, y: 2, a: Math.PI * 0.65, len: 24 },
    { x: boxW - 56, y: boxH - 2, a: Math.PI * 1.35, len: 22 },
    { x: 4, y: 6, a: Math.PI * 0.18, len: 30 },
    { x: 2, y: boxH * 0.55, a: Math.PI * 0.02, len: 32 },
    { x: 6, y: boxH - 6, a: -Math.PI * 0.18, len: 28 },
    { x: 40, y: boxH - 2, a: -Math.PI * 0.35, len: 20 },
  ];

  seeds.forEach((seed) => {
    clusters.push({ segs: makeBranches(seed.x, seed.y, seed.a, seed.len, 3) });
  });

  const grains = Array.from({ length: 72 }, () => {
    const onRight = rand() > 0.36;
    const edgeDist = Math.pow(rand(), 1.7) * Math.min(135, boxW * 0.3);
    return {
      x: onRight ? boxW - edgeDist : edgeDist,
      y: 3 + rand() * (boxH - 6),
      r: 0.6 + rand() * 1.3,
      threshold: Math.min(0.96, (edgeDist / Math.min(135, boxW * 0.3)) * 0.85 + rand() * 0.15),
    };
  });

  return { clusters, grains };
}

function buildAutumnLeaves(boxW, boxH) {
  const rand = createSeededRandom(20261015);
  const colors = ['#ea580c', '#d97706', '#dc2626', '#f59e0b', '#b45309'];
  const count = Math.max(16, Math.floor(boxW / 28));
  const rimLeaves = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return {
      x: 28 + t * (boxW - 56) + (rand() - 0.5) * 14,
      y: -2 - rand() * 5,
      size: 6.5 + rand() * 4.5,
      angle: (rand() - 0.5) * 1.4,
      color: colors[Math.floor(rand() * colors.length)],
      threshold: rand() * 0.88,
    };
  });
  const cornerLeaves = [
    { x: 14, y: 12, size: 8.5, angle: 0.5, color: '#ea580c', threshold: 0.25 },
    { x: 24, y: boxH - 10, size: 7.5, angle: -0.6, color: '#f59e0b', threshold: 0.5 },
    { x: boxW - 16, y: 11, size: 9, angle: -0.45, color: '#dc2626', threshold: 0.2 },
    { x: boxW - 26, y: boxH - 11, size: 8, angle: 0.7, color: '#d97706', threshold: 0.45 },
    { x: boxW - 44, y: 14, size: 7, angle: 0.2, color: '#b45309', threshold: 0.72 },
  ];
  return [...rimLeaves, ...cornerLeaves];
}

function buildSpringPetals(boxW) {
  const rand = createSeededRandom(20260405);
  const colors = ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af'];
  const count = Math.max(14, Math.floor(boxW / 34));
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return {
      x: 28 + t * (boxW - 56) + (rand() - 0.5) * 16,
      y: -1.5 - rand() * 4,
      size: 4.5 + rand() * 3.2,
      angle: (rand() - 0.5) * 1.8,
      color: colors[Math.floor(rand() * colors.length)],
      threshold: rand() * 0.88,
    };
  });
}

function buildSnowProfile() {
  const rand = createSeededRandom(20261225);
  const steps = 44;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    const edgeTaper = Math.sin(u * Math.PI);
    const bump =
      0.55 +
      0.28 * Math.sin(u * Math.PI * 5.2 + 0.4) +
      0.17 * Math.sin(u * Math.PI * 11.7 + 1.1) +
      (rand() - 0.5) * 0.14;
    return Math.max(0.12, edgeTaper * bump);
  });
}

function drawLeafShape(ctx, x, y, size, angle, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.85, -size * 0.25, 0, size);
  ctx.quadraticCurveTo(-size * 0.85, -size * 0.25, 0, -size);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.75);
  ctx.lineTo(0, size * 0.85);
  ctx.stroke();
  ctx.restore();
}

function drawPetalShape(ctx, x, y, size, angle, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.6, size * 0.7, size * 0.8, 0, size * 0.7);
  ctx.bezierCurveTo(-size * 0.7, size * 0.8, -size * 0.9, -size * 0.6, 0, -size);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
  ctx.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
  ctx.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
  ctx.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * 전체 11종(계절 4 + 날씨 4 + 테마 4, 겨울/눈 공유) 졸라맨(Stickman) 캐릭터 렌더링
 */
function drawStickmanActor(ctx, { theme, actor, boxH, waterLevel, t, isLight }) {
  if (!SUPPORTED_THEMES.has(theme)) return;

  const { x, facing, actionPhase, moveSpeed, activeEnergy } = actor;
  const ink = isLight ? '#0f172a' : '#f1f5f9';
  const baseLineW = isLight ? 2.1 : 1.9;
  const idleBob = Math.sin(t * 3.4) * 0.8;
  const walkStep = Math.min(1, moveSpeed * 0.25) * Math.sin(t * 22) * 3.2;

  const footY = 0;
  const hipY = -8 + idleBob * 0.5;
  const shoulderY = -16.5 + idleBob;
  const headY = -21.5 + idleBob;
  const alpha = (isLight ? 0.84 : 0.72) + (isLight ? 0.16 : 0.28) * activeEnergy;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ── 맑음: 체크무늬 돗자리 + 빨대 음료수 + 누워 쉬는 졸라맨 (독립 포즈) ──
  if (theme === 'sunny') {
    const matW = 46;
    const matH = 4.2;
    const matLeft = x - matW / 2;

    ctx.fillStyle = isLight ? '#ef4444' : '#f87171';
    ctx.beginPath();
    ctx.roundRect(matLeft, -matH + 0.8, matW, matH, 1.8);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let sx = matLeft + 4; sx < matLeft + matW - 4; sx += 8) {
      ctx.fillRect(sx, -matH + 0.8, 3.5, matH);
    }
    ctx.strokeStyle = isLight ? '#b91c1c' : '#fecaca';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(matLeft, -matH + 0.8, matW, matH);

    // 음료수 컵 + 빨대
    const cupX = x + 15;
    ctx.fillStyle = isLight ? '#0284c7' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cupX - 2.4, -matH + 0.5);
    ctx.lineTo(cupX + 2.4, -matH + 0.5);
    ctx.lineTo(cupX + 3.0, -matH - 5.5);
    ctx.lineTo(cupX - 3.0, -matH - 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cupX + 0.5, -matH - 5.2);
    ctx.lineTo(cupX + 2.2, -matH - 9.2);
    ctx.lineTo(cupX + 4.4, -matH - 8.6);
    ctx.stroke();

    const breathe = Math.sin(t * 2.4) * 0.6;
    const sitUp = actionPhase * 5.2;
    const hipX = x - 1;
    const hipYLocal = -matH - 0.5;
    const shX = x - 10 + sitUp * 0.55;
    const shY = -matH - 3.6 - sitUp - breathe * 0.5;
    const hdX = shX - 4.2 + sitUp * 0.25;
    const hdY = shY - 2.4 - sitUp * 0.3;

    ctx.strokeStyle = ink;
    ctx.lineWidth = baseLineW;
    ctx.beginPath();
    ctx.moveTo(hipX, hipYLocal);
    ctx.lineTo(hipX + 5.5, hipYLocal - 5.2);
    ctx.lineTo(hipX + 10.5, hipYLocal);
    ctx.moveTo(hipX, hipYLocal);
    ctx.lineTo(hipX + 11.5, hipYLocal - 1.2);
    ctx.moveTo(hipX, hipYLocal);
    ctx.lineTo(shX, shY);
    ctx.moveTo(shX, shY);
    ctx.lineTo(hdX - 1.5, hdY + 2.5);
    if (actionPhase > 0.08) {
      const wave = Math.sin(actionPhase * Math.PI * 3) * 3.2;
      ctx.moveTo(shX, shY);
      ctx.lineTo(shX + 4.5 + wave, shY - 7.5);
    } else {
      ctx.moveTo(shX, shY);
      ctx.lineTo(shX + 4.5, shY + 2.2);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hdX, hdY, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? '#ffffff' : '#0f172a';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0f172a' : '#facc15';
    ctx.fillRect(hdX - 2.2, hdY - 1.2, 4.4, 1.5);

    if (actionPhase <= 0.05) {
      const zPhase = (t * 0.7) % 1;
      ctx.fillStyle = isLight
        ? `rgba(217, 119, 6, ${(0.82 * (1 - zPhase)).toFixed(2)})`
        : `rgba(253, 224, 71, ${(0.85 * (1 - zPhase)).toFixed(2)})`;
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('z', hdX - 5 + zPhase * 3, hdY - 6 - zPhase * 9);
    }

    ctx.restore();
    return;
  }

  // ── 여름: 입력창 물속으로 이어지는 호스 먼저 그리기 ──
  if (theme === 'summer') {
    const intakeX = x - facing * 8;
    const intakeY = Math.min(boxH - 5, Math.max(12, boxH * (1 - waterLevel * 0.68)));
    const nozzleBackX = x + facing * 3;
    const nozzleBackY = shoulderY + 3;

    ctx.beginPath();
    ctx.moveTo(intakeX, intakeY);
    ctx.bezierCurveTo(
      intakeX - facing * 10,
      intakeY - 12,
      x - facing * 14,
      shoulderY + 10,
      nozzleBackX,
      nozzleBackY
    );
    ctx.strokeStyle = isLight ? '#0369a1' : '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.strokeStyle = isLight ? 'rgba(224,242,254,0.85)' : 'rgba(186,230,253,0.7)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0284c7' : '#7dd3fc';
    ctx.beginPath();
    ctx.roundRect(intakeX - 2.6, intakeY - 2, 5.2, 4.5, 1.5);
    ctx.fill();

    if (actionPhase > 0.15) {
      ctx.beginPath();
      ctx.arc(intakeX + Math.sin(t * 28) * 2, intakeY - 4 * (1 - actionPhase), 1.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
    }
  }

  // ── 번개: 전봇대(Utility Pole) + 낙뢰 ──
  const isShocked = theme === 'thunder' && actionPhase > 0.06;
  if (theme === 'thunder') {
    const poleX = x - facing * 8.5;
    const poleTopY = -33;
    ctx.strokeStyle = isLight ? '#475569' : '#94a3b8';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(poleX, 0.5);
    ctx.lineTo(poleX, poleTopY);
    ctx.stroke();

    ctx.strokeStyle = isLight ? '#64748b' : '#cbd5e1';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(poleX - 8, poleTopY + 5);
    ctx.lineTo(poleX + 8, poleTopY + 5);
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0284c7' : '#38bdf8';
    [-6, 6].forEach((ox) => {
      ctx.beginPath();
      ctx.arc(poleX + ox, poleTopY + 3.6, 1.4, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = isLight ? 'rgba(71, 85, 105, 0.45)' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(poleX - 6, poleTopY + 4);
    ctx.quadraticCurveTo(poleX - 18, poleTopY + 9, poleX - 28, poleTopY + 6);
    ctx.moveTo(poleX + 6, poleTopY + 4);
    ctx.quadraticCurveTo(poleX + 18, poleTopY + 9, poleX + 28, poleTopY + 6);
    ctx.stroke();

    if (isShocked) {
      const jitter = Math.sin(t * 90) * 2.2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, actionPhase * 1.4);
      ctx.beginPath();
      ctx.moveTo(poleX + 4 + jitter, -40);
      ctx.lineTo(poleX - 3, -36.5);
      ctx.lineTo(poleX + 2.5, -34.5);
      ctx.lineTo(poleX, poleTopY + 1);
      ctx.strokeStyle = isLight ? '#d97706' : '#fde047';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(poleX, -18);
      ctx.lineTo((poleX + x) * 0.5, -15 + Math.sin(t * 75) * 2.5);
      ctx.lineTo(x, -16);
      ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── 별똥별: 타이핑 시 상단을 가로지르는 별똥별 궤적 ──
  if (theme === 'starfield' && actionPhase > 0.05) {
    const progress = 1 - actionPhase;
    const sx = x - 52 + progress * 108;
    const sy = -36 + progress * 14;
    ctx.save();
    ctx.globalAlpha = Math.sin(actionPhase * Math.PI);
    const tailGrad = ctx.createLinearGradient(sx, sy, sx - 32, sy - 6);
    tailGrad.addColorStop(0, isLight ? '#d97706' : '#fef08a');
    tailGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 32, sy - 6);
    ctx.stroke();
    drawFourPointStar(ctx, sx, sy, 3.8, isLight ? '#d97706' : '#fef08a', 1);
    ctx.restore();
  }

  // ── 매트릭스: 슬로우모션 총알 + 음파 잔상 링 ──
  const matrixDodge = theme === 'matrix' ? Math.sin(actionPhase * Math.PI) : 0;
  if (theme === 'matrix' && actionPhase > 0.04) {
    const progress = 1 - actionPhase;
    const bx = x + facing * (46 - progress * 96);
    const by = -19.5;
    const trailDir = facing;

    ctx.save();
    // 총알 궤적(초록/금빛 슬로우모션 웨이브)
    const bGrad = ctx.createLinearGradient(bx, by, bx + trailDir * 36, by);
    bGrad.addColorStop(0, isLight ? 'rgba(22, 163, 74, 0.85)' : 'rgba(74, 222, 128, 0.9)');
    bGrad.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.strokeStyle = bGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + trailDir * 36, by);
    ctx.stroke();

    // 슬로우모션 음파 파동 링 3개
    for (let r = 0; r < 3; r++) {
      const rx = bx + trailDir * (7 + r * 9);
      ctx.beginPath();
      ctx.ellipse(rx, by, 1.4, 3.4 + r * 1.1, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isLight
        ? `rgba(22, 163, 74, ${(0.55 - r * 0.14).toFixed(2)})`
        : `rgba(134, 239, 172, ${(0.65 - r * 0.16).toFixed(2)})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // 금색 탄두
    ctx.fillStyle = isLight ? '#d97706' : '#facc15';
    ctx.beginPath();
    ctx.ellipse(bx, by, 2.8, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── 캐릭터 로컬 좌표계 (x 기준, facing 방향 반전) ──
  const shockJitterX = isShocked ? Math.sin(t * 85) * 1.6 * actionPhase : 0;
  const shockJitterY = isShocked ? Math.cos(t * 72) * 0.9 * actionPhase : 0;
  const hopY =
    theme === 'spring'
      ? -Math.sin(actionPhase * Math.PI) * 5.5
      : theme === 'confetti'
      ? -Math.sin(actionPhase * Math.PI) * 7.5
      : 0;

  ctx.translate(x + shockJitterX, footY + shockJitterY + hopY);
  ctx.scale(facing, 1);

  const lean =
    theme === 'winter'
      ? actionPhase > 0.55
        ? -0.18 * ((actionPhase - 0.55) / 0.45)
        : 0.24 * (actionPhase / 0.55)
      : theme === 'autumn'
      ? 0.16 + Math.sin(actionPhase * Math.PI) * 0.2
      : theme === 'summer'
      ? -0.14 * actionPhase
      : theme === 'thunder'
      ? isShocked
        ? Math.sin(t * 65) * 0.14
        : -0.22
      : theme === 'matrix'
      ? -1.28 * matrixDodge // 아이코닉한 림보 뒤로 젖히기!
      : theme === 'bubbles'
      ? 0.14 * actionPhase
      : theme === 'confetti'
      ? Math.sin(actionPhase * Math.PI * 2) * 0.14
      : 0;

  const bodyColor = isShocked
    ? Math.floor(t * 18) % 2 === 0
      ? isLight
        ? '#d97706'
        : '#facc15'
      : isLight
      ? '#0284c7'
      : '#38bdf8'
    : theme === 'matrix'
    ? isLight
      ? '#065f46'
      : '#4ade80'
    : ink;

  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = isShocked ? 2.3 : baseLineW;

  // 다리 (매트릭스 림보 시 무릎 굽혀 지탱 / 컨페티 점프 시 다리 벌림)
  if (theme === 'matrix' && matrixDodge > 0.1) {
    // 슬로우모션 잔상(Ghost afterimage)
    ctx.save();
    ctx.globalAlpha = 0.22 * matrixDodge;
    ctx.translate(0, hipY);
    ctx.rotate(lean * 0.55);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, shoulderY - hipY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY - hipY, 3.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 무릎 굽힌 림보 다리
    const kneeDrop = matrixDodge * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, hipY + kneeDrop);
    ctx.lineTo(-4.5, -4);
    ctx.lineTo(-5.5, 0);
    ctx.moveTo(0, hipY + kneeDrop);
    ctx.lineTo(5.2, -3.5);
    ctx.lineTo(4.2, 0);
    ctx.stroke();
  } else if (theme === 'confetti' && actionPhase > 0.08) {
    const spread = Math.sin(actionPhase * Math.PI) * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(-4.2 - spread, -1);
    ctx.moveTo(0, hipY);
    ctx.lineTo(4.2 + spread, -1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(-3.8 + walkStep, 0);
    ctx.moveTo(0, hipY);
    ctx.lineTo(4.2 - walkStep, 0);
    ctx.stroke();
  }

  // ── 몸통 & 머리 (기울기 적용) ──
  const hipOffsetY = theme === 'matrix' ? matrixDodge * 2.5 : 0;
  ctx.save();
  ctx.translate(0, hipY + hipOffsetY);
  ctx.rotate(lean);

  const torsoH = shoulderY - hipY;
  const headLocalY = headY - hipY;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, torsoH);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, headLocalY, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = isLight ? '#ffffff' : '#0f172a';
  ctx.fill();
  ctx.stroke();

  // ── 테마별 팔 & 소품 ──
  if (theme === 'winter') {
    const swingAngle =
      actionPhase > 0.55
        ? -2.1 + ((1 - actionPhase) / 0.45) * 0.25
        : actionPhase > 0
        ? -1.85 + ((0.55 - actionPhase) / 0.55) * 2.55
        : -0.55 + Math.sin(t * 2.5) * 0.08;
    const handX = Math.cos(swingAngle) * 7.5;
    const handY = torsoH + Math.sin(swingAngle) * 7.5;

    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(swingAngle + 0.55);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(10.5, 0);
    ctx.stroke();
    ctx.strokeStyle = isLight ? '#0284c7' : '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8.5, -5.5);
    ctx.quadraticCurveTo(11.8, 0, 8.5, 6);
    ctx.stroke();
    ctx.restore();
  } else if (theme === 'autumn') {
    const sweep = Math.sin(actionPhase * Math.PI * 1.4) * 0.72;
    const armX = 5.5 + Math.sin(actionPhase * Math.PI) * 3.5;
    const armY = torsoH + 3.5;

    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(armX, armY);
    ctx.moveTo(0, torsoH + 1.5);
    ctx.lineTo(armX - 3, armY + 2.5);
    ctx.stroke();

    ctx.save();
    ctx.translate(armX, armY);
    ctx.rotate(0.45 - sweep);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.lineTo(4, 10.5);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(2.5, 9);
    ctx.lineTo(8.5, 13.5);
    ctx.lineTo(0.5, 14.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  } else if (theme === 'summer') {
    const aimY = torsoH + 2.2;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(6.5, aimY);
    ctx.moveTo(0, torsoH + 1.8);
    ctx.lineTo(4.2, aimY + 2.4);
    ctx.stroke();

    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = isLight ? '#0369a1' : '#bae6fd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(4.5, aimY - 2.6, 8.5, 4.2, 1.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f97316';
    ctx.fillRect(12.2, aimY - 1.9, 2.5, 2.8);

    if (actionPhase > 0.08) {
      const jetLen = 28 + 38 * actionPhase;
      ctx.beginPath();
      ctx.moveTo(14.5, aimY - 0.5);
      ctx.quadraticCurveTo(
        14.5 + jetLen * 0.55,
        aimY - 9 * actionPhase,
        14.5 + jetLen,
        aimY + 5 * (1 - actionPhase)
      );
      ctx.strokeStyle = isLight
        ? `rgba(14, 165, 233, ${(0.85 * actionPhase).toFixed(2)})`
        : `rgba(125, 211, 252, ${(0.92 * actionPhase).toFixed(2)})`;
      ctx.lineWidth = 2.6 * actionPhase + 0.8;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 * actionPhase).toFixed(2)})`;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
  } else if (theme === 'spring') {
    // 밀짚모자 + 핑크 리본
    ctx.strokeStyle = isLight ? '#b45309' : '#f59e0b';
    ctx.fillStyle = isLight ? '#fde68a' : '#fcd34d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, headLocalY - 3.0, 6.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headLocalY - 3.2, 3.2, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-3.0, headLocalY - 3.3);
    ctx.lineTo(3.0, headLocalY - 3.3);
    ctx.stroke();

    const wave = Math.sin(actionPhase * Math.PI * 2 + t * 2.5) * 2.4;
    const fHandX = 6.2;
    const fHandY = torsoH + 1.2 - actionPhase * 3.8 + wave * 0.35;
    const bHandX = -5.2;
    const bHandY = torsoH + 5.0;

    ctx.strokeStyle = ink;
    ctx.lineWidth = baseLineW;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(fHandX, fHandY);
    ctx.moveTo(0, torsoH + 1.2);
    ctx.lineTo(bHandX, bHandY);
    ctx.stroke();

    // 꽃다발
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fHandX - 0.5, fHandY + 1.5);
    ctx.lineTo(fHandX + 1.8, fHandY - 5.5);
    ctx.moveTo(fHandX, fHandY + 1.2);
    ctx.lineTo(fHandX - 1.5, fHandY - 4.8);
    ctx.moveTo(fHandX + 0.5, fHandY + 1.2);
    ctx.lineTo(fHandX + 4.0, fHandY - 4.2);
    ctx.stroke();

    [
      { x: fHandX + 1.8, y: fHandY - 6.0, c: '#f472b6' },
      { x: fHandX - 1.6, y: fHandY - 5.2, c: '#fb7185' },
      { x: fHandX + 4.2, y: fHandY - 4.6, c: '#facc15' },
    ].forEach((fl) => {
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = fl.c;
      ctx.fill();
    });

    // 피크닉 바구니
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(bHandX, bHandY + 2.2, 2.8, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(bHandX - 3.4, bHandY + 2.2, 6.8, 4.4, 1.2);
    ctx.fill();
  } else if (theme === 'rain') {
    const shakeTilt =
      actionPhase > 0
        ? Math.sin(actionPhase * Math.PI * 3.0) * 0.32 * actionPhase
        : Math.sin(t * 2.1) * 0.05;
    const handX = 4.2;
    const handY = torsoH + 1.5;

    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(handX, handY);
    ctx.moveTo(0, torsoH + 1.5);
    ctx.lineTo(-3.8, torsoH + 5.2);
    ctx.stroke();

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(shakeTilt);
    ctx.strokeStyle = isLight ? '#334155' : '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 2.5);
    ctx.lineTo(0, -17.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1.5, 2.5, 1.5, 0, Math.PI);
    ctx.stroke();

    const canopyY = -12.5;
    const canopyR = 11.5;
    ctx.beginPath();
    ctx.arc(0, canopyY, canopyR, Math.PI, 0, false);
    ctx.quadraticCurveTo(canopyR * 0.5, canopyY - 1.8, 0, canopyY);
    ctx.quadraticCurveTo(-canopyR * 0.5, canopyY - 1.8, -canopyR, canopyY);
    ctx.closePath();
    ctx.fillStyle = isLight ? '#2563eb' : '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = isLight ? '#1d4ed8' : '#e0f2fe';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, canopyY - canopyR);
    ctx.quadraticCurveTo(-4, canopyY - 6, -4.5, canopyY - 0.5);
    ctx.moveTo(0, canopyY - canopyR);
    ctx.quadraticCurveTo(4, canopyY - 6, 4.5, canopyY - 0.5);
    ctx.stroke();

    const dropT = (t * 2.4) % 1;
    const dropX = Math.sin(Math.floor(t * 2.4) * 3.7) * 7.5;
    const domeTopY = canopyY - Math.sqrt(Math.max(1, canopyR * canopyR - dropX * dropX));
    ctx.beginPath();
    ctx.arc(dropX, domeTopY - dropT * 5.5, 1.15 * (1 - dropT * 0.5), 0, Math.PI * 2);
    ctx.fillStyle = isLight
      ? `rgba(14, 165, 233, ${(0.75 * (1 - dropT)).toFixed(2)})`
      : `rgba(186, 230, 253, ${(0.85 * (1 - dropT)).toFixed(2)})`;
    ctx.fill();
    ctx.restore();
  } else if (theme === 'thunder') {
    if (isShocked) {
      ctx.beginPath();
      ctx.moveTo(0, torsoH + 1);
      ctx.lineTo(6.5, torsoH - 4.5);
      ctx.moveTo(0, torsoH + 1);
      ctx.lineTo(-6.2, torsoH - 3.8);
      ctx.stroke();

      ctx.strokeStyle = isLight ? '#d97706' : '#fde047';
      ctx.lineWidth = 1.1;
      for (let i = -2; i <= 2; i++) {
        const a = -Math.PI / 2 + i * 0.42;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3.8, headLocalY + Math.sin(a) * 3.8);
        ctx.lineTo(Math.cos(a) * 7.5, headLocalY + Math.sin(a) * 7.5);
        ctx.stroke();
      }

      ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-7, torsoH + 2);
      ctx.lineTo(-4.5, torsoH - 0.5);
      ctx.lineTo(-6.5, torsoH - 3);
      ctx.moveTo(7, torsoH + 3);
      ctx.lineTo(4.8, torsoH + 0.5);
      ctx.lineTo(6.8, torsoH - 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, torsoH + 1);
      ctx.lineTo(4.2, torsoH + 4.5);
      ctx.lineTo(1.2, torsoH + 5.5);
      ctx.moveTo(0, torsoH + 1);
      ctx.lineTo(-4.5, torsoH + 3.5);
      ctx.stroke();
    }
  } else if (theme === 'matrix') {
    // 네오 검은 선글라스
    ctx.fillStyle = isLight ? '#0f172a' : '#020617';
    ctx.fillRect(-1.5, headLocalY - 1.2, 5.2, 1.7);

    // 불릿타임 시 양팔 파닥이며 균형 잡기
    const flail = matrixDodge > 0.05 ? Math.sin(t * 16) * 3.2 * matrixDodge : 0;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(5.8, torsoH - 2.2 + flail);
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(-5.5, torsoH + 2.5 - flail);
    ctx.stroke();
  } else if (theme === 'starfield') {
    // 별똥별: 두 손을 가슴 앞에 공손히 모으고 소원 빌기
    const prayLift = actionPhase * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1.5);
    ctx.lineTo(3.8, torsoH + 3.6 - prayLift);
    ctx.lineTo(4.6, torsoH + 1.2 - prayLift);
    ctx.moveTo(0, torsoH + 1.5);
    ctx.lineTo(2.4, torsoH + 4.2 - prayLift);
    ctx.lineTo(4.6, torsoH + 1.2 - prayLift);
    ctx.stroke();

    // 머리 위 은은한 소원 별빛
    const glowScale = 0.65 + 0.35 * Math.sin(t * 3.5) + actionPhase * 0.9;
    drawFourPointStar(
      ctx,
      4.5,
      headLocalY - 5.5 - actionPhase * 3,
      2.4 * glowScale,
      isLight ? '#d97706' : '#fde047',
      0.55 + actionPhase * 0.45
    );
  } else if (theme === 'bubbles') {
    // 비눗방울: 입 앞에 동그란 비눗방울 장난감 막대 들고 후~ 불기
    const handX = 5.4;
    const handY = torsoH + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(handX, handY);
    ctx.moveTo(0, torsoH + 1.4);
    ctx.lineTo(-3.6, torsoH + 4.8);
    ctx.stroke();

    // 비눗방울 막대 (손잡이 + 동그란 고리)
    ctx.strokeStyle = isLight ? '#db2777' : '#f472b6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(handX, handY + 1.5);
    ctx.lineTo(handX + 2.2, headLocalY + 1.2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(handX + 2.8, headLocalY - 0.6, 2.2, 0, Math.PI * 2);
    ctx.strokeStyle = isLight ? '#0284c7' : '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 후~ 불 때 막대 앞에서 커지는 거품
    if (actionPhase > 0.15) {
      ctx.beginPath();
      ctx.arc(handX + 6.5, headLocalY - 1.2, 1.5 + actionPhase * 2.2, 0, Math.PI * 2);
      ctx.strokeStyle = isLight ? 'rgba(14, 165, 233, 0.85)' : 'rgba(186, 230, 253, 0.9)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  } else if (theme === 'confetti') {
    // 컨페티: 알록달록 꼬깔모자 + 파티 폭죽 팡!
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(-3.2, headLocalY - 2.8);
    ctx.lineTo(0, headLocalY - 10.5);
    ctx.lineTo(3.2, headLocalY - 2.8);
    ctx.closePath();
    ctx.fill();
    // 꼬깔모자 노란 줄무늬 + 방울
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-2.0, headLocalY - 5.2);
    ctx.lineTo(2.0, headLocalY - 5.2);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, headLocalY - 10.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // 양팔 신나게 만세! + 폭죽(Party Popper)
    const cheer = Math.sin(actionPhase * Math.PI * 2 + t * 4) * 1.8;
    const rHandX = 6.0;
    const rHandY = torsoH - 3.5 - actionPhase * 3.0 + cheer * 0.4;
    ctx.strokeStyle = ink;
    ctx.lineWidth = baseLineW;
    ctx.beginPath();
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(rHandX, rHandY);
    ctx.moveTo(0, torsoH + 1);
    ctx.lineTo(-5.8, torsoH - 3.0 - actionPhase * 2.5 - cheer * 0.4);
    ctx.stroke();

    // 파티 폭죽 콘
    ctx.fillStyle = '#8b5cf6';
    ctx.beginPath();
    ctx.moveTo(rHandX - 0.5, rHandY + 1.0);
    ctx.lineTo(rHandX + 4.5, rHandY - 3.5);
    ctx.lineTo(rHandX + 1.5, rHandY - 5.0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore(); // body lean
  ctx.restore(); // actor transform
}

/**
 * 검색창 전용 계절·날씨·테마 인터랙션 + 졸라맨(Stickman) 캐릭터 효과 (Canvas 오버레이)
 */
export default function SearchSeasonalFX({ value = '', activityCount = 0 }) {
  const canvasRef = useRef(null);
  const [effect, setEffect] = useState(null);

  const stateRef = useRef({
    accumulation: 0.48,
    frost: 0.38,
    waterLevel: 0.52,
    lastActivityAt: 0,
    nextBoltAt: 0,
    nextBubbleAt: 0,
    hasQuery: false,
    bursts: [],
    ripples: [],
    shake: 0,
    actor: {
      x: 420,
      targetX: 420,
      facing: -1,
      actionPhase: 0,
      moveSpeed: 0,
      activeEnergy: 0.3,
    },
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    setEffect(readInitialEffect());

    const onEffectChange = (e) => {
      setEffect(e?.detail?.effect || null);
    };
    window.addEventListener('nard-effect-change', onEffectChange);
    return () => window.removeEventListener('nard-effect-change', onEffectChange);
  }, []);

  const theme = resolveSearchTheme(effect);

  // 키 입력마다 테마별 졸라맨 액션 + 파티클 버스트 트리거
  useEffect(() => {
    const st = stateRef.current;
    st.hasQuery = value.trim().length > 0;
    if (activityCount === 0 || !theme) return;

    const now = performance.now();
    st.lastActivityAt = now;
    st.shake = 1;

    const canvas = canvasRef.current;
    const padX = 14;
    const padTop = 40;
    const boxW = canvas ? Math.max(200, canvas.clientWidth - padX * 2) : 560;
    const boxH = canvas ? Math.max(44, canvas.clientHeight - padTop - 10) : 52;
    const minX = 48;
    const maxX = Math.max(minX + 40, boxW - 48);

    const actor = st.actor;
    actor.actionPhase = 1;
    actor.activeEnergy = 1;

    if (theme === 'winter') {
      const goRight = activityCount % 3 !== 0;
      const nextTarget = goRight
        ? maxX - Math.random() * Math.min(110, (maxX - minX) * 0.32)
        : minX + Math.random() * Math.min(90, (maxX - minX) * 0.28);
      actor.facing = nextTarget >= actor.x ? 1 : -1;
      actor.targetX = nextTarget;

      const hadFrost = st.frost > 0.04;
      const hadSnow = st.accumulation > 0.04;
      st.frost = Math.max(0, st.frost - 0.16);
      st.accumulation = Math.max(0, st.accumulation - 0.14);

      const hitX = actor.x + actor.facing * 14;
      const shardCount = hadFrost || hadSnow ? 10 : 5;
      for (let i = 0; i < shardCount; i++) {
        st.bursts.push({
          kind: i < 7 ? 'ice' : 'snow',
          x: hitX + (Math.random() - 0.5) * 24,
          y: -1 + Math.random() * 14,
          vx: (Math.random() - 0.5) * 4.4 + actor.facing * 0.8,
          vy: -2.0 - Math.random() * 3.0,
          gravity: 0.15,
          size: i < 7 ? 2.6 + Math.random() * 3.4 : 1.7 + Math.random() * 2.2,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.3,
          life: 1,
          decay: 0.025 + Math.random() * 0.016,
        });
      }
      st.ripples.push({
        x: Math.max(18, Math.min(boxW - 18, hitX)),
        y: 8 + Math.random() * 14,
        r: 3,
        maxR: 24 + Math.random() * 14,
        alpha: 0.72,
        kind: 'ice',
      });
    } else if (theme === 'autumn') {
      const stepDir = actor.x > boxW * 0.78 ? -1 : actor.x < boxW * 0.22 ? 1 : actor.facing || 1;
      actor.facing = stepDir;
      actor.targetX = Math.max(minX, Math.min(maxX, actor.x + stepDir * (44 + Math.random() * 32)));

      st.accumulation = Math.max(0, st.accumulation - 0.15);
      st.frost = Math.max(0, st.frost - 0.17);

      const colors = ['#ea580c', '#d97706', '#dc2626', '#f59e0b', '#b45309'];
      const sweepX = actor.x + actor.facing * 12;
      for (let i = 0; i < 7; i++) {
        st.bursts.push({
          kind: 'leaf',
          x: sweepX + (Math.random() - 0.5) * 24,
          y: -2 + Math.random() * 8,
          vx: actor.facing * (2.2 + Math.random() * 3.2),
          vy: -1.6 - Math.random() * 2.5,
          gravity: 0.06,
          size: 5.5 + Math.random() * 4,
          angle: Math.random() * Math.PI * 2,
          spin: actor.facing * (0.12 + Math.random() * 0.18),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: 0.018 + Math.random() * 0.012,
        });
      }
    } else if (theme === 'summer') {
      const prevLevel = st.waterLevel;
      st.waterLevel = Math.max(0.06, st.waterLevel - 0.11);
      st.accumulation = Math.max(0.1, st.accumulation - 0.12);

      if (actor.x < minX + 20) actor.facing = 1;
      else if (actor.x > maxX - 20) actor.facing = -1;
      actor.targetX = Math.max(minX + 12, Math.min(maxX - 12, actor.x - actor.facing * 6));

      const nozzleX = actor.x + actor.facing * 15;
      const nozzleY = -14;
      const sprayCount = prevLevel > 0.08 ? 11 : 4;
      for (let i = 0; i < sprayCount; i++) {
        const speed = 2.6 + Math.random() * 4.2;
        const spreadAngle = -0.38 + (Math.random() - 0.5) * 0.42;
        st.bursts.push({
          kind: 'water',
          x: nozzleX,
          y: nozzleY + (Math.random() - 0.5) * 3,
          vx: actor.facing * Math.cos(spreadAngle) * speed,
          vy: Math.sin(spreadAngle) * speed - 0.8,
          gravity: 0.15,
          size: 1.7 + Math.random() * 2.5,
          angle: 0,
          spin: 0,
          life: 1,
          decay: 0.024 + Math.random() * 0.014,
        });
      }
      st.ripples.push({
        x: Math.max(20, Math.min(boxW - 20, actor.x - actor.facing * 8)),
        y: Math.min(boxH - 6, boxH * (1 - st.waterLevel * 0.72)),
        r: 3,
        maxR: 34 + Math.random() * 18,
        alpha: 0.62,
        kind: 'water',
      });
    } else if (theme === 'spring') {
      const stepDir = actor.x > boxW * 0.8 ? -1 : actor.x < boxW * 0.2 ? 1 : actor.facing || 1;
      actor.facing = stepDir;
      actor.targetX = Math.max(minX, Math.min(maxX, actor.x + stepDir * (30 + Math.random() * 24)));

      st.accumulation = Math.max(0, st.accumulation - 0.16);
      const colors = ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af'];
      for (let i = 0; i < 7; i++) {
        const fromBouquet = i < 4;
        st.bursts.push({
          kind: 'petal',
          x: fromBouquet ? actor.x + actor.facing * 8 : 24 + Math.random() * (boxW - 48),
          y: fromBouquet ? -18 + Math.random() * 4 : -1 + Math.random() * 10,
          vx: (Math.random() - 0.4) * 2.8 + (fromBouquet ? actor.facing * 0.8 : 0),
          vy: -1.6 - Math.random() * 2.0,
          gravity: 0.038,
          size: 4.5 + Math.random() * 3,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.16,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: 0.017 + Math.random() * 0.012,
        });
      }
    } else if (theme === 'rain') {
      const stepDir = actor.x > boxW * 0.78 ? -1 : actor.x < boxW * 0.22 ? 1 : actor.facing || 1;
      actor.facing = stepDir;
      actor.targetX = Math.max(minX, Math.min(maxX, actor.x + stepDir * (18 + Math.random() * 20)));

      st.accumulation = Math.max(0, st.accumulation - 0.16);
      for (let i = 0; i < 9; i++) {
        const fromUmbrella = i < 6;
        const side = i % 2 === 0 ? 1 : -1;
        st.bursts.push({
          kind: 'water',
          x: fromUmbrella
            ? actor.x + side * (8 + Math.random() * 6)
            : 36 + Math.random() * (boxW - 72),
          y: fromUmbrella ? -22 + Math.random() * 4 : 0,
          vx: fromUmbrella
            ? side * (1.8 + Math.random() * 2.6)
            : (Math.random() - 0.5) * 2.8,
          vy: fromUmbrella ? -1.2 - Math.random() * 2.0 : -1.4 - Math.random() * 1.8,
          gravity: 0.16,
          size: 1.5 + Math.random() * 1.9,
          angle: 0,
          spin: 0,
          life: 1,
          decay: 0.028 + Math.random() * 0.016,
        });
      }
    } else if (theme === 'thunder') {
      st.accumulation = Math.max(0, st.accumulation - 0.14);
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 3.2;
        st.bursts.push({
          kind: 'spark',
          x: actor.x + (Math.random() - 0.5) * 10,
          y: -14 + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          gravity: 0.08,
          size: 2.2 + Math.random() * 2.4,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.35,
          color: i % 2 === 0 ? '#facc15' : '#38bdf8',
          life: 1,
          decay: 0.036 + Math.random() * 0.02,
        });
      }
    } else if (theme === 'sunny') {
      for (let i = 0; i < 6; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 1.2 + Math.random() * 2.2;
        st.bursts.push({
          kind: 'sun',
          x: actor.x + (Math.random() - 0.5) * 28,
          y: -12 - Math.random() * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          gravity: 0.02,
          size: 2.2 + Math.random() * 2.2,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.12,
          life: 1,
          decay: 0.022 + Math.random() * 0.014,
        });
      }
    } else if (theme === 'matrix') {
      // 불릿타임: 초록 디지털 비트 파티클이 슬로우모션으로 퍼짐
      const chars = ['0', '1', 'A', 'F', '<', '>'];
      for (let i = 0; i < 6; i++) {
        st.bursts.push({
          kind: 'code',
          x: actor.x + (Math.random() - 0.5) * 32,
          y: -16 + (Math.random() - 0.5) * 12,
          vx: -actor.facing * (0.6 + Math.random() * 1.4),
          vy: -0.4 - Math.random() * 0.9,
          gravity: 0.018,
          size: 8 + Math.random() * 3,
          char: chars[Math.floor(Math.random() * chars.length)],
          angle: 0,
          spin: 0,
          life: 1,
          decay: 0.015 + Math.random() * 0.01,
        });
      }
    } else if (theme === 'starfield') {
      // 소원 빌기: 황금 별가루가 피어오름
      for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * (0.2 + Math.random() * 0.6);
        const speed = 0.8 + Math.random() * 1.8;
        st.bursts.push({
          kind: 'wish',
          x: actor.x + (Math.random() - 0.5) * 22,
          y: -22 - Math.random() * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.3,
          gravity: -0.01,
          size: 2.2 + Math.random() * 2.2,
          angle: 0,
          spin: 0,
          life: 1,
          decay: 0.018 + Math.random() * 0.012,
        });
      }
    } else if (theme === 'bubbles') {
      // 비눗방울 막대 앞에서 무지갯빛 비눗방울 여러 개 몽글몽글 생성
      const tints = ['14, 165, 233', '168, 85, 247', '236, 72, 153', '56, 189, 248'];
      const wandX = actor.x + actor.facing * 9;
      for (let i = 0; i < 5; i++) {
        st.bursts.push({
          kind: 'bubble',
          x: wandX + (Math.random() - 0.5) * 4,
          y: -21 + (Math.random() - 0.5) * 4,
          vx: actor.facing * (0.8 + Math.random() * 1.6),
          vy: -0.7 - Math.random() * 1.3,
          gravity: -0.014,
          size: 2.6 + Math.random() * 4.0,
          tint: tints[Math.floor(Math.random() * tints.length)],
          angle: Math.random() * Math.PI * 2,
          spin: 0.08,
          life: 1,
          decay: 0.012 + Math.random() * 0.008,
        });
      }
    } else if (theme === 'confetti') {
      // 파티 폭죽 팡! 형형색색 컨페티 색종이 조각
      const colors = ['#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#ef4444'];
      const popX = actor.x + actor.facing * 9;
      for (let i = 0; i < 12; i++) {
        const spread = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 1.8 + Math.random() * 3.4;
        st.bursts.push({
          kind: 'confetti',
          x: popX,
          y: -22,
          vx: Math.cos(spread) * speed + actor.facing * 0.5,
          vy: Math.sin(spread) * speed - 0.8,
          gravity: 0.075,
          size: 3.4 + Math.random() * 2.8,
          color: colors[Math.floor(Math.random() * colors.length)],
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.3,
          life: 1,
          decay: 0.016 + Math.random() * 0.01,
        });
      }
    }

    if (st.bursts.length > 76) st.bursts.splice(0, st.bursts.length - 76);
    if (st.ripples.length > 14) st.ripples.splice(0, st.ripples.length - 14);
  }, [activityCount, value, theme]);

  // 캔버스 렌더링 루프
  useEffect(() => {
    if (!theme) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const padX = 14;
    const padTop = 40;
    const padBottom = 10;

    let cssW = 0;
    let cssH = 0;
    let boxW = 0;
    let boxH = 0;
    let frostData = null;
    let autumnLeaves = null;
    let springPetals = null;
    let snowProfile = null;
    let isVisible = true;
    let rafId = null;
    let lastTs = performance.now();

    const st = stateRef.current;
    st.accumulation = st.hasQuery ? 0.18 : 0.48;
    st.frost = st.hasQuery ? 0 : 0.38;
    st.waterLevel = st.hasQuery ? 0.25 : 0.55;
    st.bursts = [];
    st.ripples = [];
    st.nextBoltAt = 0;
    st.nextBubbleAt = 0;
    st.lastActivityAt = performance.now() - 2200;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = rect.width;
      cssH = rect.height;
      boxW = Math.max(120, cssW - padX * 2);
      boxH = Math.max(40, cssH - padTop - padBottom);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      frostData = buildFrostClusters(boxW, boxH);
      autumnLeaves = buildAutumnLeaves(boxW, boxH);
      springPetals = buildSpringPetals(boxW);
      snowProfile = buildSnowProfile();

      const defaultX =
        theme === 'summer' || theme === 'bubbles'
          ? boxW * 0.24
          : theme === 'sunny' || theme === 'starfield' || theme === 'confetti'
          ? boxW * 0.72
          : boxW * 0.78;
      st.actor.x = Math.max(48, Math.min(boxW - 48, defaultX));
      st.actor.targetX = st.actor.x;
      st.actor.facing = theme === 'summer' || theme === 'bubbles' ? 1 : -1;
    };

    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              isVisible = entry.isIntersecting;
            },
            { threshold: 0.01 }
          )
        : null;
    if (io) io.observe(canvas);

    const onVisibility = () => {
      if (!document.hidden) lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const render = (now) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden || !isVisible || !boxW || !boxH) return;

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now * 0.001;
      const isLight =
        document.documentElement.classList.contains('light') ||
        document.documentElement.getAttribute('data-theme') === 'light';

      const idleSec = (now - st.lastActivityAt) / 1000;
      if (idleSec > 2.2) {
        const targetAcc = st.hasQuery ? 0.55 : 1.0;
        const targetFrost = st.hasQuery ? 0.22 : 1.0;
        const targetWater = st.hasQuery ? 0.45 : 0.72;
        if (st.accumulation < targetAcc) {
          st.accumulation = Math.min(targetAcc, st.accumulation + dt * 0.075);
        }
        if (st.frost < targetFrost) {
          st.frost = Math.min(targetFrost, st.frost + dt * 0.068);
        }
        if (theme === 'summer' && st.waterLevel < targetWater) {
          st.waterLevel = Math.min(targetWater, st.waterLevel + dt * 0.055);
        }
      }

      const actor = st.actor;
      const dx = actor.targetX - actor.x;
      actor.x += dx * Math.min(1, dt * 8.5);
      actor.moveSpeed = Math.abs(dx);
      if (actor.actionPhase > 0) {
        // 매트릭스 불릿타임은 슬로우모션처럼 천천히 재생
        const decaySpeed = theme === 'matrix' ? 1.35 : 2.8;
        actor.actionPhase = Math.max(0, actor.actionPhase - dt * decaySpeed);
      }
      if (idleSec > 3.5) {
        actor.activeEnergy = Math.max(0.25, actor.activeEnergy - dt * 0.5);
      }
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 5.5);

      // 번개 유휴 시 주기적 자연 낙뢰
      if (theme === 'thunder' && actor.actionPhase <= 0 && idleSec > 3.0) {
        if (!st.nextBoltAt) st.nextBoltAt = now + 2600;
        if (now >= st.nextBoltAt) {
          st.nextBoltAt = now + 4500 + Math.random() * 3000;
          actor.actionPhase = 1;
          actor.activeEnergy = 1;
          for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.4 + Math.random() * 2.8;
            st.bursts.push({
              kind: 'spark',
              x: actor.x + (Math.random() - 0.5) * 10,
              y: -15 + (Math.random() - 0.5) * 10,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 0.6,
              gravity: 0.08,
              size: 2.0 + Math.random() * 2.2,
              angle: Math.random() * Math.PI * 2,
              spin: (Math.random() - 0.5) * 0.3,
              color: i % 2 === 0 ? '#facc15' : '#38bdf8',
              life: 1,
              decay: 0.036 + Math.random() * 0.02,
            });
          }
        }
      }

      // 비눗방울 유휴 시 가끔 1개씩 몽글몽글 떠올림
      if (theme === 'bubbles' && now >= (st.nextBubbleAt || 0)) {
        st.nextBubbleAt = now + 1700 + Math.random() * 1400;
        const tints = ['14, 165, 233', '168, 85, 247', '236, 72, 153'];
        st.bursts.push({
          kind: 'bubble',
          x: actor.x + actor.facing * 9,
          y: -21,
          vx: actor.facing * (0.45 + Math.random() * 0.7),
          vy: -0.45 - Math.random() * 0.6,
          gravity: -0.01,
          size: 2.4 + Math.random() * 2.4,
          tint: tints[Math.floor(Math.random() * tints.length)],
          angle: Math.random() * Math.PI * 2,
          spin: 0.07,
          life: 1,
          decay: 0.011,
        });
      }

      ctx.clearRect(0, 0, cssW, cssH);
      ctx.save();
      ctx.translate(padX, padTop);

      const radius = boxH / 2;

      // ──────────────────────────────────────────────
      // 1. 입력창 내부 오버레이 (pill 영역으로 클리핑)
      // ──────────────────────────────────────────────
      ctx.save();
      roundedRectPath(ctx, 1, 1, boxW - 2, boxH - 2, radius - 1);
      ctx.clip();

      if (theme === 'winter' && st.frost > 0.02 && frostData) {
        const f = st.frost;
        const rightSpan = Math.min(150, boxW * 0.34) * (0.35 + 0.65 * f);
        const rightGrad = ctx.createRadialGradient(
          boxW,
          boxH * 0.35,
          2,
          boxW,
          boxH * 0.5,
          rightSpan
        );
        rightGrad.addColorStop(
          0,
          isLight
            ? `rgba(148, 197, 238, ${(0.34 * f).toFixed(3)})`
            : `rgba(210, 236, 255, ${(0.24 * f).toFixed(3)})`
        );
        rightGrad.addColorStop(
          0.55,
          isLight
            ? `rgba(186, 224, 250, ${(0.14 * f).toFixed(3)})`
            : `rgba(186, 226, 255, ${(0.08 * f).toFixed(3)})`
        );
        rightGrad.addColorStop(1, 'rgba(210, 236, 255, 0)');
        ctx.fillStyle = rightGrad;
        ctx.fillRect(boxW - rightSpan, 0, rightSpan, boxH);

        const leftSpan = Math.min(115, boxW * 0.24) * (0.35 + 0.65 * f);
        const leftGrad = ctx.createRadialGradient(0, boxH * 0.72, 2, 0, boxH * 0.55, leftSpan);
        leftGrad.addColorStop(
          0,
          isLight
            ? `rgba(148, 197, 238, ${(0.28 * f).toFixed(3)})`
            : `rgba(210, 236, 255, ${(0.18 * f).toFixed(3)})`
        );
        leftGrad.addColorStop(1, 'rgba(210, 236, 255, 0)');
        ctx.fillStyle = leftGrad;
        ctx.fillRect(0, 0, leftSpan, boxH);

        ctx.lineCap = 'round';
        frostData.clusters.forEach((cluster) => {
          cluster.segs.forEach((seg) => {
            if (f <= seg.threshold) return;
            const localP = Math.min(1, (f - seg.threshold) / 0.25);
            const ex = seg.x1 + (seg.x2 - seg.x1) * localP;
            const ey = seg.y1 + (seg.y2 - seg.y1) * localP;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(ex, ey);
            ctx.lineWidth = seg.w;
            ctx.strokeStyle = isLight
              ? `rgba(71, 134, 198, ${(0.42 * localP).toFixed(3)})`
              : `rgba(226, 243, 255, ${(0.48 * localP).toFixed(3)})`;
            ctx.stroke();
          });
        });

        ctx.fillStyle = isLight
          ? `rgba(96, 165, 250, ${(0.45 * f).toFixed(3)})`
          : `rgba(232, 245, 255, ${(0.58 * f).toFixed(3)})`;
        frostData.grains.forEach((g) => {
          if (f <= g.threshold) return;
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (theme === 'summer') {
        const baseY = boxH * (1 - st.waterLevel);
        const waveAmp = 2.0 + st.shake * 3.4;

        ctx.beginPath();
        ctx.moveTo(0, boxH);
        for (let x = 0; x <= boxW; x += 12) {
          const y =
            baseY +
            Math.sin(x * 0.025 + t * 2.8) * waveAmp +
            Math.cos(x * 0.05 - t * 2.0) * (waveAmp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(boxW, boxH);
        ctx.closePath();

        const waterGrad = ctx.createLinearGradient(0, baseY - 4, 0, boxH);
        waterGrad.addColorStop(
          0,
          isLight ? 'rgba(14, 165, 233, 0.22)' : 'rgba(56, 189, 248, 0.22)'
        );
        waterGrad.addColorStop(
          1,
          isLight ? 'rgba(6, 182, 212, 0.34)' : 'rgba(14, 165, 233, 0.34)'
        );
        ctx.fillStyle = waterGrad;
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x <= boxW; x += 12) {
          const y =
            baseY +
            Math.sin(x * 0.025 + t * 2.8) * waveAmp +
            Math.cos(x * 0.05 - t * 2.0) * (waveAmp * 0.45);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(186, 230, 253, 0.62)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (theme === 'autumn' && autumnLeaves && st.frost > 0.1) {
        autumnLeaves.forEach((leaf) => {
          if (leaf.y < 0 || st.frost <= leaf.threshold) return;
          const a = Math.min(0.75, (st.frost - leaf.threshold) * 2.2);
          drawLeafShape(ctx, leaf.x, leaf.y, leaf.size, leaf.angle, leaf.color, a);
        });
      }

      for (let i = st.ripples.length - 1; i >= 0; i--) {
        const rp = st.ripples[i];
        rp.r += rp.kind === 'water' ? 1.5 : 1.9;
        rp.alpha *= 0.91;
        if (rp.alpha < 0.03 || rp.r > rp.maxR) {
          st.ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle =
          rp.kind === 'water'
            ? isLight
              ? `rgba(14, 165, 233, ${rp.alpha.toFixed(2)})`
              : `rgba(125, 211, 252, ${rp.alpha.toFixed(2)})`
            : isLight
            ? `rgba(96, 165, 250, ${rp.alpha.toFixed(2)})`
            : `rgba(224, 242, 254, ${rp.alpha.toFixed(2)})`;
        ctx.lineWidth = rp.kind === 'water' ? 1.4 : 1.1;
        ctx.stroke();
      }
      ctx.restore();

      // ──────────────────────────────────────────────
      // 2. 상단 테두리 축적물
      // ──────────────────────────────────────────────
      if (theme === 'winter' && st.accumulation > 0.02 && snowProfile) {
        const s = st.accumulation;
        const startX = radius * 0.72;
        const endX = boxW - radius * 0.72;
        const maxH = 7.5 * s;
        const jitter = st.shake * Math.sin(t * 48) * 1.4;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(startX, 1.5);
        for (let i = 0; i < snowProfile.length; i++) {
          const u = i / (snowProfile.length - 1);
          const x = startX + u * (endX - startX);
          const y = 1.5 - snowProfile[i] * maxH + jitter * Math.sin(u * Math.PI);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(endX, 1.5);
        ctx.closePath();

        const snowGrad = ctx.createLinearGradient(0, -maxH, 0, 2);
        if (isLight) {
          snowGrad.addColorStop(0, `rgba(240, 248, 255, ${(0.95 * s).toFixed(2)})`);
          snowGrad.addColorStop(1, `rgba(191, 219, 254, ${(0.92 * s).toFixed(2)})`);
        } else {
          snowGrad.addColorStop(0, `rgba(241, 247, 255, ${(0.94 * s).toFixed(2)})`);
          snowGrad.addColorStop(1, `rgba(186, 218, 252, ${(0.85 * s).toFixed(2)})`);
        }
        ctx.fillStyle = snowGrad;
        ctx.fill();
        ctx.strokeStyle = isLight
          ? `rgba(147, 197, 253, ${(0.65 * s).toFixed(2)})`
          : `rgba(255, 255, 255, ${(0.55 * s).toFixed(2)})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();
      } else if (theme === 'autumn' && autumnLeaves && st.accumulation > 0.04) {
        autumnLeaves.forEach((leaf) => {
          if (leaf.y >= 0 || st.accumulation <= leaf.threshold) return;
          const a = Math.min(0.92, (st.accumulation - leaf.threshold) * 2.5);
          const sway = Math.sin(t * 2 + leaf.x) * 0.05;
          drawLeafShape(ctx, leaf.x, leaf.y, leaf.size, leaf.angle + sway, leaf.color, a);
        });
      } else if (theme === 'spring' && springPetals && st.accumulation > 0.04) {
        springPetals.forEach((petal) => {
          if (st.accumulation <= petal.threshold) return;
          const a = Math.min(0.9, (st.accumulation - petal.threshold) * 2.5);
          const sway = Math.sin(t * 2.2 + petal.x) * 0.06;
          drawPetalShape(ctx, petal.x, petal.y, petal.size, petal.angle + sway, petal.color, a);
        });
      } else if ((theme === 'summer' || theme === 'rain' || theme === 'thunder') && st.accumulation > 0.08) {
        const dropCount = Math.max(7, Math.floor(boxW / 68));
        for (let i = 0; i < dropCount; i++) {
          const u = (i + 0.5) / dropCount;
          const x = 34 + u * (boxW - 68);
          const pulse = 0.75 + 0.25 * Math.sin(t * 1.6 + i * 1.7);
          const r = (theme === 'summer' ? 2.2 : 2.0) * st.accumulation * pulse;
          ctx.beginPath();
          ctx.arc(x, 0.5, r, 0, Math.PI * 2);
          ctx.fillStyle = isLight ? 'rgba(14, 165, 233, 0.52)' : 'rgba(125, 211, 252, 0.65)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x - r * 0.3, 0.5 - r * 0.3, r * 0.32, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fill();
        }
      }

      // ──────────────────────────────────────────────
      // 3. 졸라맨(Stickman) 캐릭터 렌더링
      // ──────────────────────────────────────────────
      drawStickmanActor(ctx, {
        theme,
        actor,
        boxH,
        waterLevel: st.waterLevel,
        t,
        isLight,
      });

      // ──────────────────────────────────────────────
      // 4. 버스트 파티클 렌더링
      // ──────────────────────────────────────────────
      for (let i = st.bursts.length - 1; i >= 0; i--) {
        const p = st.bursts[i];
        p.x += p.vx + (p.kind === 'bubble' ? Math.sin(p.angle) * 0.35 : 0);
        p.y += p.vy;
        p.vy += p.gravity;
        p.angle += p.spin;
        p.life -= p.decay;
        if (p.life <= 0) {
          st.bursts.splice(i, 1);
          continue;
        }

        if (p.kind === 'ice') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.life * 0.9;
          ctx.fillStyle = isLight ? '#60a5fa' : '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.75, 0);
          ctx.lineTo(0, p.size * 0.8);
          ctx.lineTo(-p.size * 0.6, p.size * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'snow') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(147, 197, 253, ${(p.life * 0.85).toFixed(2)})`
            : `rgba(241, 245, 249, ${(p.life * 0.85).toFixed(2)})`;
          ctx.fill();
        } else if (p.kind === 'leaf') {
          drawLeafShape(ctx, p.x, p.y, p.size, p.angle, p.color, p.life * 0.92);
        } else if (p.kind === 'petal') {
          drawPetalShape(ctx, p.x, p.y, p.size, p.angle, p.color, p.life * 0.9);
        } else if (p.kind === 'water') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(14, 165, 233, ${(p.life * 0.82).toFixed(2)})`
            : `rgba(125, 211, 252, ${(p.life * 0.88).toFixed(2)})`;
          ctx.fill();
        } else if (p.kind === 'spark') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.life;
          ctx.strokeStyle = isLight && p.color === '#facc15' ? '#d97706' : p.color || '#facc15';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.lineTo(0, -p.size * 0.45);
          ctx.lineTo(p.size, p.size * 0.2);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === 'sun') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.life * 0.9;
          ctx.strokeStyle = isLight ? '#d97706' : '#fde047';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-p.size, 0);
          ctx.lineTo(p.size, 0);
          ctx.moveTo(0, -p.size);
          ctx.lineTo(0, p.size);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === 'code') {
          ctx.save();
          ctx.globalAlpha = p.life * 0.9;
          ctx.fillStyle = isLight ? '#15803d' : '#4ade80';
          ctx.font = `bold ${Math.round(p.size)}px monospace`;
          ctx.fillText(p.char || '1', p.x, p.y);
          ctx.restore();
        } else if (p.kind === 'wish') {
          drawFourPointStar(
            ctx,
            p.x,
            p.y,
            p.size,
            isLight ? '#d97706' : '#fde047',
            p.life * 0.95
          );
        } else if (p.kind === 'bubble') {
          ctx.save();
          ctx.globalAlpha = p.life * 0.92;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.tint}, ${isLight ? '0.18' : '0.15'})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${p.tint}, ${isLight ? '0.78' : '0.88'})`;
          ctx.lineWidth = 1.0;
          ctx.stroke();
          // 반사광
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.28, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'confetti') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.angle * 2))));
          ctx.globalAlpha = p.life * 0.95;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
          ctx.restore();
        }
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [theme]);

  if (!theme) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: '-40px',
        left: '-14px',
        width: 'calc(100% + 28px)',
        height: 'calc(100% + 50px)',
        pointerEvents: 'none',
        zIndex: 3,
      }}
    />
  );
}
