import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampStickDelta,
  clampUiScale,
  classifyDeviceViewport,
  computeRadialWheelPositions,
  computeSvgSectorPath,
  pickRadialSectorIndex,
} from './uiState';
import { DEFAULT_KEY_BINDINGS, formatKeyCode, sanitizeKeyBindings } from './settings';

test('classifyDeviceViewport separates Desktop from Mobile Portrait & Short Landscape', () => {
  const desktop = classifyDeviceViewport(1440, 900, false, false);
  assert.equal(desktop.deviceType, 'desktop');
  assert.equal(desktop.isMobile, false);
  assert.equal(desktop.isLandscape, true);
  assert.equal(desktop.isShortLandscape, false);

  const portrait = classifyDeviceViewport(390, 844, true, true);
  assert.equal(portrait.deviceType, 'mobile');
  assert.equal(portrait.isMobile, true);
  assert.equal(portrait.isLandscape, false);
  assert.equal(portrait.isShortLandscape, false);

  const shortLandscape = classifyDeviceViewport(844, 390, true, true);
  assert.equal(shortLandscape.deviceType, 'mobile');
  assert.equal(shortLandscape.isMobile, true);
  assert.equal(shortLandscape.isLandscape, true);
  assert.equal(shortLandscape.isShortLandscape, true);

  const narrowLandscapeDesktopEmulated = classifyDeviceViewport(850, 460, false, false);
  assert.equal(narrowLandscapeDesktopEmulated.deviceType, 'mobile');
  assert.equal(narrowLandscapeDesktopEmulated.isMobile, true);
  assert.equal(narrowLandscapeDesktopEmulated.isLandscape, true);
  assert.equal(narrowLandscapeDesktopEmulated.isShortLandscape, true);
});

test('computeRadialWheelPositions fans nodes along up-left arc cleanly', () => {
  const pts = computeRadialWheelPositions(6, 100, -186, -78);
  assert.equal(pts.length, 6);
  assert.ok(pts[0].dx < -90);
  assert.ok(pts[5].dy < -90);
  for (const p of pts) {
    const r = Math.hypot(p.dx, p.dy);
    assert.ok(r <= 102 && r >= 98);
  }
});

test('clampStickDelta keeps normalized vector within [-1..1] unit circle', () => {
  const zero = clampStickDelta(0, 0, 32);
  assert.deepEqual(zero, { normX: 0, normY: 0, knobX: 0, knobY: 0 });

  const far = clampStickDelta(120, 0, 32);
  assert.equal(far.normX, 1);
  assert.equal(far.normY, 0);
  assert.equal(far.knobX, 32);

  const diag = clampStickDelta(100, 100, 30);
  assert.ok(Math.hypot(diag.normX, diag.normY) <= 1.0001);
  assert.ok(Math.hypot(diag.knobX, diag.knobY) <= 30.0001);
});

test('clampUiScale clamps HUD scaling cleanly between 0.8 and 1.5', () => {
  assert.equal(clampUiScale(0.4), 0.8);
  assert.equal(clampUiScale(1.25), 1.25);
  assert.equal(clampUiScale(2.4), 1.5);
  assert.equal(clampUiScale(Number.NaN), 1);
});

test('computeSvgSectorPath and pickRadialSectorIndex partition 4 sectors accurately', () => {
  const path = computeSvgSectorPath(110, 110, 34, 96, -135, -45);
  assert.ok(path.startsWith('M '));
  assert.ok(path.endsWith('Z'));

  assert.equal(pickRadialSectorIndex(0, 0, 18), null);
  assert.equal(pickRadialSectorIndex(0, -60, 18), 0); // Top
  assert.equal(pickRadialSectorIndex(60, 0, 18), 1);  // Right
  assert.equal(pickRadialSectorIndex(0, 60, 18), 2);  // Bottom
  assert.equal(pickRadialSectorIndex(-60, 0, 18), 3); // Left
});

test('DEFAULT_KEY_BINDINGS never collide with WASD or M and sanitizeKeyBindings migrates legacy keys', () => {
  const wasdAndMute = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyM']);
  const actionKeys = [
    DEFAULT_KEY_BINDINGS.abilityQ,
    DEFAULT_KEY_BINDINGS.abilityW,
    DEFAULT_KEY_BINDINGS.abilityE,
    DEFAULT_KEY_BINDINGS.cmdMove,
    DEFAULT_KEY_BINDINGS.cmdAttack,
    DEFAULT_KEY_BINDINGS.cmdStop,
  ];
  for (const key of actionKeys) {
    assert.equal(wasdAndMute.has(key), false);
  }
  assert.equal(formatKeyCode(DEFAULT_KEY_BINDINGS.abilityW), 'F');
  assert.equal(DEFAULT_KEY_BINDINGS.cmdMove, 'KeyN');
  assert.equal(DEFAULT_KEY_BINDINGS.cmdAttack, 'KeyX');
  assert.equal(DEFAULT_KEY_BINDINGS.cmdStop, 'KeyV');
  assert.equal(DEFAULT_KEY_BINDINGS.mouseRight, 'order');

  const migrated = sanitizeKeyBindings({
    abilityQ: 'KeyR',
    abilityW: 'KeyW',
    cmdAttack: 'KeyA',
    cmdStop: 'KeyS',
    cmdMove: 'KeyM',
  });
  assert.equal(migrated.abilityQ, 'KeyR');
  assert.equal(migrated.abilityW, 'KeyF');
  assert.equal(migrated.cmdAttack, 'KeyX');
  assert.equal(migrated.cmdStop, 'KeyV');
  assert.equal(migrated.cmdMove, 'KeyN');
});


