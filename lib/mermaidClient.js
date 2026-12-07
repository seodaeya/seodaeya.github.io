/**
 * Mermaid 지연 로더 및 다크/라이트 테마 설정 유틸리티 (클라이언트 전용)
 */

let mermaidPromise = null;

export function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => mod.default || mod.mermaid || mod);
  }
  return mermaidPromise;
}

export function isLightTheme() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('light');
}

export function getMermaidConfig(isLight) {
  const themeVariables = isLight
    ? {
        background: '#ffffff',
        primaryColor: '#fef3c7',
        primaryTextColor: '#1e293b',
        primaryBorderColor: '#f59e0b',
        lineColor: '#64748b',
        secondaryColor: '#fce7e7',
        secondaryTextColor: '#1e293b',
        secondaryBorderColor: '#f87171',
        tertiaryColor: '#d1fae5',
        tertiaryTextColor: '#1e293b',
        tertiaryBorderColor: '#10b981',
        edgeLabelBackground: '#ffffff',
        clusterBkg: '#f8fafc',
        clusterBorder: '#cbd5e1',
        textColor: '#0f172a',
        nodeTextColor: '#0f172a',
        fontFamily: "'Pretendard Variable', Pretendard, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: '13px',
      }
    : {
        background: '#131722',
        primaryColor: '#1e2636',
        primaryTextColor: '#f1f5f9',
        primaryBorderColor: '#d97706',
        lineColor: '#94a3b8',
        secondaryColor: '#251e3e',
        secondaryTextColor: '#f1f5f9',
        secondaryBorderColor: '#a78bfa',
        tertiaryColor: '#132a27',
        tertiaryTextColor: '#f1f5f9',
        tertiaryBorderColor: '#34d399',
        edgeLabelBackground: '#181e2c',
        clusterBkg: '#0f1420',
        clusterBorder: '#334155',
        textColor: '#e2e8f0',
        nodeTextColor: '#f1f5f9',
        fontFamily: "'Pretendard Variable', Pretendard, 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: '13px',
      };

  return {
    startOnLoad: false,
    theme: 'base',
    themeVariables,
    flowchart: {
      curve: 'linear',
      padding: 16,
      nodeSpacing: 40,
      rankSpacing: 40,
      htmlLabels: true,
    },
  };
}

const DARK_FILL_MAP = {
  '#ffffff': '#1e293b',
  '#fff': '#1e293b',
  '#f8fafc': '#182234',
  '#f1f5f9': '#1e293b',
  '#fef3c7': '#3b2d14',
  '#fee2e2': '#3b1c22',
  '#fef2f2': '#3b1c22',
  '#fce7e7': '#3b1c22',
  '#dbeafe': '#172a46',
  '#e0f2fe': '#152e45',
  '#eff6ff': '#172a46',
  '#93c5fd': '#1e3a5f',
  '#60a5fa': '#1d4ed8',
  '#dcfce7': '#132e26',
  '#ecfdf5': '#132e26',
  '#d1fae5': '#132e26',
  '#f3e8ff': '#2a1f3d',
  '#f5f3ff': '#2a1f3d',
  '#ffedd5': '#3b2616',
  '#fdba74': '#4a2810',
  '#fb923c': '#5c2d0e',
};

const DARK_TEXT_MAP = {
  '#1e293b': '#f1f5f9',
  '#0f172a': '#f1f5f9',
  '#000000': '#f1f5f9',
  '#000': '#f1f5f9',
};

/**
 * 포스트 내 하드코딩된 라이트 파스텔 `style X fill:#...` 선언을
 * 다크모드에서 눈부시지 않은 저명도 팔레트로 자동 변환한다.
 */
export function adaptMermaidSourceForTheme(rawCode, isLight) {
  let codeText = rawCode.trim();
  if (!codeText.startsWith('%%{init:')) {
    codeText = `%%{init: {'flowchart': {'curve': 'linear'}}}%%\n${codeText}`;
  }
  if (isLight) return codeText;

  return codeText
    .split('\n')
    .map((line) => {
      if (!/^\s*style\s+/i.test(line)) return line;
      let next = line.replace(/fill\s*:\s*(#[0-9a-fA-F]{3,6})/gi, (match, hex) => {
        const mapped = DARK_FILL_MAP[hex.toLowerCase()];
        return mapped ? `fill:${mapped}` : match;
      });
      next = next.replace(/(^|[,\s])color\s*:\s*(#[0-9a-fA-F]{3,6})/gi, (match, sep, hex) => {
        const mapped = DARK_TEXT_MAP[hex.toLowerCase()];
        return mapped ? `${sep}color:${mapped}` : match;
      });
      return next;
    })
    .join('\n');
}
