/**
 * 배경 효과(계절·날씨·테마) 설정 해석.
 *
 * 접근성 원칙: 운영체제의 `prefers-reduced-motion`은 사용자가 사이트에서
 * 효과를 직접 켜기 전까지 우선한다. 저장된 'auto' 값은 예전 기본값일 뿐
 * "애니메이션을 원한다"는 명시적 동의가 아니므로, reduced-motion 환경에서는
 * 무시하고 효과를 끈다. 사용자가 스위치를 켜거나 특정 효과를 고르면
 * explicit=true 로 저장되어 이후 방문에서도 그 선택을 존중한다.
 *
 * @param {{enabled: boolean, mode: string, explicit: boolean} | null} saved
 * @param {boolean} prefersReducedMotion
 * @returns {{enabled: boolean, mode: string, blockedByReducedMotion: boolean}}
 */
export function resolveEffectPreference(saved, prefersReducedMotion) {
  const mode = saved?.mode || 'auto';
  const wantsEffects = saved ? saved.enabled !== false : true;
  const explicit = saved?.explicit === true;
  const blockedByReducedMotion = Boolean(prefersReducedMotion && !explicit && wantsEffects);

  return {
    enabled: wantsEffects && !blockedByReducedMotion,
    mode,
    blockedByReducedMotion,
  };
}
