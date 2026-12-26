import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJoystickVector,
  computeCanvasTouchVector,
  evaluateBackExitAttempt,
  computeGyroTiltVector,
  detectShakeImpulse,
  isTouchOverlayVisible,
  stepSpecialCharge,
  PORTAL_GAMES_CATALOG,
} from './hybridInputLogic';
import { resolveGameSlug } from './gameLogic';
import { PORTAL_NAV_SECTIONS } from './portalPreferencesLogic';

test('computeJoystickVector applies deadzone, snappy PUBG curve, clamps radius, and sets cardinal flags', () => {
  const dead = computeJoystickVector(3, 3, 48, 0.2);
  assert.equal(dead.x, 0);
  assert.equal(dead.y, 0);
  assert.equal(dead.magnitude, 0);

  // Snappy PUBG-style acceleration: 40% thumb deflection produces >= 0.50 output
  const snappy = computeJoystickVector(13, 0, 32, 0.05);
  assert.ok(snappy.x >= 0.5 && snappy.x < 0.85, `Expected snappy x >= 0.5, got ${snappy.x}`);
  assert.equal(snappy.right, true);

  const right = computeJoystickVector(96, 0, 48, 0.16);
  assert.ok(right.x > 0.95 && Math.abs(right.y) < 0.01);
  assert.equal(right.right, true);
  assert.equal(right.left, false);
  assert.equal(right.magnitude, 1);

  const upLeft = computeJoystickVector(-40, -40, 48, 0.16);
  assert.equal(upLeft.up, true);
  assert.equal(upLeft.left, true);
  assert.equal(upLeft.down, false);
  assert.equal(upLeft.right, false);
});

test('computeCanvasTouchVector converts direct screen touch drag into directional steering', () => {
  const neutral = computeCanvasTouchVector(1, 1);
  assert.equal(neutral.magnitude, 0);
  const steerRightDown = computeCanvasTouchVector(28, 12);
  assert.ok(steerRightDown.x > 0.7 && steerRightDown.y > 0.25);
  assert.equal(steerRightDown.right, true);
});

test('evaluateBackExitAttempt protects fullscreen games from accidental single-tap exit', () => {
  // Non-fullscreen exits immediately
  const normal = evaluateBackExitAttempt({ isFullscreen: false, nowMs: 1000, pendingUntilMs: 0 });
  assert.equal(normal.shouldExitGame, true);
  assert.equal(normal.showWarning, false);

  // First press in fullscreen blocks exit and sets warning window
  const firstFs = evaluateBackExitAttempt({ isFullscreen: true, nowMs: 1000, pendingUntilMs: 0 });
  assert.equal(firstFs.shouldExitGame, false);
  assert.equal(firstFs.showWarning, true);
  assert.ok(firstFs.nextPendingUntilMs > 1000);

  // Second press within window confirms intentional exit
  const secondFs = evaluateBackExitAttempt({
    isFullscreen: true,
    nowMs: 2200,
    pendingUntilMs: firstFs.nextPendingUntilMs,
  });
  assert.equal(secondFs.shouldExitGame, true);
});

test('computeGyroTiltVector maps tilt relative to neutral reference and respects deadzone', () => {
  const flat = computeGyroTiltVector({
    betaDeg: 47,
    gammaDeg: 2,
    refBetaDeg: 45,
    refGammaDeg: 0,
  });
  assert.equal(flat.x, 0);
  assert.equal(flat.y, 0);

  const tiltedRight = computeGyroTiltVector({
    betaDeg: 45,
    gammaDeg: 22,
    refBetaDeg: 45,
    refGammaDeg: 0,
  });
  assert.ok(tiltedRight.x > 0.7 && tiltedRight.x <= 1);
  assert.equal(tiltedRight.y, 0);
});

test('detectShakeImpulse detects strong motion and enforces cooldown', () => {
  const calm = detectShakeImpulse({
    ax: 0.4,
    ay: 9.8,
    az: 0.2,
    includesGravity: true,
    nowMs: 5000,
    lastTriggerMs: 0,
  });
  assert.equal(calm.triggered, false);

  const shaken = detectShakeImpulse({
    ax: 20,
    ay: 14,
    az: 6,
    includesGravity: true,
    nowMs: 5000,
    lastTriggerMs: 0,
  });
  assert.equal(shaken.triggered, true);

  // Inside cooldown window should suppress duplicate trigger
  const cooldownBlocked = detectShakeImpulse({
    ax: 22,
    ay: 14,
    az: 6,
    includesGravity: true,
    nowMs: 5400,
    lastTriggerMs: 5000,
  });
  assert.equal(cooldownBlocked.triggered, false);
});

test('isTouchOverlayVisible hides touch controls on desktop keyboard play and shows on touch or manual override', () => {
  assert.equal(
    isTouchOverlayVisible({
      isTouchDevice: false,
      lastInputWasKeyboard: false,
      manualOverride: null,
    }),
    false
  );

  assert.equal(
    isTouchOverlayVisible({
      isTouchDevice: true,
      lastInputWasKeyboard: false,
      manualOverride: null,
    }),
    true
  );

  // If user connects keyboard on tablet, auto-hide unless manually overridden
  assert.equal(
    isTouchOverlayVisible({
      isTouchDevice: true,
      lastInputWasKeyboard: true,
      manualOverride: null,
    }),
    false
  );

  assert.equal(
    isTouchOverlayVisible({
      isTouchDevice: false,
      lastInputWasKeyboard: true,
      manualOverride: true,
    }),
    true
  );
});

test('stepSpecialCharge clamps strictly between 0 and 100', () => {
  assert.equal(stepSpecialCharge(80, 40), 100);
  assert.equal(stepSpecialCharge(10, -25), 0);
  assert.equal(stepSpecialCharge(35, 15), 50);
});

test('PORTAL_GAMES_CATALOG defines 26 distinct games without duplicate engines or slugs', () => {
  assert.equal(PORTAL_GAMES_CATALOG.length, 26);
  const ids = new Set(PORTAL_GAMES_CATALOG.map((g) => g.id));
  const slugs = new Set(PORTAL_GAMES_CATALOG.map((g) => g.slug));
  const covers = new Set(PORTAL_GAMES_CATALOG.map((g) => g.coverKey).filter(Boolean));
  assert.equal(ids.size, 26);
  assert.equal(slugs.size, 26);
  assert.equal(covers.size, 26);

  assert.equal(PORTAL_GAMES_CATALOG.filter((g) => g.category === 'tarih').length, 8);
  assert.equal(PORTAL_GAMES_CATALOG.filter((g) => g.category === 'kultur').length, 10);
  assert.equal(PORTAL_GAMES_CATALOG.filter((g) => g.category === '3d').length, 8);
});

test('resolveGameSlug routes all arcade and 3D slugs cleanly', () => {
  for (const g of PORTAL_GAMES_CATALOG) {
    const resolved = resolveGameSlug(g.slug);
    assert.equal(resolved.engineId, g.id);
  }
  assert.equal(resolveGameSlug('ebabil').engineId, 'arcade_ebabil');
  assert.equal(resolveGameSlug('sahi-topu').engineId, 'arcade_sahi_topu');
  assert.equal(resolveGameSlug('tavaf-yardimcisi').engineId, 'arcade_tavaf_yardimcisi');
  assert.equal(resolveGameSlug('yunus').engineId, 'arcade_yunus');
  assert.equal(resolveGameSlug('cini-cezeri').engineId, 'arcade_cini_cezeri');
  assert.equal(resolveGameSlug('kedi-sudoku').engineId, 'arcade_kedi_sudoku');
  assert.equal(resolveGameSlug('harf-bublet').engineId, 'arcade_harf_bublet');
  assert.equal(resolveGameSlug('kelime-avcisi').engineId, 'arcade_kelime_avcisi');
  assert.equal(resolveGameSlug('blok-mozaik').engineId, 'arcade_blok_mozaik');
  assert.equal(resolveGameSlug('tavaf-macerasi').engineId, 'tavaf_macerasi');
  assert.equal(resolveGameSlug('saglikli-kosu').engineId, 'saglikli_kosu');
  assert.equal(resolveGameSlug('hac-macerasi').engineId, '01_hicret');
});

test('PORTAL_NAV_SECTIONS defines Dersler, Oyunlar, Videolar, TV, and Tuval with exact routes', () => {
  assert.deepEqual(
    PORTAL_NAV_SECTIONS.map((s) => s.label),
    ['Dersler', 'Oyunlar', 'Videolar', 'TV', 'Tuval']
  );
  const videos = PORTAL_NAV_SECTIONS.find((s) => s.id === 'videos');
  const tv = PORTAL_NAV_SECTIONS.find((s) => s.id === 'tv');
  const art = PORTAL_NAV_SECTIONS.find((s) => s.id === 'art');
  assert.equal(videos?.href, undefined);
  assert.equal(tv?.href, undefined);
  assert.equal(art?.href, 'https://uluca.net/art');
});

