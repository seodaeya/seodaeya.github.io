import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/router';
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
  { id: 'clear-night', label: '밤하늘', icon: '🌙' },
];

const SEASON_EFFECTS = [
  { id: 'spring', label: '봄 · 벚꽃', icon: '🌸' },
  { id: 'summer', label: '여름 · 반딧불', icon: '✨' },
  { id: 'autumn', label: '가을 · 낙엽', icon: '🍂' },
  { id: 'winter', label: '겨울 · 눈', icon: '❄️' },
];

const WEATHER_ID_SET = new Set(WEATHER_EFFECTS.map((item) => item.id));
const EFFECT_MAP = Object.fromEntries(
  [...WEATHER_EFFECTS, ...SEASON_EFFECTS].map((item) => [item.id, item])
);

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
      return { enabled, mode };
    }
    const legacy = window.localStorage.getItem(LEGACY_PREF_KEY);
    if (legacy === 'off') return { enabled: false, mode: 'auto' };
    if (legacy === 'auto' || EFFECT_MAP[legacy]) return { enabled: true, mode: legacy };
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
  if (effect === 'clear-night') {
    return {
      ...base,
      x: Math.random() * width,
      y: Math.random() * (height * 0.7),
      r: 0.8 + Math.random() * 1.6,
      alpha: 0.25 + Math.random() * 0.65,
      twinkle: 0.8 + Math.random() * 2.2,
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
 */
export default function SeasonalEffect() {
  const router = useRouter();
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [mode, setMode] = useState('auto'); // 'auto' | effectId
  const [activeTab, setActiveTab] = useState('season'); // 'season' | 'weather'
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
    if (saved) {
      setEnabled(saved.enabled);
      setMode(saved.mode);
      if (WEATHER_ID_SET.has(saved.mode)) setActiveTab('weather');
    } else if (prefersReduced) {
      setEnabled(false);
    }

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
      cloudy: isMobile ? 6 : 10,
      fog: isMobile ? 7 : 11,
      sunny: isMobile ? 8 : 12,
      'clear-night': isMobile ? 32 : 58,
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

        if (activeEffect === 'clear-night') {
          const a = p.alpha * (0.45 + 0.55 * Math.abs(Math.sin(tick * p.twinkle + p.phase)));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight
            ? `rgba(71, 85, 105, ${(a * 0.45).toFixed(2)})`
            : `rgba(226, 232, 240, ${a.toFixed(2)})`;
          ctx.fill();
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

      // 별똥별 (clear-night)
      if (activeEffect === 'clear-night') {
        if (!shootingStar && Math.random() < 0.004) {
          shootingStar = {
            x: width * (0.3 + Math.random() * 0.6),
            y: height * (0.05 + Math.random() * 0.25),
            vx: -7 - Math.random() * 4,
            vy: 3.5 + Math.random() * 2,
            life: 1,
          };
        }
        if (shootingStar) {
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(shootingStar.x - shootingStar.vx * 5, shootingStar.y - shootingStar.vy * 5);
          ctx.strokeStyle = `rgba(248, 250, 252, ${(shootingStar.life * 0.65).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life -= 0.03;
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
    writeSavedPref({ enabled: nextEnabled, mode });
  };

  const toggleAutoMode = () => {
    if (isAuto) {
      const manualId = activeEffect || getCurrentSeason();
      setEnabled(true);
      setMode(manualId);
      if (WEATHER_ID_SET.has(manualId)) setActiveTab('weather');
      else setActiveTab('season');
      writeSavedPref({ enabled: true, mode: manualId });
    } else {
      setEnabled(true);
      setMode('auto');
      writeSavedPref({ enabled: true, mode: 'auto' });
    }
  };

  const selectMode = (nextMode) => {
    setEnabled(true);
    setMode(nextMode);
    if (WEATHER_ID_SET.has(nextMode)) setActiveTab('weather');
    else if (nextMode !== 'auto') setActiveTab('season');
    writeSavedPref({ enabled: true, mode: nextMode });
    setMenuOpen(false);
  };

  const visibleEffects = activeTab === 'weather' ? WEATHER_EFFECTS : SEASON_EFFECTS;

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
            {/* 상단 효과 ON/OFF 토글 스위치 */}
            <div className={styles.switchRow}>
              <span className={styles.switchLabel}>배경 효과</span>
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

            {/* 자동 / 수동 모드 토글 스위치 (특정 효과 선택 시 자동 수동 전환) */}
            <div className={styles.switchRow}>
              <div className={styles.switchLabelGroup}>
                <span className={styles.switchLabel}>
                  {isAuto ? '자동 모드' : '수동 모드'}
                </span>
                <span className={styles.autoHint}>
                  {isAuto ? '비·번개·눈 우선 · 기본 계절' : '직접 선택한 효과 고정'}
                </span>
              </div>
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

            {/* 계절 / 날씨 세그먼트 토글 */}
            <div className={styles.segmentToggle} role="tablist" aria-label="효과 분류 전환">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'season'}
                className={`${styles.segmentBtn} ${activeTab === 'season' ? styles.segmentBtnActive : ''}`}
                onClick={() => setActiveTab('season')}
              >
                🗓️ 계절 효과
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'weather'}
                className={`${styles.segmentBtn} ${activeTab === 'weather' ? styles.segmentBtnActive : ''}`}
                onClick={() => setActiveTab('weather')}
              >
                ⛈️ 날씨 효과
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
