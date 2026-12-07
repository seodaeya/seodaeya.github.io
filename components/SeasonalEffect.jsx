import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '@/styles/seasonalEffect.module.css';

const STORAGE_KEY = 'nard-seasonal-effect';
const WEATHER_CACHE_KEY = 'nard-local-weather-v1';
const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000; // 30분 캐시
const DEFAULT_COORDS = { lat: 37.5665, lon: 126.978 }; // 서울 기본 폴백

const EFFECT_META = {
  rain: { name: '비', icon: '🌧️' },
  winter: { name: '겨울', icon: '❄️' },
  spring: { name: '봄', icon: '🌸' },
  summer: { name: '여름', icon: '✨' },
  autumn: { name: '가을', icon: '🍂' },
};

/** 기상학적 보편 계절 기간(봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12~2월) */
function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/** WMO 기상 코드를 효과 모드로 매핑 (비/눈 우선, 그 외 계절 기본값) */
function mapWeatherCodeToMode(code, fallbackSeason) {
  const c = Number(code);
  if (!Number.isFinite(c)) return fallbackSeason;
  // 눈 · 진눈깨비 · 눈보라
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'winter';
  // 이슬비 · 비 · 소나기 · 뇌우
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || (c >= 95 && c <= 99)) return 'rain';
  return fallbackSeason;
}

function readCachedWeatherMode() {
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.mode === 'string' &&
      EFFECT_META[parsed.mode] &&
      Date.now() - Number(parsed.ts || 0) < WEATHER_CACHE_TTL_MS
    ) {
      return parsed.mode;
    }
  } catch {
    // 무시
  }
  return null;
}

function writeCachedWeatherMode(mode) {
  try {
    window.localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({ mode, ts: Date.now() })
    );
  } catch {
    // 무시
  }
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** 위치 권한 팝업 없이 IP 기반으로 접속자 현지 좌표를 조회한다. */
async function resolveClientCoords() {
  const geo = await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json');
  if (geo?.latitude && geo?.longitude) {
    const lat = Number(geo.latitude);
    const lon = Number(geo.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  const fallback = await fetchJsonWithTimeout('https://ipwho.is/');
  if (fallback?.success && fallback?.latitude && fallback?.longitude) {
    const lat = Number(fallback.latitude);
    const lon = Number(fallback.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
  }

  return DEFAULT_COORDS;
}

async function fetchLocalWeatherMode(fallbackSeason) {
  const { lat, lon } = await resolveClientCoords();
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=weather_code&timezone=auto`;
  const data = await fetchJsonWithTimeout(weatherUrl);
  const code = data?.current?.weather_code;
  if (typeof code !== 'number') return fallbackSeason;
  return mapWeatherCodeToMode(code, fallbackSeason);
}

function createParticle(width, height, mode, randomY = false) {
  const base = {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -16 - Math.random() * 48,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
  };

  if (mode === 'rain') {
    return {
      ...base,
      len: 11 + Math.random() * 12,
      vy: 6.5 + Math.random() * 4.5,
      vx: -1.1 - Math.random() * 0.7,
      alpha: 0.22 + Math.random() * 0.28,
      width: 0.9 + Math.random() * 0.7,
    };
  }
  if (mode === 'winter') {
    return {
      ...base,
      r: 1.1 + Math.random() * 2.4,
      vy: 0.45 + Math.random() * 0.95,
      vx: (Math.random() - 0.5) * 0.35,
      sway: 0.25 + Math.random() * 0.45,
      alpha: 0.38 + Math.random() * 0.52,
    };
  }
  if (mode === 'spring') {
    return {
      ...base,
      r: 3.2 + Math.random() * 3.0,
      vy: 0.55 + Math.random() * 0.85,
      vx: -0.25 + Math.random() * 0.7,
      sway: 0.5 + Math.random() * 0.7,
      alpha: 0.45 + Math.random() * 0.4,
    };
  }
  if (mode === 'autumn') {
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
 * 블로그 메인 화면 전용 현지 날씨·계절 자동 전환 Canvas 효과.
 * - 접속자 현지 날씨(IP 기반 좌표 → Open-Meteo, 30분 캐시)가 비/눈이면 해당 날씨 효과를 우선 노출.
 * - 맑음·흐림 또는 API 미응답 시 현재 월 기준 보편 계절 효과(봄·여름·가을·겨울)로 자동 폴백.
 */
export default function SeasonalEffect() {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const fallbackSeason = getCurrentSeason();
    const cached = readCachedWeatherMode();
    setMode(cached || fallbackSeason);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'off') {
        setEnabled(false);
      } else if (saved === 'on') {
        setEnabled(true);
      } else {
        setEnabled(!prefersReduced);
      }
    } catch {
      setEnabled(!prefersReduced);
    }

    if (cached) return undefined;

    let cancelled = false;
    fetchLocalWeatherMode(fallbackSeason).then((resolvedMode) => {
      if (cancelled) return;
      writeCachedWeatherMode(resolvedMode);
      setMode(resolvedMode);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !mode) return undefined;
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

    const baseCount = mode === 'rain' ? (width <= 768 ? 38 : 68) : width <= 768 ? 26 : 46;
    const particles = Array.from({ length: baseCount }, () =>
      createParticle(width, height, mode, true)
    );
    const ripples = [];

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

        if (mode === 'rain') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > height + 8) {
            if (ripples.length < 18 && Math.random() < 0.35) {
              ripples.push({ x: p.x, r: 2, maxR: 12 + Math.random() * 8, alpha: 0.32 });
            }
            particles[i] = createParticle(width, height, 'rain', false);
            continue;
          }
          if (p.x < -20) p.x = width + 20;

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.8, p.y + p.len);
          ctx.lineWidth = p.width;
          ctx.strokeStyle = isLight
            ? `rgba(71, 85, 105, ${(p.alpha * 0.85).toFixed(2)})`
            : `rgba(148, 197, 255, ${p.alpha.toFixed(2)})`;
          ctx.stroke();
          continue;
        }

        p.x += p.vx + Math.sin(tick + p.phase) * p.sway;
        p.y += p.vy;
        p.angle += p.spin;

        if (mode === 'summer') {
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
        } else if (p.y > height + 12) {
          particles[i] = createParticle(width, height, mode, false);
          continue;
        }
        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;

        if (mode === 'winter') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(100, 116, 139, ${(p.alpha * 0.45).toFixed(2)})`
            : `rgba(241, 245, 249, ${p.alpha.toFixed(2)})`;
          ctx.fill();
        } else if (mode === 'spring' || mode === 'autumn') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle =
            mode === 'spring'
              ? isLight
                ? '#f472b6'
                : '#fbcfe8'
              : p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const glowAlpha = (0.3 + 0.5 * Math.abs(Math.sin(tick * 2 + p.phase))) * p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(234, 179, 8, ${glowAlpha.toFixed(2)})`
            : `rgba(253, 224, 71, ${glowAlpha.toFixed(2)})`;
          ctx.fill();
        }
      }

      if (mode === 'rain') {
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const rp = ripples[i];
          rp.r += 0.45;
          rp.alpha *= 0.94;
          if (rp.r >= rp.maxR || rp.alpha <= 0.02) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.ellipse(rp.x, height - 3, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
          ctx.strokeStyle = isLight
            ? `rgba(71, 85, 105, ${rp.alpha.toFixed(2)})`
            : `rgba(148, 197, 255, ${rp.alpha.toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (mode === 'winter') {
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
  }, [enabled, mode]);

  if (!mode || typeof document === 'undefined') return null;

  const meta = EFFECT_META[mode] || EFFECT_META.winter;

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
