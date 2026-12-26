import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALCHEMY_ITEMS,
  ALCHEMY_RECIPES,
  BASE_ALCHEMY_IDS,
  findHintPair,
  getAlchemyMilestoneLevel,
  tryCombineAlchemy,
} from '../games/alchemy/alchemyData';
import {
  checkPlayerHitFromBelow,
  createElifBaMemoryDeck,
  createMedinePlatformWorld,
  getBedirStormProfile,
  getUhudStageConfig,
} from './arcadeUpgradesLogic';
import {
  HEALTHY_FOOD_CATALOG,
  SAGLIK_STAGES,
  UNHEALTHY_FOOD_CATALOG,
  applySaglikHealthChange,
  doesPlayerAvoidParkourObstacle,
} from '../games/threeCore/runnerLogic';

test('Endülüs Alchemy Workshop has 56 unique items and all 52 craftable items are reachable from 4 base items', () => {
  assert.equal(ALCHEMY_ITEMS.length, 56);
  assert.equal(BASE_ALCHEMY_IDS.length, 4);

  const ids = new Set(ALCHEMY_ITEMS.map((it) => it.id));
  assert.equal(ids.size, 56, 'All alchemy item IDs must be unique');

  const pairKeys = new Set<string>();
  for (const r of ALCHEMY_RECIPES) {
    const key = [r.a, r.b].sort().join('::');
    assert.equal(pairKeys.has(key), false, `Duplicate recipe pair ${key}`);
    pairKeys.add(key);
    assert.ok(ids.has(r.a), `Missing ingredient ${r.a}`);
    assert.ok(ids.has(r.b), `Missing ingredient ${r.b}`);
    assert.ok(ids.has(r.result), `Missing result ${r.result}`);
  }

  // BFS reachability from 4 base elements
  const discovered = new Set<string>(BASE_ALCHEMY_IDS);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const r of ALCHEMY_RECIPES) {
      if (discovered.has(r.a) && discovered.has(r.b) && !discovered.has(r.result)) {
        const res = tryCombineAlchemy(r.a, r.b);
        assert.ok(res && res.id === r.result);
        discovered.add(r.result);
        expanded = true;
      }
    }
  }
  assert.equal(discovered.size, 56, 'All 56 items must be craftable from base 4 elements');

  const hint = findHintPair(BASE_ALCHEMY_IDS);
  assert.ok(hint !== null, 'Base elements must have an immediate valid hint pair');
  assert.equal(findHintPair(discovered), null, 'Completed catalog returns null hint');
  assert.equal(getAlchemyMilestoneLevel(56), 10);
});

test('Bedir storm profile intensifies dynamically with progress and settles during Bereket rain', () => {
  const start = getBedirStormProfile(5, 1, 0);
  const late = getBedirStormProfile(85, 2, 0);
  assert.ok(late.density > start.density);
  assert.ok(late.windSpeed > start.windSpeed);
  assert.notEqual(start.desertStage, late.desertStage);

  const rain = getBedirStormProfile(85, 2, 3.0);
  assert.equal(rain.arrowDriftX, 0);
  assert.equal(rain.stageName, 'Bereket Yağmuru');
});

test('Uhud stage presets shift cleanly per stage with distinct hill elevation', () => {
  const s1 = getUhudStageConfig(1, 1);
  const s2 = getUhudStageConfig(1, 2);
  const s3 = getUhudStageConfig(1, 3);
  assert.notEqual(s1.hillTopY, s2.hillTopY);
  assert.notEqual(s2.hillTopY, s3.hillTopY);
  assert.equal(s1.fortressWall, false);
  assert.equal(s2.fortressWall, true);
});

test('Medine Zeyd Mario platformer builds houses, ? blocks, patrolling hazards and upward bumper collision', () => {
  const world = createMedinePlatformWorld(1, 1.3, 1.0);
  assert.ok(world.worldWidth > 2200);
  assert.equal(world.houses.length, world.targetDeliveries);
  assert.equal(world.qBlocks.length, world.targetDeliveries);
  assert.equal(world.hazards.length, world.targetDeliveries);

  // Rising upward into bottom of box triggers hit; falling downward ignores
  assert.equal(checkPlayerHitFromBelow(120, 220, -280, 100, 180, 44, 44), true);
  assert.equal(checkPlayerHitFromBelow(120, 220, 120, 100, 180, 44, 44), false);
});

test('Elif-Ba Hafıza Vahası deck spawns paired Arabic letters plus hidden sand mines', () => {
  const deck = createElifBaMemoryDeck(1, 2);
  const letters = deck.filter((c) => c.kind === 'letter');
  const traps = deck.filter((c) => c.kind === 'trap');
  assert.equal(letters.length, 10);
  assert.equal(traps.length, 2);
});

test('Sağlıklı Koşu 3D parkour catalogs, crouch/jump obstacle logic, and 3-life health math', () => {
  assert.equal(HEALTHY_FOOD_CATALOG.length, 13);
  assert.equal(UNHEALTHY_FOOD_CATALOG.length, 6);
  assert.equal(SAGLIK_STAGES.length, 5);

  // Hurdle requires jump
  assert.equal(doesPlayerAvoidParkourObstacle('hurdle', 0, false, true).hit, true);
  assert.equal(doesPlayerAvoidParkourObstacle('hurdle', 0.85, false, true).hit, false);

  // Overhead bar requires ducking
  assert.equal(doesPlayerAvoidParkourObstacle('overhead_bar', 0, false, true).hit, true);
  assert.equal(doesPlayerAvoidParkourObstacle('overhead_bar', 0, true, true).hit, false);
  assert.equal(doesPlayerAvoidParkourObstacle('overhead_bar', 0, true, true).bonus, true);

  // Health & 3 lives
  const hit1 = applySaglikHealthChange(20, 3, -30);
  assert.equal(hit1.lifeLost, true);
  assert.equal(hit1.lives, 2);
  assert.equal(hit1.health, 100);
  assert.equal(hit1.exhausted, false);

  const hitLast = applySaglikHealthChange(20, 1, -25);
  assert.equal(hitLast.lives, 0);
  assert.equal(hitLast.exhausted, true);
});
