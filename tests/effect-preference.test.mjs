import assert from 'node:assert/strict';
import { test } from 'node:test';

import { resolveEffectPreference } from '../lib/effectPreference.mjs';

test('reduced motion turns effects off for a first-time visitor', () => {
  assert.deepEqual(resolveEffectPreference(null, true), {
    enabled: false,
    mode: 'auto',
    blockedByReducedMotion: true,
  });
});

test('reduced motion overrides a saved default (auto) preference', () => {
  const saved = { enabled: true, mode: 'auto', explicit: false };
  assert.deepEqual(resolveEffectPreference(saved, true), {
    enabled: false,
    mode: 'auto',
    blockedByReducedMotion: true,
  });
});

test('an explicit opt-in survives reduced motion', () => {
  const saved = { enabled: true, mode: 'winter', explicit: true };
  assert.deepEqual(resolveEffectPreference(saved, true), {
    enabled: true,
    mode: 'winter',
    blockedByReducedMotion: false,
  });
});

test('an explicit OFF keeps effects off without blaming reduced motion', () => {
  const saved = { enabled: false, mode: 'winter', explicit: true };
  assert.deepEqual(resolveEffectPreference(saved, true), {
    enabled: false,
    mode: 'winter',
    blockedByReducedMotion: false,
  });
});

test('a non-explicit saved OFF is not reported as blocked', () => {
  const saved = { enabled: false, mode: 'auto', explicit: false };
  assert.deepEqual(resolveEffectPreference(saved, true), {
    enabled: false,
    mode: 'auto',
    blockedByReducedMotion: false,
  });
});

test('without reduced motion, saved preferences apply as-is', () => {
  const saved = { enabled: true, mode: 'spring', explicit: false };
  assert.deepEqual(resolveEffectPreference(saved, false), {
    enabled: true,
    mode: 'spring',
    blockedByReducedMotion: false,
  });
  assert.deepEqual(resolveEffectPreference(null, false), {
    enabled: true,
    mode: 'auto',
    blockedByReducedMotion: false,
  });
});
