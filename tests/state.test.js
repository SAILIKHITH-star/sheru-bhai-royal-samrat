import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  applyCheatCode,
  createInitialState,
  formatCroresINR,
  formatTrillionUSD,
  getPassiveIncomePerTick,
  loadState,
  recordRaceResult,
  saveState,
} from '../src/engine/state.js';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('initial state starts Sheru Bhai as a trillionaire with core rides unlocked', () => {
  const s = createInitialState();
  assert.ok(s.cashT >= 999);
  assert.equal(formatTrillionUSD(s.cashT), '$999.9T');
  assert.equal(formatCroresINR(s.cashT), '₹99,99,000 CR');
  assert.ok(s.unlockedVehicles.includes('lion_hypercar'));
  assert.ok(s.unlockedVehicles.includes('superbike'));
  assert.ok(s.unlockedVehicles.includes('royal_horse'));
  assert.ok(s.unlockedVehicles.includes('prop_plane'));
  assert.ok(s.unlockedVehicles.includes('fighter_jet'));
  assert.ok(s.unlockedVehicles.includes('royal_heli'));
  assert.equal(s.unlockedVehicles.includes('gold_bullion_f1'), false);
});

test('corrupted localStorage falls back cleanly without crashing', () => {
  const storage = makeMemoryStorage({ [STORAGE_KEY]: '{not-valid-json' });
  const loaded = loadState(storage);
  assert.equal(loaded.cashT, 999.9);
  assert.equal(loaded.wardrobe.suit, 'sheru_white');
  assert.equal(loaded.wardrobe.specs, 'black_shades');
  assert.equal(loaded.wardrobe.headwear, 'none');
});

test('saveState and loadState preserve unlocked rides, paints, and best times', () => {
  const storage = makeMemoryStorage();
  const s = createInitialState();
  s.unlockedVehicles.push('gold_bullion_f1');
  s.ownedProperties.push('prop_showroom');
  s.bestTimes.car_race = 42.5;
  s.vehiclePaints.lion_hypercar = 'crimson';
  saveState(s, storage);

  const reloaded = loadState(storage);
  assert.ok(reloaded.unlockedVehicles.includes('gold_bullion_f1'));
  assert.equal(getPassiveIncomePerTick(reloaded), 2.5);
  assert.equal(reloaded.bestTimes.car_race, 42.5);
  assert.equal(reloaded.vehiclePaints.lion_hypercar, 'crimson');
});

test('applyCheatCode handles valid, invalid, and non-numeric codes safely', () => {
  const s = createInitialState();
  const bad1 = applyCheatCode(s, 'abc');
  assert.equal(bad1.ok, false);
  const bad2 = applyCheatCode(s, '123');
  assert.equal(bad2.ok, false);

  const f1 = applyCheatCode(s, ' 999 ');
  assert.equal(f1.ok, true);
  assert.equal(f1.vehicleId, 'f1_racer');

  const before = s.cashT;
  const rain = applyCheatCode(s, '100');
  assert.equal(rain.ok, true);
  assert.equal(s.cashT, +(before + 1.0).toFixed(1));
});

test('recordRaceResult awards trophy and cash exactly once per race finish', () => {
  const s = createInitialState();
  const first = recordRaceResult(s, 'jet_race', 1, 51.2, 8, false);
  assert.equal(first.awarded, true);
  assert.equal(first.newBest, true);
  assert.equal(s.trophies, 1);
  assert.equal(s.cashT, 1007.9);

  const duplicate = recordRaceResult(s, 'jet_race', 1, 49.0, 8, true);
  assert.equal(duplicate.awarded, false);
  assert.equal(s.trophies, 1);
  assert.equal(s.cashT, 1007.9);
});
