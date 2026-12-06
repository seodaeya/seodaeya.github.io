import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '@/styles/seasonalEffect.module.css';

const STORAGE_KEY = 'nard-seasonal-effect';

const SEASONS = {
  spring: { name: '봄', icon: '🌸' },
  summer: { name: '여름', icon: '✨' },
  autumn: { name: '가을', icon: '🍂' },
  winter: { name: '겨울', icon: '❄️' },
};

/** 기상학적 보편 계절 기간(봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12~2월) */
function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function createParticle(width, height, season, randomY = false) {
  const base = {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 40,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
  };

  if (season === 'winter') {
    return {
      ...base,
      r: 1.1 + Math.random() * 2.4,
      vy: 0.45 + Math.random() * 0.95,
      vx: (Math.random() - 0.5) * 0.35,
      sway: 0.25 + Math.random() * 0.45,
      alpha: 0.38 + Math.random() * 0.52,
    };
  }
  if (season === 'spring') {
    return {
      ...base,
      r: 3.2 + Math.random() * 3.0,
      vy: 0.55 + Math.random() * 0.85,
      vx: -0.25 + Math.random() * 0.7,
      sway: 0.5 + Math.random() * 0.7,
      alpha: 0.45 + Math.random() * 0.4,
    };
  }
  if (season === 'autumn') {
    const palette = ['#f97316', '#ea580c', '#dc2626', '#d97706'];
    return {
      ...base,
      r: 3.6 + Math.random() * 3.2,
      vy: 0.6 + Math.random() * 0.9,
      vx: -0.3 + Math.random() * 0.8,
      sway: 0.6 + Math.random() * 0.8,
      alpha: 0.48 + Math.random() * 0.38,
      color: palette[Math.floor(Math.random() * palette.length)],
    };
  }
  // summer: fireflies floating softly
  return {
    ...base,
    y: Math.random() * height,
    r: 1.5 + Math.random() * 2.2,
    vy: -0.25 - Math.random() * 0.35,
    vx: (Math.random() - 0.5) * 0.4,
    sway: 0.3 + Math.random() * 0.5,
    alpha: 0.25 + Math.random() * 0.55,
  };
}

/**
 * 블로그 메인 화면 전용 사계절 Canvas 효과 (현재 월 기준 자동 전환).
 * - 겨울(12~2월): 눈송이 + 화면 최하단 은은한 눈 쌓임 능선
 * - 봄(3~5월): 벚꽃잎 / 여름(6~8월): 반딧불 / 가을(9~11월): 낙엽
 * - pointer-events: none, prefers-reduced-motion 준수, 비활성 탭 자동 일시정지
 */
export default function SeasonalEffect() {
  const canvasRef = useRef(null);
  const [season, setSeason] = useState(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setSeason(getCurrentSeason());

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'off') {
        setEnabled(false);
        return;
      }
      if (saved === 'on') {
        setEnabled(true);
        return;
      }
    } catch {
      // localStorage 차단 환경 무시
    }
    setEnabled(!prefersReduced);
  }, []);

  useEffect(() => {
    if (!enabled || !season) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let tick = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = width <= 768 ? 26 : 46;
    const particles = Array.from({ length: count }, () =>
      createParticle(width, height, season, true)
    );

    const drawSnowBank = (isLight) => {
      const bankHeight = 6;
      ctx.beginPath();
      ctx.moveTo(0, height);
      const step = 28;
      for (let x = 0; x <= width + step; x += step) {
        const wave = Math.sin(x * 0.028) * 1.8 + Math.cos(x * 0.075) * 1.1;
        ctx.lineTo(x, height - bankHeight + wave);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = isLight
        ? 'rgba(148, 163, 184, 0.35)'
        : 'rgba(226, 232, 240, 0.78)';
      ctx.fill();
    };

    const render = () => {
      if (document.visibilityState === 'hidden') {
        rafId = null;
        return;
      }

      tick += 0.015;
      ctx.clearRect(0, 0, width, height);
      const isLight = document.documentElement.classList.contains('light');

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx + Math.sin(tick + p.phase) * p.sway;
        p.y += p.vy;
        p.angle += p.spin;

        if (season === 'summer') {
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
        } else if (p.y > height + 12) {
          particles[i] = createParticle(width, height, season, false);
          continue;
        }
        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;

        if (season === 'winter') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(100, 116, 139, ${(p.alpha * 0.45).toFixed(2)})`
            : `rgba(241, 245, 249, ${p.alpha.toFixed(2)})`;
          ctx.fill();
        } else if (season === 'spring' || season === 'autumn') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle =
            season === 'spring'
              ? isLight
                ? '#f472b6'
                : '#fbcfe8'
              : p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // summer firefly glow
          const glowAlpha = (0.3 + 0.5 * Math.abs(Math.sin(tick * 2 + p.phase))) * p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(234, 179, 8, ${glowAlpha.toFixed(2)})`
            : `rgba(253, 224, 71, ${glowAlpha.toFixed(2)})`;
          ctx.fill();
        }
      }

      if (season === 'winter') {
        drawSnowBank(isLight);
      }

      rafId = window.requestAnimationFrame(render);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && rafId === null) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, season]);

  if (!season || typeof document === 'undefined') return null;

  const meta = SEASONS[season];

  const handleToggle = () => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // 무시
      }
      return next;
    });
  };

  return createPortal(
    <>
      {enabled && <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />}
      <button
        type="button"
        className={`${styles.toggleBtn} ${enabled ? '' : styles.toggleBtnOff}`}
        onClick={handleToggle}
        aria-pressed={enabled}
        aria-label={`${meta.name} 배경 효과 ${enabled ? '끄기' : '켜기'}`}
      >
        <span aria-hidden="true">{meta.icon}</span>
        <span>Effect {enabled ? 'ON' : 'OFF'}</span>
        <span
          className={`${styles.toggleDot} ${enabled ? '' : styles.toggleDotOff}`}
          aria-hidden="true"
        />
      </button>
    </>,
    document.body
  );
}
