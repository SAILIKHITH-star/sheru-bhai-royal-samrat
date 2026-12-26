import { CHEAT_CODES, PROPERTIES, VEHICLE_MAP, VEHICLES } from './catalog.js';

export const STORAGE_KEY = 'sheru_bhai_royal_samrat_v1';

export function createInitialState() {
  const defaultUnlocked = VEHICLES.filter((v) => v.unlockedByDefault).map((v) => v.id);
  const paints = {};
  for (const v of VEHICLES) {
    paints[v.id] = v.defaultPaint;
  }
  return {
    cashT: 999.9, // Trillions USD ($999.9T = ₹99,99,999 CR)
    fame: 50000,
    followers: 1250000,
    trophies: 0,
    unlockedVehicles: defaultUnlocked,
    ownedProperties: [],
    wonAuctionLots: [],
    bestTimes: {},
    vehiclePaints: paints,
    wardrobe: {
      suit: 'sheru_white',
      specs: 'black_shades',
      headwear: 'none',
    },
    lookVersion: 2,
    weather: 'sunset',
    quality: 'high',
    muted: false,
    posts: [
      {
        id: 'seed_1',
        caption: 'Just landed at Royal Hill Mansion. Poora sheher apna hai!',
        likes: 160000,
        time: '2m ago',
        snapshot: null,
      },
    ],
  };
}

export function createSafeStorage(backend = globalThis?.localStorage) {
  return {
    getItem(key) {
      try {
        return backend ? backend.getItem(key) : null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        if (backend) backend.setItem(key, value);
      } catch {
        // Ignore storage quota / private mode failures
      }
    },
    removeItem(key) {
      try {
        if (backend) backend.removeItem(key);
      } catch {
        // Ignore
      }
    },
  };
}

export function loadState(storage = createSafeStorage()) {
  const base = createInitialState();
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return base;
    const cashT = Number.isFinite(parsed.cashT) && parsed.cashT >= 0 ? parsed.cashT : base.cashT;
    const unlockedSet = new Set(base.unlockedVehicles);
    if (Array.isArray(parsed.unlockedVehicles)) {
      for (const id of parsed.unlockedVehicles) {
        if (VEHICLE_MAP[id]) unlockedSet.add(id);
      }
    }
    const migratedWardrobe = parsed.lookVersion >= 2 && parsed.wardrobe
      ? { ...base.wardrobe, ...parsed.wardrobe }
      : { ...base.wardrobe };
    return {
      ...base,
      cashT,
      fame: Number.isFinite(parsed.fame) && parsed.fame >= 0 ? parsed.fame : base.fame,
      followers: Number.isFinite(parsed.followers) && parsed.followers >= 0 ? parsed.followers : base.followers,
      trophies: Number.isFinite(parsed.trophies) && parsed.trophies >= 0 ? parsed.trophies : base.trophies,
      unlockedVehicles: Array.from(unlockedSet),
      ownedProperties: Array.isArray(parsed.ownedProperties)
        ? parsed.ownedProperties.filter((id) => PROPERTIES.some((p) => p.id === id))
        : [],
      wonAuctionLots: Array.isArray(parsed.wonAuctionLots) ? parsed.wonAuctionLots : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      vehiclePaints: { ...base.vehiclePaints, ...(parsed.vehiclePaints || {}) },
      wardrobe: migratedWardrobe,
      lookVersion: 2,
      weather: ['sunny', 'sunset', 'rain', 'night'].includes(parsed.weather) ? parsed.weather : base.weather,
      quality: ['high', 'medium', 'low'].includes(parsed.quality) ? parsed.quality : base.quality,
      muted: Boolean(parsed.muted),
      posts: Array.isArray(parsed.posts) ? parsed.posts.slice(0, 12) : base.posts,
    };
  } catch {
    return base;
  }
}

export function saveState(state, storage = createSafeStorage()) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function formatTrillionUSD(cashT) {
  const safe = Number.isFinite(cashT) ? Math.max(0, cashT) : 0;
  return `$${safe.toFixed(1)}T`;
}

export function formatCroresINR(cashT) {
  const safe = Number.isFinite(cashT) ? Math.max(0, cashT) : 0;
  const crores = Math.round(safe * 10000);
  return `₹${crores.toLocaleString('en-IN')} CR`;
}

export function formatTimeSec(sec) {
  const safe = Number.isFinite(sec) ? Math.max(0, sec) : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const t = Math.floor((safe % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

export function applyCheatCode(state, rawInput) {
  const code = String(rawInput ?? '').trim();
  if (!/^\d{3}$/.test(code)) {
    return { ok: false, message: 'Enter a 3-digit Royal Code (e.g. 999, 777, 555, 111, 100, 000).' };
  }
  const entry = CHEAT_CODES[code];
  if (!entry) {
    return { ok: false, message: `Unknown code "${code}". Try 999, 888, 777, 555, 333, 111, 100, or 000.` };
  }
  if (entry.type === 'money_rain') {
    state.cashT = +(state.cashT + 1.0).toFixed(1);
    state.fame += 1500;
  }
  return { ok: true, code, ...entry };
}

export function recordRaceResult(state, raceId, place, elapsedSec, prizeT, alreadyClaimed = false) {
  if (alreadyClaimed) {
    return { awarded: false, newBest: false, prizeT: 0 };
  }
  const validPlace = Number.isFinite(place) ? place : 4;
  const validTime = Number.isFinite(elapsedSec) && elapsedSec > 0 ? elapsedSec : 0;
  let newBest = false;
  if (validTime > 0 && (state.bestTimes[raceId] === undefined || validTime < state.bestTimes[raceId])) {
    state.bestTimes[raceId] = +validTime.toFixed(2);
    newBest = true;
  }
  const earnedT = validPlace === 1 ? prizeT : validPlace === 2 ? +(prizeT * 0.5).toFixed(1) : 1;
  state.cashT = +(state.cashT + earnedT).toFixed(1);
  if (validPlace === 1) {
    state.trophies += 1;
    state.fame += 5000;
    state.followers += 85000;
  } else {
    state.fame += 1200;
    state.followers += 15000;
  }
  return { awarded: true, newBest, prizeT: earnedT };
}

export function getPassiveIncomePerTick(state) {
  return state.ownedProperties.reduce((sum, id) => {
    const p = PROPERTIES.find((x) => x.id === id);
    return sum + (p ? p.incomePerTick : 0);
  }, 0);
}
