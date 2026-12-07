import React, { useEffect, useRef, useState, useId } from 'react';
import { loadMermaid, isLightTheme, getMermaidConfig, adaptMermaidSourceForTheme } from '@/lib/mermaidClient';

export default function MermaidRenderer({ chart, className = '' }) {
  const containerRef = useRef(null);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lightMode, setLightMode] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    setLightMode(isLightTheme());

    const observer = new MutationObserver(() => {
      setLightMode(isLightTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      if (typeof window === 'undefined' || !chart) return;
      setIsLoading(true);

      try {
        const mermaid = await loadMermaid();
        mermaid.initialize({
          ...getMermaidConfig(lightMode),
          securityLevel: 'loose',
        });

        const formattedChart = adaptMermaidSourceForTheme(chart, lightMode);
        const containerId = `mermaid-container-${uid}-${lightMode ? 'l' : 'd'}`;
        const { svg } = await mermaid.render(containerId, formattedChart);

        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          setError(null);
          setIsLoading(false);

          const svgEl = containerRef.current.querySelector('svg');
          if (svgEl) {
            svgEl.style.maxWidth = '100%';
            svgEl.style.height = 'auto';
            svgEl.style.display = 'block';
            svgEl.style.margin = '0 auto';
          }
        }
      } catch (err) {
        console.error('Mermaid render failed:', err);
        if (!cancelled) {
          setError('그래프를 렌더링하지 못했습니다.');
          setIsLoading(false);
        }
      }
    }

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [chart, uid, lightMode]);

  if (error) {
    return <div style={{ color: '#ef4444', fontSize: '0.875rem', padding: '12px' }}>{error}</div>;
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        minHeight: isLoading ? '180px' : 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'opacity 0.2s, background-color 0.25s ease, border-color 0.25s ease',
        opacity: isLoading ? 0.6 : 1,
        background: lightMode ? '#ffffff' : 'var(--bg-secondary, #131722)',
        borderRadius: '16px',
        padding: '24px 16px',
        boxShadow: lightMode
          ? '0 4px 20px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.08)'
          : '0 8px 28px rgba(0, 0, 0, 0.35)',
        border: lightMode ? '1px solid #e2e8f0' : '1px solid var(--border-glass-active)',
      }}
    />
  );
}
