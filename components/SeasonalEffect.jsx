import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/router';
import { resolveEffectPreference } from '@/lib/effectPreference';
import styles from '@/styles/seasonalEffect.module.css';

const PREF_KEY = 'nard-effect-pref-v3';
const LEGACY_PREF_KEY = 'nard-effect-pref-v2';
const WEATHER_CACHE_KEY = 'nard-local-weather-v3';
const WEATHER_CACHE_TTL_MS = 20 * 60 * 1000; // 20분 캐시
const DEFAULT_COORDS = { lat: 37.5665, lon: 126.978 };

const WEATHER_EFFECTS = [
  { id: 'rain', label: '비', icon: '🌧️' },
  { id: 'thunder', label: '번개', icon: '⛈️' },
  { id: 'snow', label: '눈', icon: '❄️' },
  { id: 'sunny', label: '맑음', icon: '☀️' },
];

const SEASON_EFFECTS = [
  { id: 'spring', label: '봄 · 벚꽃', icon: '🌸' },
  { id: 'summer', label: '여름 · 반딧불', icon: '✨' },
  { id: 'autumn', label: '가을 · 낙엽', icon: '🍂' },
  { id: 'winter', label: '겨울 · 눈', icon: '❄️' },
];

const THEME_EFFECTS = [
  { id: 'matrix', label: '매트릭스', icon: '💻' },
  { id: 'starfield', label: '별똥별', icon: '🌠' },
  { id: 'bubbles', label: '비눗방울', icon: '🫧' },
  { id: 'confetti', label: '컨페티', icon: '🎉' },
];

const WEATHER_ID_SET = new Set(WEATHER_EFFECTS.map((item) => item.id));
const THEME_ID_SET = new Set(THEME_EFFECTS.map((item) => item.id));
const EFFECT_MAP = Object.fromEntries(
  [...WEATHER_EFFECTS, ...SEASON_EFFECTS, ...THEME_EFFECTS].map((item) => [item.id, item])
);

const MATRIX_CHARS = '01ABCDEF<>/+*=#$';

function getCurrentSeason() {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

// 눈에 띄는 기상 현상(번개·눈·비)만 날씨 효과로 채택, 그 외에는 null 반환 → 계절 효과 기본 적용
function mapOpenMeteoToProminentWeather(current) {
  const code = Number(current?.weather_code);
  const rainMm = Number(current?.rain || 0) + Number(current?.showers || 0);
  const snowCm = Number(current?.snowfall || 0);

  if (!Number.isFinite(code)) return null;
  if (code >= 95 && code <= 99) return 'thunder';
  if (snowCm > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (rainMm > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return null;
}

function readSavedPref() {
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const enabled = parsed?.enabled !== false;
      const mode = parsed?.mode === 'auto' || EFFECT_MAP[parsed?.mode] ? parsed.mode : 'auto';
      // 효과를 직접 고른 기존 저장값은 명시적 동의로 간주 (explicit 필드 도입 이전 데이터)
      const explicit = parsed?.explicit === true || (enabled && mode !== 'auto');
      return { enabled, mode, explicit };
    }
    const legacy = window.localStorage.getItem(LEGACY_PREF_KEY);
    if (legacy === 'off') return { enabled: false, mode: 'auto', explicit: false };
    if (legacy === 'auto') return { enabled: true, mode: 'auto', explicit: false };
    if (EFFECT_MAP[legacy]) return { enabled: true, mode: legacy, explicit: true };
  } catch {
    // 무시
  }
  return null;
}

function writeSavedPref(next) {
  try {
    window.localStorage.setItem(PREF_KEY, JSON.stringify(next));
  } catch {
    // 무시
  }
}

function readCachedWeather() {
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      EFFECT_MAP[parsed.effect] &&
      Date.now() - Number(parsed.ts || 0) < WEATHER_CACHE_TTL_MS
    ) {
      return parsed.effect;
    }
  } catch {
    // 무시
  }
  return null;
}

function writeCachedWeather(effect) {
  try {
    window.localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({ effect, ts: Date.now() })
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

async function fetchLiveLocalEffect(fallbackSeason) {
  const { lat, lon } = await resolveClientCoords();
  const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=weather_code,rain,showers,snowfall&timezone=auto`;
  const omData = await fetchJsonWithTimeout(omUrl);
  const prominentWeather = mapOpenMeteoToProminentWeather(omData?.current);

  return prominentWeather || fallbackSeason;
}

function createParticle(width, height, effect, randomY = false) {
  const base = {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -16 - Math.random() * 48,
    phase: Math.random() * Math.PI * 2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
  };

  if (effect === 'rain' || effect === 'thunder') {
    const heavy = effect === 'thunder';
    return {
      ...base,
      len: (heavy ? 15 : 11) + Math.random() * 12,
      vy: (heavy ? 9 : 6.5) + Math.random() * 4.5,
      vx: (heavy ? -1.8 : -1.1) - Math.random() * 0.7,
      alpha: (heavy ? 0.28 : 0.22) + Math.random() * 0.28,
      width: (heavy ? 1.1 : 0.9) + Math.random() * 0.7,
    };
  }
  if (effect === 'snow' || effect === 'winter') {
    return {
      ...base,
      r: 1.1 + Math.random() * 2.4,
      vy: 0.45 + Math.random() * 0.95,
      vx: (Math.random() - 0.5) * 0.35,
      sway: 0.25 + Math.random() * 0.45,
      alpha: 0.38 + Math.random() * 0.52,
    };
  }
  if (effect === 'spring') {
    return {
      ...base,
      r: 3.2 + Math.random() * 3.0,
      vy: 0.55 + Math.random() * 0.85,
      vx: -0.25 + Math.random() * 0.7,
      sway: 0.5 + Math.random() * 0.7,
      alpha: 0.45 + Math.random() * 0.4,
    };
  }
  if (effect === 'autumn') {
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
  if (effect === 'cloudy' || effect === 'fog') {
    return {
      ...base,
      x: Math.random() * width,
      y:
        effect === 'cloudy'
          ? 20 + Math.random() * Math.min(height * 0.36, 260)
          : height * (0.52 + Math.random() * 0.48),
      rx: (effect === 'fog' ? 140 : 95) + Math.random() * 140,
      ry: (effect === 'fog' ? 42 : 34) + Math.random() * 38,
      vx: (effect === 'fog' ? 0.14 : 0.22) + Math.random() * 0.22,
      alpha: (effect === 'fog' ? 0.08 : 0.065) + Math.random() * 0.06,
    };
  }
  if (effect === 'starfield') {
    return {
      ...base,
      x: Math.random() * width,
      y: Math.random() * (height * 0.78),
      r: 0.9 + Math.random() * 1.7,
      alpha: 0.3 + Math.random() * 0.65,
      twinkle: 1.0 + Math.random() * 2.4,
    };
  }
  if (effect === 'matrix') {
    const len = 5 + Math.floor(Math.random() * 6);
    const chars = Array.from({ length: len }, () => MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)]);
    return {
      ...base,
      x: Math.floor(Math.random() * Math.max(1, Math.floor(width / 18))) * 18 + 9,
      y: randomY ? Math.random() * height : -len * 16 - Math.random() * 120,
      vy: 1.8 + Math.random() * 2.2,
      size: 12 + Math.floor(Math.random() * 3),
      chars,
      alpha: 0.32 + Math.random() * 0.35,
    };
  }
  if (effect === 'bubbles') {
    const tints = ['139, 92, 246', '56, 189, 248', '236, 72, 153', '52, 211, 153'];
    return {
      ...base,
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 20 + Math.random() * 60,
      r: 6 + Math.random() * 14,
      vy: -(0.45 + Math.random() * 0.75),
      vx: (Math.random() - 0.5) * 0.3,
      sway: 0.4 + Math.random() * 0.6,
      alpha: 0.22 + Math.random() * 0.28,
      tint: tints[Math.floor(Math.random() * tints.length)],
    };
  }
  if (effect === 'confetti') {
    const colors = ['#8b5cf6', '#06b6d4', '#f59e0b', '#ec4899', '#10b981'];
    return {
      ...base,
      w: 5 + Math.random() * 4,
      h: 3 + Math.random() * 3,
      vy: 0.9 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.8,
      sway: 0.5 + Math.random() * 0.8,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 0.04 + Math.random() * 0.06,
      alpha: 0.55 + Math.random() * 0.35,
      color: colors[Math.floor(Math.random() * colors.length)],
    };
  }
  if (effect === 'sunny') {
    return {
      ...base,
      x: width * (0.45 + Math.random() * 0.55),
      y: Math.random() * (height * 0.55),
      r: 14 + Math.random() * 32,
      vx: -0.08 - Math.random() * 0.12,
      vy: 0.05 + Math.random() * 0.1,
      alpha: 0.04 + Math.random() * 0.06,
    };
  }
  // summer: fireflies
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
 * 블로그 전역(메인·글·영상) 현지 날씨 & 계절 효과 컨트롤러.
 * - 기본값 'auto': 접속자 현지 날씨(Open-Meteo + wttr.in 교차 확인, 20분 캐시)를 자동 표현.
 * - 사용자는 우측 상단 패널에서 '날씨 효과 7종' 또는 '계절 효과 4종'을 직접 선택하거나 OFF 가능.
 * - prefers-reduced-motion 이 켜져 있으면 사용자가 직접 켜기 전까지 효과를 재생하지 않는다.
 */
export default function SeasonalEffect() {
  const router = useRouter();
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [mode, setMode] = useState('auto'); // 'auto' | effectId
  const [activeTab, setActiveTab] = useState('season'); // 'season' | 'weather' | 'theme'
  const [reducedMotionBlocked, setReducedMotionBlocked] = useState(false);
  const [autoEffect, setAutoEffect] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const isReadingPage =
    router.pathname.startsWith('/posts/') || router.pathname.startsWith('/videos/');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    setMounted(true);

    const fallbackSeason = getCurrentSeason();
    const cached = readCachedWeather();
    setAutoEffect(cached || fallbackSeason);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const saved = readSavedPref();
    const resolved = resolveEffectPreference(saved, prefersReduced);

    setEnabled(resolved.enabled);
    setMode(resolved.mode);
    setReducedMotionBlocked(resolved.blockedByReducedMotion);
    if (WEATHER_ID_SET.has(resolved.mode)) setActiveTab('weather');
    else if (THEME_ID_SET.has(resolved.mode)) setActiveTab('theme');

    if (cached) return undefined;

    let cancelled = false;
    fetchLiveLocalEffect(fallbackSeason).then((resolved) => {
      if (cancelled) return;
      writeCachedWeather(resolved);
      setAutoEffect(resolved);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // 패널 바깥 클릭 및 Esc 닫기
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const activeEffect = !enabled ? null : mode === 'auto' ? autoEffect : mode;

  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;
    document.documentElement.dataset.activeEffect = activeEffect || '';
    window.dispatchEvent(
      new CustomEvent('nard-effect-change', { detail: { effect: activeEffect || null } })
    );
  }, [mounted, activeEffect]);

  useEffect(() => {
    if (!activeEffect) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let tick = 0;
    let flashAlpha = 0;
    let shootingStar = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width <= 768;
    const countMap = {
      rain: isMobile ? 38 : 66,
      thunder: isMobile ? 48 : 82,
      sunny: isMobile ? 8 : 12,
      matrix: isMobile ? 22 : 42,
      starfield: isMobile ? 34 : 62,
      bubbles: isMobile ? 16 : 28,
      confetti: isMobile ? 24 : 44,
    };
    const baseCount = countMap[activeEffect] || (isMobile ? 26 : 44);

    const particles = Array.from({ length: baseCount }, () =>
      createParticle(width, height, activeEffect, true)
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

    let lastFrameAt = 0;
    const render = (now = 0) => {
      if (document.visibilityState === 'hidden') {
        rafId = null;
        return;
      }

      // 모바일(<768px)에서는 ~30fps로 스로틀링해 메인 스레드·배터리 부하 절감
      if (width < 768 && now - lastFrameAt < 33) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastFrameAt = now;

      tick += 0.015;
      ctx.clearRect(0, 0, width, height);
      const isLight = document.documentElement.classList.contains('light');

      // 햇살 배경 글로우 (sunny)
      if (activeEffect === 'sunny') {
        const grad = ctx.createRadialGradient(width * 0.88, 60, 10, width * 0.88, 60, Math.max(width, height) * 0.42);
        grad.addColorStop(0, isLight ? 'rgba(251, 191, 36, 0.22)' : 'rgba(253, 224, 71, 0.14)');
        grad.addColorStop(0.5, isLight ? 'rgba(251, 191, 36, 0.06)' : 'rgba(253, 224, 71, 0.04)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (activeEffect === 'rain' || activeEffect === 'thunder') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > height + 8) {
            if (ripples.length < 18 && Math.random() < 0.35) {
              ripples.push({ x: p.x, r: 2, maxR: 12 + Math.random() * 8, alpha: 0.32 });
            }
            particles[i] = createParticle(width, height, activeEffect, false);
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

        if (activeEffect === 'cloudy' || activeEffect === 'fog') {
          p.x += p.vx;
          if (p.x - p.rx > width) p.x = -p.rx;
          const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
          const rgb = isLight ? '100, 116, 139' : '203, 213, 225';
          grad.addColorStop(0, `rgba(${rgb}, ${p.alpha.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb}, 0)`);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(1, p.ry / p.rx);
          ctx.beginPath();
          ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
          continue;
        }

        if (activeEffect === 'starfield') {
          const a = p.alpha * (0.42 + 0.58 * Math.abs(Math.sin(tick * p.twinkle + p.phase)));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(79, 70, 229, ${(a * 0.55).toFixed(2)})`
            : `rgba(226, 232, 240, ${a.toFixed(2)})`;
          ctx.fill();
          continue;
        }

        if (activeEffect === 'matrix') {
          p.y += p.vy;
          if (p.y - p.chars.length * (p.size + 2) > height) {
            particles[i] = createParticle(width, height, activeEffect, false);
            continue;
          }
          if (Math.random() < 0.08) {
            const idx = Math.floor(Math.random() * p.chars.length);
            p.chars[idx] = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
          }
          ctx.font = `600 ${p.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          for (let c = 0; c < p.chars.length; c += 1) {
            const cy = p.y - c * (p.size + 2);
            if (cy < -16 || cy > height + 16) continue;
            const fade = (1 - c / p.chars.length) * p.alpha;
            if (c === 0) {
              ctx.fillStyle = isLight
                ? `rgba(13, 148, 136, ${(fade * 1.25).toFixed(2)})`
                : `rgba(167, 243, 208, ${(fade * 1.35).toFixed(2)})`;
            } else {
              ctx.fillStyle = isLight
                ? `rgba(15, 118, 110, ${(fade * 0.72).toFixed(2)})`
                : `rgba(52, 211, 153, ${fade.toFixed(2)})`;
            }
            ctx.fillText(p.chars[c], p.x, cy);
          }
          continue;
        }

        if (activeEffect === 'bubbles') {
          p.y += p.vy;
          p.x += p.vx + Math.sin(tick * 1.4 + p.phase) * p.sway * 0.45;
          if (p.y < -p.r * 2) {
            particles[i] = createParticle(width, height, activeEffect, false);
            continue;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${p.tint}, ${(p.alpha * (isLight ? 0.35 : 0.25)).toFixed(3)})`;
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle = `rgba(${p.tint}, ${(p.alpha * (isLight ? 1.15 : 0.95)).toFixed(2)})`;
          ctx.stroke();
          // 반사광 하이라이트
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.26, Math.PI * 1.1, Math.PI * 1.65);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(p.alpha * 1.25).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          continue;
        }

        if (activeEffect === 'confetti') {
          p.y += p.vy;
          p.x += p.vx + Math.sin(tick * 2 + p.phase) * p.sway * 0.55;
          p.angle += p.spin;
          p.flip += p.flipSpeed;
          if (p.y > height + 16) {
            particles[i] = createParticle(width, height, activeEffect, false);
            continue;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.scale(1, Math.max(0.2, Math.abs(Math.cos(p.flip))));
          ctx.globalAlpha = p.alpha * (isLight ? 0.85 : 0.95);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
          continue;
        }

        if (activeEffect === 'sunny') {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -p.r || p.y > height + p.r) {
            particles[i] = createParticle(width, height, 'sunny', false);
            particles[i].y = Math.random() * height * 0.35;
          }
          const a = p.alpha * (0.65 + 0.35 * Math.sin(tick + p.phase));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(251, 191, 36, ${(a * 1.4).toFixed(3)})`
            : `rgba(254, 240, 138, ${a.toFixed(3)})`;
          ctx.fill();
          continue;
        }

        // snow / winter / spring / autumn / summer
        p.x += p.vx + Math.sin(tick + p.phase) * p.sway;
        p.y += p.vy;
        p.angle += p.spin;

        if (activeEffect === 'summer') {
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
        } else if (p.y > height + 12) {
          particles[i] = createParticle(width, height, activeEffect, false);
          continue;
        }
        if (p.x < -16) p.x = width + 16;
        if (p.x > width + 16) p.x = -16;

        if (activeEffect === 'snow' || activeEffect === 'winter') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(100, 116, 139, ${(p.alpha * 0.45).toFixed(2)})`
            : `rgba(241, 245, 249, ${p.alpha.toFixed(2)})`;
          ctx.fill();
        } else if (activeEffect === 'spring' || activeEffect === 'autumn') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle =
            activeEffect === 'spring'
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

      // 별똥별 (starfield)
      if (activeEffect === 'starfield') {
        if (!shootingStar && Math.random() < 0.015) {
          shootingStar = {
            x: width * (0.3 + Math.random() * 0.65),
            y: height * (0.04 + Math.random() * 0.28),
            vx: -7.5 - Math.random() * 4.5,
            vy: 3.5 + Math.random() * 2.2,
            life: 1,
          };
        }
        if (shootingStar) {
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(shootingStar.x - shootingStar.vx * 5.5, shootingStar.y - shootingStar.vy * 5.5);
          ctx.strokeStyle = isLight
            ? `rgba(79, 70, 229, ${(shootingStar.life * 0.72).toFixed(2)})`
            : `rgba(248, 250, 252, ${(shootingStar.life * 0.8).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life -= 0.028;
          if (shootingStar.life <= 0) shootingStar = null;
        }
      }

      // 빗방울 하단 물결 & 은은한 번개 섬광
      if (activeEffect === 'rain' || activeEffect === 'thunder') {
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
        if (activeEffect === 'thunder') {
          if (flashAlpha <= 0.01 && Math.random() < 0.004) {
            flashAlpha = 0.22;
          }
          if (flashAlpha > 0.01) {
            ctx.fillStyle = `rgba(226, 232, 240, ${flashAlpha.toFixed(3)})`;
            ctx.fillRect(0, 0, width, height);
            flashAlpha *= 0.86;
          }
        }
      } else if (activeEffect === 'snow' || activeEffect === 'winter') {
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
  }, [activeEffect]);

  if (!mounted || typeof document === 'undefined') return null;

  const currentMeta = activeEffect ? EFFECT_MAP[activeEffect] : null;
  const isOn = Boolean(activeEffect);

  const isAuto = mode === 'auto';

  const toggleEnabled = () => {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    setReducedMotionBlocked(false);
    // 켜는 행동만 '애니메이션을 원한다'는 명시적 동의로 저장한다.
    writeSavedPref({ enabled: nextEnabled, mode, explicit: nextEnabled });
  };

  const toggleAutoMode = () => {
    setReducedMotionBlocked(false);
    if (isAuto) {
      const manualId = activeEffect || getCurrentSeason();
      setEnabled(true);
      setMode(manualId);
      if (WEATHER_ID_SET.has(manualId)) setActiveTab('weather');
      else if (THEME_ID_SET.has(manualId)) setActiveTab('theme');
      else setActiveTab('season');
      writeSavedPref({ enabled: true, mode: manualId, explicit: true });
    } else {
      setEnabled(true);
      setMode('auto');
      writeSavedPref({ enabled: true, mode: 'auto', explicit: true });
    }
  };

  const selectMode = (nextMode) => {
    setEnabled(true);
    setMode(nextMode);
    setReducedMotionBlocked(false);
    if (WEATHER_ID_SET.has(nextMode)) setActiveTab('weather');
    else if (THEME_ID_SET.has(nextMode)) setActiveTab('theme');
    else if (nextMode !== 'auto') setActiveTab('season');
    writeSavedPref({ enabled: true, mode: nextMode, explicit: true });
    setMenuOpen(false);
  };

  const visibleEffects =
    activeTab === 'weather'
      ? WEATHER_EFFECTS
      : activeTab === 'theme'
      ? THEME_EFFECTS
      : SEASON_EFFECTS;

  return createPortal(
    <>
      {isOn && (
        <canvas
          ref={canvasRef}
          className={`${styles.canvas} ${isReadingPage ? styles.canvasSubtle : ''}`}
          aria-hidden="true"
        />
      )}

      <div ref={wrapRef} className={styles.controlWrap}>
        <button
          type="button"
          className={`${styles.toggleBtn} ${isOn ? '' : styles.toggleBtnOff}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="true"
          aria-label="날씨·계절 배경 효과 설정 열기"
        >
          <span aria-hidden="true">{currentMeta ? currentMeta.icon : '✨'}</span>
          <span>
            {isOn
              ? `${currentMeta.label} · ${isAuto ? '자동' : '수동'}`
              : 'Effect OFF'}
          </span>
          <span
            className={`${styles.toggleDot} ${isOn ? '' : styles.toggleDotOff}`}
            aria-hidden="true"
          />
        </button>

        {menuOpen && (
          <div className={styles.panel} role="dialog" aria-label="날씨 및 계절 효과 설정">
            {/* 한 줄 통합 토글 바: 효과 ON/OFF + 자동(수동) ON/OFF */}
            <div className={styles.switchBar}>
              <div className={styles.switchItem}>
                <span className={styles.switchLabel}>효과</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label="배경 효과 켜기 또는 끄기"
                  className={`${styles.switchTrack} ${enabled ? styles.switchTrackOn : ''}`}
                  onClick={toggleEnabled}
                >
                  <span className={styles.switchThumb} />
                </button>
              </div>
              <div className={styles.switchDivider} aria-hidden="true" />
              <div className={styles.switchItem}>
                <span className={styles.switchLabel}>{isAuto ? '자동' : '수동'}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled && isAuto}
                  aria-label="자동 모드 켜기 또는 수동 전환"
                  className={`${styles.switchTrack} ${enabled && isAuto ? styles.switchTrackOn : ''}`}
                  onClick={toggleAutoMode}
                >
                  <span className={styles.switchThumb} />
                </button>
              </div>
            </div>

            {reducedMotionBlocked && (
              <p className={styles.reducedHint} role="note">
                동작 줄이기 설정이 켜져 있어 효과를 껐습니다. 직접 켜면 이 선택이 유지됩니다.
              </p>
            )}

            {/* 계절 / 날씨 / 테마 세그먼트 토글 */}
            <div className={styles.segmentToggle} role="tablist" aria-label="효과 분류 전환">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'season'}
                className={`${styles.segmentBtn} ${activeTab === 'season' ? styles.segmentBtnActive : ''}`}
                onClick={() => setActiveTab('season')}
              >
                🗓️ 계절
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'weather'}
                className={`${styles.segmentBtn} ${activeTab === 'weather' ? styles.segmentBtnActive : ''}`}
                onClick={() => setActiveTab('weather')}
              >
                ⛈️ 날씨
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'theme'}
                className={`${styles.segmentBtn} ${activeTab === 'theme' ? styles.segmentBtnActive : ''}`}
                onClick={() => setActiveTab('theme')}
              >
                ✨ 테마
              </button>
            </div>

            <div className={styles.chipGrid}>
              {visibleEffects.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.chip} ${enabled && !isAuto && mode === item.id ? styles.chipActive : ''}`}
                  onClick={() => selectMode(item.id)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>,
    document.body
  );
}
