import * as THREE from 'three';
import './ui/styles.css';
import {
  AUCTION_LOTS,
  RACE_MAP,
  VEHICLE_MAP,
  WEATHERS,
} from './engine/catalog.js';
import {
  STORAGE_KEY,
  applyCheatCode,
  createInitialState,
  createSafeStorage,
  formatTimeSec,
  getPassiveIncomePerTick,
  loadState,
  recordRaceResult,
  saveState,
} from './engine/state.js';
import { createRenderer, createSkyEnvTexture } from './engine/renderer.js';
import { createTextures } from './engine/textures.js';
import { RoyalAudio } from './engine/audio.js';
import { createCharacterNPC, createSheruBhai, createVehicle } from './engine/models.js';
import {
  createAuctionHall,
  createGarageStudio,
  createMainWorld,
  createMansionInterior,
} from './engine/world.js';
import {
  applyMeshPose,
  createPhysicsState,
  stepPlayerPhysics,
  updateFollowCamera,
} from './engine/physics.js';
import { createInputController } from './engine/input.js';
import { IntroSequence } from './engine/intro.js';
import { AuctionEngine } from './engine/auction.js';
import { RaceDirector } from './engine/races.js';
import {
  drawMinimap,
  renderAuctionUI,
  renderGarageUI,
  renderHUD,
  renderIntroUI,
  renderMenuUI,
  renderPhoneModal,
  renderRaceFinishModal,
  renderRaceSelectModal,
  renderSettingsModal,
  renderWardrobeUI,
  showToast,
  spawnMoneyRainDOM,
} from './ui/panels.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');
const curtain = document.getElementById('fade-curtain');
const rotateDismiss = document.getElementById('rotate-dismiss');
if (rotateDismiss) {
  rotateDismiss.onclick = () => document.getElementById('rotate-hint')?.classList.add('dismissed');
}

const storage = createSafeStorage();
let state = loadState(storage);
const audio = new RoyalAudio(state.muted);
const { renderer, applyQuality, handleResize } = createRenderer(canvas, state.quality);
const textures = createTextures();
const envCache = {};
const getEnv = (mood) => {
  if (!envCache[mood]) envCache[mood] = createSkyEnvTexture(renderer, mood);
  return envCache[mood];
};

const world = createMainWorld(textures);
const garageStudio = createGarageStudio(textures);
const auctionHall = createAuctionHall(textures);
const mansionInterior = createMansionInterior(textures);

world.applyWeather(state.weather, renderer, getEnv);
garageStudio.scene.environment = getEnv('sunny');
auctionHall.scene.environment = getEnv('sunset');
mansionInterior.scene.environment = getEnv('sunny');
applyQuality(state.quality, world.sunLight);

const mainCam = new THREE.PerspectiveCamera(60, window.innerWidth / Math.max(1, window.innerHeight), 0.35, 950);
const studioCam = new THREE.PerspectiveCamera(48, window.innerWidth / Math.max(1, window.innerHeight), 0.3, 120);

window.addEventListener('resize', () => {
  handleResize(mainCam);
  handleResize(studioCam);
});

// Entities
const sheruMesh = createSheruBhai(state.wardrobe);
world.scene.add(sheruMesh);

const studioSheru = createSheruBhai(state.wardrobe);
studioSheru.position.set(4.5, 0.35, -2.5);
mansionInterior.scene.add(studioSheru);

const panthers = [createCharacterNPC('panther'), createCharacterNPC('panther')];
panthers.forEach((p, idx) => {
  p.position.set(idx === 0 ? -3.2 : 3.2, 6, -153);
  world.scene.add(p);
});

const player = createPhysicsState();
let vehicleMesh = createVehicle(player.vehicleId, state.vehiclePaints[player.vehicleId], textures);
world.scene.add(vehicleMesh);
let parkedVehiclePos = { x: 0, y: 6, z: -152, yaw: 0 };

let garageCarMesh = null;
let selectedGarageId = 'lion_hypercar';
let auctionLotMesh = null;
const auctionEngine = new AuctionEngine(state);
const raceDirector = new RaceDirector(world.scene, textures, audio);
const input = createInputController(canvas);

// Game Modes: 'intro' | 'menu' | 'roam' | 'race' | 'garage' | 'auction' | 'mansion'
let mode = 'intro';
let overlay = null; // null | 'phone' | 'races' | 'settings' | 'race_finish'
let phoneTab = 'vehicles';
let isVaultView = false;
let wantedStars = 0;
let wantedCooldown = 0;
let lastHudTick = 0;
let incomeTimer = 0;
let transitionLock = false;
let raceFinishData = null;

// Money Rain trigger
function triggerMoneyRain() {
  audio.playMoneyRain();
  spawnMoneyRainDOM(30);
  if (mode === 'roam' || mode === 'race') {
    state.cashT = +(state.cashT + 0.5).toFixed(1);
    state.fame += 400;
    saveState(state, storage);
    showToast('MONEY RAIN! +$0.5T Swagger Bonus');
  }
}

function withFade(fn) {
  if (transitionLock) return;
  transitionLock = true;
  curtain.classList.add('active');
  setTimeout(() => {
    fn();
    setTimeout(() => {
      curtain.classList.remove('active');
      transitionLock = false;
    }, 80);
  }, 280);
}

function rebuildActiveVehicle(vehicleId, keepPos = true) {
  const spec = VEHICLE_MAP[vehicleId] || VEHICLE_MAP.lion_hypercar;
  const oldPos = { x: player.x, y: player.y, z: player.z, yaw: player.yaw };
  if (vehicleMesh) world.scene.remove(vehicleMesh);
  const paint = state.vehiclePaints[spec.id] || spec.defaultPaint;
  vehicleMesh = createVehicle(spec.id, paint, textures);
  world.scene.add(vehicleMesh);

  player.vehicleId = spec.id;
  player.category = spec.category;
  player.onFoot = false;
  player.frontSelfie = false;
  player.speed = 0;
  player.vy = 0;
  if (!keepPos) {
    player.x = 0;
    player.z = -142;
    player.y = world.getGroundHeight(0, -142);
  } else {
    player.x = oldPos.x;
    player.z = oldPos.z;
    player.y = Math.max(world.getGroundHeight(oldPos.x, oldPos.z), oldPos.y);
    player.yaw = oldPos.yaw;
  }
  if (spec.category === 'plane' || spec.category === 'jet') {
    player.y = Math.max(player.y, 26);
    player.speed = 32;
  }
}

function syncSheruVisibility() {
  if (player.onFoot) {
    sheruMesh.visible = true;
    sheruMesh.scale.setScalar(1);
    sheruMesh.position.set(player.x, player.y, player.z);
    sheruMesh.rotation.set(0, player.yaw, 0);
    if (sheruMesh.userData.parts) {
      sheruMesh.userData.parts.leftLeg.rotation.z = 0;
      sheruMesh.userData.parts.rightLeg.rotation.z = 0;
    }
  } else if (player.category === 'bike' || player.category === 'horse') {
    sheruMesh.visible = true;
    sheruMesh.scale.setScalar(0.84);
    const yOff = player.category === 'horse' ? 1.04 : 0.42;
    sheruMesh.position.set(player.x, player.y + yOff, player.z - (player.category === 'bike' ? 0.28 : 0.02));
    sheruMesh.rotation.set(player.pitch * 0.6, player.yaw, player.roll * 0.8);
    if (sheruMesh.userData.parts) {
      sheruMesh.userData.parts.leftLeg.rotation.x = -1.05;
      sheruMesh.userData.parts.rightLeg.rotation.x = -1.05;
      sheruMesh.userData.parts.leftLeg.rotation.z = -0.36;
      sheruMesh.userData.parts.rightLeg.rotation.z = 0.36;
      sheruMesh.userData.parts.leftArm.rotation.x = -0.78;
      sheruMesh.userData.parts.rightArm.rotation.x = -0.78;
    }
  } else {
    // Hidden inside enclosed hypercar / plane / jet / heli to guarantee ZERO camera clipping!
    sheruMesh.visible = false;
  }
}

function refreshGarageMesh() {
  if (garageCarMesh) garageStudio.turntable.remove(garageCarMesh);
  const spec = VEHICLE_MAP[selectedGarageId] || VEHICLE_MAP.lion_hypercar;
  const paint = state.vehiclePaints[spec.id] || spec.defaultPaint;
  garageCarMesh = createVehicle(spec.id, paint, textures);
  garageCarMesh.position.y = 0.36;
  const scale = spec.category === 'jet' || spec.category === 'plane' || spec.category === 'heli' ? 0.65 : 1.05;
  garageCarMesh.scale.setScalar(scale);
  garageStudio.turntable.add(garageCarMesh);
}

function refreshAuctionMesh() {
  if (auctionLotMesh) auctionHall.pedestal.remove(auctionLotMesh);
  const lot = auctionEngine.currentLot;
  if (lot.kind === 'vehicle') {
    auctionLotMesh = createVehicle(lot.vehicleId, state.vehiclePaints[lot.vehicleId] || 'diamond', textures);
    const s = lot.vehicleId.includes('jet') ? 0.62 : 1.0;
    auctionLotMesh.scale.setScalar(s);
    auctionLotMesh.position.y = 0.42;
  } else {
    // Golden architectural property trophy model!
    auctionLotMesh = new THREE.Group();
    const gMat = new THREE.MeshStandardMaterial({ color: 0xf0c14b, metalness: 0.94, roughness: 0.16 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 2.4), gMat);
    tower.position.y = 2.2;
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshStandardMaterial({ color: 0x35e0ff, emissive: 0x0b5577, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.08 }));
    crown.position.y = 4.9;
    auctionLotMesh.add(tower, crown);
  }
  auctionHall.pedestal.add(auctionLotMesh);
}

function openMenu() {
  overlay = null;
  raceDirector.clear();
  mode = 'menu';
  player.onFoot = false;
  player.frontSelfie = false;
  player.x = 4.2;
  player.y = 6;
  player.z = -148;
  player.yaw = -0.35;
  vehicleMesh.position.set(4.2, 6, -148);
  vehicleMesh.rotation.set(0, -0.35, 0);
  if (vehicleMesh.userData.doors?.length === 2) {
    vehicleMesh.userData.doors[0].rotation.x = -0.7;
    vehicleMesh.userData.doors[1].rotation.x = -0.7;
  }
  sheruMesh.visible = true;
  sheruMesh.scale.setScalar(1);
  sheruMesh.position.set(-1.1, 6, -145);
  sheruMesh.rotation.set(0, 0.14, 0);
  renderMenu();
}

const intro = new IntroSequence(audio, triggerMoneyRain, openMenu);

function startIntro() {
  overlay = null;
  raceDirector.clear();
  mode = 'intro';
  player.frontSelfie = false;
  rebuildActiveVehicle('lion_hypercar', false);
  vehicleMesh.position.set(4.2, 6, -151);
  vehicleMesh.rotation.set(0, -0.35, 0);
  sheruMesh.visible = true;
  sheruMesh.position.set(0, 6, -151);
  sheruMesh.rotation.set(0, 0.1, 0);
  intro.start();
  renderIntroUI(uiRoot, intro.caption, () => {
    audio.playClick();
    intro.skip();
  });
}

function startRoam(vehicleId = null) {
  overlay = null;
  mode = 'roam';
  player.frontSelfie = false;
  if (vehicleId) {
    rebuildActiveVehicle(vehicleId, false);
  } else {
    rebuildActiveVehicle(player.vehicleId || 'lion_hypercar', false);
  }
  if (vehicleMesh.userData.doors?.length === 2) {
    vehicleMesh.userData.doors.forEach((d) => { d.rotation.x = 0; });
  }
  mainCam.position.set(player.x, player.y + 5.5, player.z - 12);
  renderCurrentHUD();
}

function startRace(raceId) {
  audio.playClick();
  withFade(() => {
    overlay = null;
    mode = 'race';
    const spawn = raceDirector.start(raceId);
    if (!spawn) return;
    rebuildActiveVehicle(spawn.vehicleId, true);
    player.x = spawn.x;
    player.y = spawn.y;
    player.z = spawn.z;
    player.yaw = spawn.yaw;
    player.speed = spawn.vehicleId === 'fighter_jet' ? 50 : spawn.vehicleId === 'prop_plane' ? 28 : 0;
    player.pitch = 0;
    player.roll = 0;
    player.nitro = 100;
    player.stamina = 100;
    wantedStars = 0;
    world.policeCar.visible = false;
    mainCam.position.set(player.x - Math.sin(player.yaw) * 14, player.y + 6, player.z - Math.cos(player.yaw) * 14);
    renderCurrentHUD();
  });
}

function openGarage() {
  audio.playClick();
  withFade(() => {
    overlay = null;
    mode = 'garage';
    refreshGarageMesh();
    renderGarage();
  });
}

function openAuction() {
  audio.playClick();
  withFade(() => {
    overlay = null;
    mode = 'auction';
    refreshAuctionMesh();
    renderAuction();
  });
}

function openMansion(vaultFirst = false) {
  audio.playClick();
  withFade(() => {
    overlay = null;
    mode = 'mansion';
    isVaultView = vaultFirst;
    studioSheru.userData.applyWardrobe(state.wardrobe);
    renderWardrobe();
  });
}

function renderMenu() {
  renderMenuUI(uiRoot, state, {
    play: () => { audio.playClick(); withFade(() => startRoam('lion_hypercar')); },
    races: () => { audio.playClick(); overlay = 'races'; renderCurrentOverlay(); },
    garage: openGarage,
    auction: openAuction,
    wardrobe: () => openMansion(false),
    intro: startIntro,
  });
}

function renderGarage() {
  renderGarageUI(uiRoot, state, selectedGarageId, {
    back: () => { audio.playClick(); withFade(openMenu); },
    select: (id) => { audio.playClick(); selectedGarageId = id; refreshGarageMesh(); renderGarage(); },
    setPaint: (vid, paintId) => {
      audio.playClick();
      state.vehiclePaints[vid] = paintId;
      saveState(state, storage);
      refreshGarageMesh();
      renderGarage();
    },
    drive: (vid) => { audio.playClick(); withFade(() => startRoam(vid)); },
    openAuction,
  });
}

function renderAuction() {
  renderAuctionUI(uiRoot, auctionEngine.getSnapshot(), {
    exit: () => { audio.playClick(); withFade(openMenu); },
    raise: () => { audio.playGavel(); auctionEngine.raiseBid(10); saveState(state, storage); renderAuction(); },
    allIn: () => {
      audio.playRoar();
      auctionEngine.arbanTarbanAllIn();
      spawnMoneyRainDOM(36);
      saveState(state, storage);
      renderAuction();
    },
    roar: () => { audio.playRoar(); auctionEngine.outbidRoar(); saveState(state, storage); renderAuction(); },
    pass: () => { audio.playClick(); auctionEngine.passLot(); renderAuction(); },
    next: () => { audio.playClick(); auctionEngine.nextLot(); refreshAuctionMesh(); renderAuction(); },
    retry: () => { audio.playClick(); auctionEngine.resetCurrentLot(); renderAuction(); },
  });
}

function renderWardrobe() {
  renderWardrobeUI(uiRoot, state, isVaultView, {
    back: () => { audio.playClick(); withFade(openMenu); },
    toggleView: () => { audio.playClick(); isVaultView = !isVaultView; renderWardrobe(); },
    moneyRain: () => { audio.playMoneyRain(); spawnMoneyRainDOM(36); state.cashT = +(state.cashT + 0.5).toFixed(1); saveState(state, storage); renderWardrobe(); },
    setSuit: (id) => {
      audio.playClick();
      state.wardrobe.suit = id;
      sheruMesh.userData.applyWardrobe(state.wardrobe);
      studioSheru.userData.applyWardrobe(state.wardrobe);
      saveState(state, storage);
      renderWardrobe();
    },
    setSpecs: (id) => {
      audio.playClick();
      state.wardrobe.specs = id;
      sheruMesh.userData.applyWardrobe(state.wardrobe);
      studioSheru.userData.applyWardrobe(state.wardrobe);
      saveState(state, storage);
      renderWardrobe();
    },
    setHeadwear: (id) => {
      audio.playClick();
      state.wardrobe.headwear = id;
      sheruMesh.userData.applyWardrobe(state.wardrobe);
      studioSheru.userData.applyWardrobe(state.wardrobe);
      saveState(state, storage);
      renderWardrobe();
    },
  });
}

function renderCurrentHUD() {
  const rd = raceDirector.active
    ? {
        active: true,
        place: raceDirector.place,
        totalRacers: raceDirector.rivals.length + 1,
        lap: raceDirector.lap,
        totalLaps: raceDirector.race.laps,
        cpIndex: raceDirector.cpIndex,
        totalCP: raceDirector.checkpoints.length,
        isAir: raceDirector.race.category === 'plane' || raceDirector.race.category === 'jet',
        elapsed: raceDirector.elapsed,
        countdown: raceDirector.countdown,
      }
    : null;
  renderHUD(uiRoot, state, player, wantedStars, rd, {
    cycleWeather: () => {
      audio.playClick();
      const idx = WEATHERS.findIndex((w) => w.id === state.weather);
      state.weather = WEATHERS[(idx + 1) % WEATHERS.length].id;
      world.applyWeather(state.weather, renderer, getEnv);
      saveState(state, storage);
      renderCurrentHUD();
    },
    cycleCam: () => {
      audio.playClick();
      player.frontSelfie = false;
      player.cameraMode = (player.cameraMode + 1) % 3;
      showToast(['Chase Camera', 'Close Action Cam', 'Wide Sky Cam'][player.cameraMode], 1200);
    },
    openSettings: () => { audio.playClick(); overlay = 'settings'; input.clearTouch(); renderCurrentOverlay(); },
    moneyRain: triggerMoneyRain,
    openPhone: () => { audio.playClick(); overlay = 'phone'; input.clearTouch(); renderCurrentOverlay(); },
    toggleExit: () => {
      audio.playClick();
      if (player.onFoot) {
        rebuildActiveVehicle(player.vehicleId, true);
      } else {
        parkedVehiclePos = { x: player.x, y: player.y, z: player.z, yaw: player.yaw };
        player.onFoot = true;
        player.frontSelfie = false;
        player.speed = 0;
        player.x += Math.cos(player.yaw) * 3.0;
        player.z -= Math.sin(player.yaw) * 3.0;
        player.y = world.getGroundHeight(player.x, player.z);
      }
      renderCurrentHUD();
    },
    openMansion: () => openMansion(true),
    exitRace: () => {
      audio.playClick();
      raceDirector.clear();
      mode = 'roam';
      renderCurrentHUD();
    },
    setTouch: (k, v) => { audio.unlock(); input.setTouch(k, v); },
  });
}

function renderCurrentOverlay() {
  if (overlay === 'phone') {
    renderPhoneModal(uiRoot, state, phoneTab, {
      close: () => { audio.playClick(); overlay = null; player.frontSelfie = false; renderCurrentHUD(); },
      switchTab: (tab) => { audio.playClick(); phoneTab = tab; renderCurrentOverlay(); },
      spawnVehicle: (vid) => {
        audio.playClick();
        if (!state.unlockedVehicles.includes(vid)) {
          showToast('Win this Collector Ride in the Royal Auction!');
          return;
        }
        overlay = null;
        if (raceDirector.active) raceDirector.clear();
        mode = 'roam';
        rebuildActiveVehicle(vid, true);
        showToast(`${VEHICLE_MAP[vid].name} delivered!`);
        renderCurrentHUD();
      },
      submitCheat: (code) => {
        const res = applyCheatCode(state, code);
        if (!res.ok) { showToast(res.message); return; }
        audio.playMoneyRain();
        if (res.type === 'spawn') {
          overlay = null;
          if (raceDirector.active) raceDirector.clear();
          mode = 'roam';
          rebuildActiveVehicle(res.vehicleId, true);
          showToast(res.label);
          renderCurrentHUD();
        } else if (res.type === 'money_rain') {
          triggerMoneyRain();
          saveState(state, storage);
          renderCurrentOverlay();
        } else if (res.type === 'clear_wanted') {
          wantedStars = 0;
          world.policeCar.visible = false;
          showToast(res.label);
        }
      },
      startRace,
      openAuction: () => { overlay = null; openAuction(); },
      openMansion: () => { overlay = null; openMansion(true); },
      toggleSelfieCam: () => {
        audio.playClick();
        player.frontSelfie = !player.frontSelfie;
        showToast(player.frontSelfie ? 'Selfie Front Camera ON!' : 'Chase Camera ON', 1300);
      },
      snapSelfie: () => {
        audio.playShutter();
        // Temporarily render clean frame for selfie snap
        const snap = canvas.toDataURL('image/jpeg', 0.65);
        const likes = Math.floor(25000 + Math.random() * 90000);
        state.followers += Math.floor(15000 + Math.random() * 45000);
        state.fame += 1500;
        state.posts.unshift({
          id: `post_${Date.now()}`,
          caption: `Living Trillionaire Life in ${VEHICLE_MAP[player.vehicleId]?.name || 'Royal City'}!`,
          likes,
          time: 'Just now',
          snapshot: snap,
        });
        state.posts = state.posts.slice(0, 8);
        saveState(state, storage);
        showToast(`Posted! +${likes.toLocaleString()} Likes!`);
        renderCurrentOverlay();
      },
    });
  } else if (overlay === 'races') {
    renderRaceSelectModal(uiRoot, state, {
      close: () => { audio.playClick(); overlay = null; if (mode === 'menu') renderMenu(); else renderCurrentHUD(); },
      startRace,
    });
  } else if (overlay === 'settings') {
    renderSettingsModal(uiRoot, state, {
      close: () => { audio.playClick(); overlay = null; renderCurrentHUD(); },
      setWeather: (w) => {
        audio.playClick();
        state.weather = w;
        world.applyWeather(w, renderer, getEnv);
        saveState(state, storage);
        renderCurrentOverlay();
      },
      setQuality: (q) => {
        audio.playClick();
        state.quality = q;
        applyQuality(q, world.sunLight);
        saveState(state, storage);
        renderCurrentOverlay();
      },
      toggleMute: () => {
        state.muted = !state.muted;
        audio.setMuted(state.muted);
        saveState(state, storage);
        renderCurrentOverlay();
      },
      toMenu: () => { audio.playClick(); withFade(openMenu); },
      reset: () => {
        storage.removeItem(STORAGE_KEY);
        state = createInitialState();
        saveState(state, storage);
        sheruMesh.userData.applyWardrobe(state.wardrobe);
        studioSheru.userData.applyWardrobe(state.wardrobe);
        world.applyWeather(state.weather, renderer, getEnv);
        showToast('Fresh trillionaire save created!');
        withFade(openMenu);
      },
    });
  } else if (overlay === 'race_finish' && raceFinishData) {
    renderRaceFinishModal(
      uiRoot,
      raceFinishData.race,
      raceFinishData.place,
      raceFinishData.elapsed,
      raceFinishData.prizeT,
      raceFinishData.newBest,
      {
        retry: () => startRace(raceFinishData.race.id),
        roam: () => {
          audio.playClick();
          raceDirector.clear();
          overlay = null;
          mode = 'roam';
          renderCurrentHUD();
        },
      }
    );
  }
}

// Keyboard quick actions
input.onAction('phone', () => {
  if (mode !== 'roam' && mode !== 'race') return;
  audio.playClick();
  if (overlay === 'phone') { overlay = null; player.frontSelfie = false; renderCurrentHUD(); }
  else { overlay = 'phone'; input.clearTouch(); renderCurrentOverlay(); }
});
input.onAction('moneyRain', () => { if (mode === 'roam' || mode === 'race') triggerMoneyRain(); });
input.onAction('camera', () => {
  if (mode !== 'roam' && mode !== 'race') return;
  player.frontSelfie = false;
  player.cameraMode = (player.cameraMode + 1) % 3;
});
input.onAction('exit', () => {
  if (mode !== 'roam' || overlay) return;
  audio.playClick();
  if (player.onFoot) rebuildActiveVehicle(player.vehicleId, true);
  else {
    parkedVehiclePos = { x: player.x, y: player.y, z: player.z, yaw: player.yaw };
    player.onFoot = true;
    player.speed = 0;
    player.x += Math.cos(player.yaw) * 3.0;
    player.z -= Math.sin(player.yaw) * 3.0;
    player.y = world.getGroundHeight(player.x, player.z);
  }
  renderCurrentHUD();
});
input.onAction('pause', () => {
  if (overlay) { overlay = null; if (mode === 'menu') renderMenu(); else renderCurrentHUD(); return; }
  if (mode === 'roam' || mode === 'race') { overlay = 'settings'; renderCurrentOverlay(); }
});

// Start cinematic intro!
startIntro();

// Main Fixed-Delta Animation Loop
let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Passive empire income tick every 12 seconds
  incomeTimer += dt;
  if (incomeTimer >= 12) {
    incomeTimer = 0;
    const inc = getPassiveIncomePerTick(state);
    if (inc > 0) {
      state.cashT = +(state.cashT + inc).toFixed(1);
      saveState(state, storage);
    }
  }

  if (mode === 'garage') {
    garageStudio.turntable.rotation.y += dt * 0.45;
    studioCam.position.set(0, 3.6, 10.5);
    studioCam.lookAt(0, 1.2, 0);
    renderer.render(garageStudio.scene, studioCam);
    return;
  }

  if (mode === 'auction') {
    auctionHall.pedestal.rotation.y += dt * 0.55;
    auctionHall.fox.userData.parts.headGroup.rotation.y = Math.sin(now * 0.002) * 0.25;
    auctionHall.sapua.userData.parts.headGroup.rotation.y = Math.sin(now * 0.0025 + 1) * 0.25;
    studioCam.position.set(0, 4.2, 10.8);
    studioCam.lookAt(0, 2.0, -2.2);
    renderer.render(auctionHall.scene, studioCam);
    return;
  }

  if (mode === 'mansion') {
    studioSheru.rotation.y = Math.sin(now * 0.0009) * 0.35;
    if (isVaultView) {
      studioCam.position.lerp(new THREE.Vector3(-4.2, 4.2, 4.5), dt * 5);
      studioCam.lookAt(-6.5, 1.5, -6.5);
    } else {
      studioCam.position.lerp(new THREE.Vector3(4.5, 2.08, 0.85), dt * 5);
      studioCam.lookAt(4.5, 1.56, -2.5);
    }
    renderer.render(mansionInterior.scene, studioCam);
    return;
  }

  // Main Island animations: Traffic, Mansion Gate, Rain, Ocean shimmer
  for (const t of world.traffic) {
    t.t = (t.t + t.speed * dt) % 1;
    const p = world.gpCurve.getPointAt(t.t);
    const tan = world.gpCurve.getTangentAt(t.t);
    const rx = -tan.z;
    const rz = tan.x;
    t.mesh.position.set(p.x + rx * t.laneOffset, 0, p.z + rz * t.laneOffset);
    t.mesh.rotation.y = Math.atan2(tan.x, tan.z);
  }
  const nearGate = Math.hypot(player.x, player.z + 128) < 22;
  world.gateLeft.position.x = THREE.MathUtils.lerp(world.gateLeft.position.x, nearGate ? -9.8 : -3.8, dt * 4);
  world.gateRight.position.x = THREE.MathUtils.lerp(world.gateRight.position.x, nearGate ? 9.8 : 3.8, dt * 4);
  if (world.rainSystem.visible) {
    const pos = world.rainSystem.geometry.attributes.position.array;
    for (let i = 1; i < pos.length; i += 3) {
      pos[i] -= 72 * dt;
      if (pos[i] < 0) pos[i] = 115;
    }
    world.rainSystem.geometry.attributes.position.needsUpdate = true;
  }
  world.mansionPortal.rotation.z += dt * 1.4;
  world.auctionPortal.rotation.z += dt * 1.4;

  if (mode === 'intro') {
    intro.update(dt, mainCam, sheruMesh, vehicleMesh, panthers);
    const capEl = document.getElementById('intro-cap');
    if (capEl && capEl.textContent !== intro.caption) capEl.textContent = intro.caption;
    audio.updateVehicle('off', 0, dt);
    renderer.render(world.scene, mainCam);
    return;
  }

  if (mode === 'menu') {
    const ang = now * 0.00028;
    mainCam.position.set(Math.sin(ang) * 2.2 - 0.5, 8.2, -138.8 + Math.cos(ang) * 0.8);
    mainCam.lookAt(0.2, 7.6, -146.5);
    audio.updateVehicle('off', 0, dt);
    renderer.render(world.scene, mainCam);
    return;
  }

  // Roam or Race simulation
  const frozenCountdown = raceDirector.active && raceDirector.countdown > 0;
  const spec = VEHICLE_MAP[player.vehicleId] || VEHICLE_MAP.lion_hypercar;
  const inp = overlay || frozenCountdown ? { up: false, down: false, left: false, right: false, boost: false, jump: false, climb: false, dive: false } : input.getState();

  const { collided } = stepPlayerPhysics(player, inp, spec, world, dt, !raceDirector.active);
  if (collided && mode === 'roam') {
    wantedStars = Math.min(3, wantedStars + 1);
    wantedCooldown = 14;
    showToast(`WANTED ${'★'.repeat(wantedStars)} — Police Incoming!`);
  }

  // Police Chase SUV behavior
  if (wantedStars > 0 && mode === 'roam') {
    world.policeCar.visible = true;
    const dx = player.x - world.policeCar.position.x;
    const dz = player.z - world.policeCar.position.z;
    const distP = Math.hypot(dx, dz);
    if (distP > 9) {
      const sp = 28 * dt;
      world.policeCar.position.x += (dx / distP) * sp;
      world.policeCar.position.z += (dz / distP) * sp;
      world.policeCar.position.y = world.getGroundHeight(world.policeCar.position.x, world.policeCar.position.z);
      world.policeCar.rotation.y = Math.atan2(dx, dz);
    }
    if (world.policeCar.userData.sirenLights) {
      const flash = Math.floor(now / 180) % 2 === 0;
      world.policeCar.userData.sirenLights[0].material.emissiveIntensity = flash ? 4 : 0.2;
      world.policeCar.userData.sirenLights[1].material.emissiveIntensity = flash ? 0.2 : 4;
    }
    wantedCooldown -= dt;
    if (wantedCooldown <= 0) {
      wantedStars = Math.max(0, wantedStars - 1);
      wantedCooldown = 10;
      if (wantedStars === 0) world.policeCar.visible = false;
    }
    audio.updateSiren(true, dt);
  } else {
    audio.updateSiren(false, dt);
  }

  // Race Director step
  let raceInfo = null;
  if (raceDirector.active) {
    raceInfo = raceDirector.update(dt, player);
    if (raceInfo?.justFinished && !raceDirector.claimed) {
      raceDirector.claimed = true;
      const result = recordRaceResult(state, raceDirector.race.id, raceInfo.place, raceInfo.elapsed, raceDirector.race.prizeT, false);
      saveState(state, storage);
      raceFinishData = {
        race: raceDirector.race,
        place: raceInfo.place,
        elapsed: raceInfo.elapsed,
        prizeT: result.prizeT,
        newBest: result.newBest,
      };
      overlay = 'race_finish';
      spawnMoneyRainDOM(32);
      renderCurrentOverlay();
    }
  }

  // Update player / vehicle meshes
  if (player.onFoot) {
    vehicleMesh.position.set(parkedVehiclePos.x, parkedVehiclePos.y, parkedVehiclePos.z);
    vehicleMesh.rotation.set(0, parkedVehiclePos.yaw, 0);
    applyMeshPose(sheruMesh, player, dt, inp.boost);
  } else {
    applyMeshPose(vehicleMesh, player, dt, inp.boost);
  }
  syncSheruVisibility();

  // Bodyguard panthers follow smoothly in free roam (hidden during active races!)
  panthers.forEach((pt, idx) => {
    const offX = idx === 0 ? -2.4 : 2.4;
    const tx = player.x + Math.cos(player.yaw) * offX - Math.sin(player.yaw) * 2.8;
    const tz = player.z - Math.sin(player.yaw) * offX - Math.cos(player.yaw) * 2.8;
    pt.visible = !raceDirector.active && (player.onFoot || player.category === 'car' || player.category === 'bike' || player.category === 'horse');
    if (pt.visible) {
      pt.position.x = THREE.MathUtils.lerp(pt.position.x, tx, dt * 3.5);
      pt.position.z = THREE.MathUtils.lerp(pt.position.z, tz, dt * 3.5);
      pt.position.y = world.getGroundHeight(pt.position.x, pt.position.z);
      pt.rotation.y = Math.atan2(player.x - pt.position.x, player.z - pt.position.z);
    }
  });

  // Update Engine Audio
  audio.updateVehicle(player.onFoot ? 'off' : player.category, Math.abs(player.speed) / Math.max(1, spec.topSpeed), dt, inp.boost);

  // Camera tracking + dynamic far plane for Jet Sky Corridor
  const targetFar = player.category === 'jet' ? 1400 : 950;
  if (mainCam.far !== targetFar) {
    mainCam.far = targetFar;
    mainCam.updateProjectionMatrix();
  }
  const orbit = input.getOrbit();
  updateFollowCamera(mainCam, player, dt, orbit.yaw, orbit.pitch);

  // Subtle ocean wave shimmer
  world.ocean.position.y = -1.6 + Math.sin(now * 0.0014) * 0.14;

  // Lightweight live HUD readout updates (10 Hz to avoid DOM thrash)
  if (!overlay && now - lastHudTick > 100) {
    lastHudTick = now;
    const spEl = document.getElementById('hud-speed');
    const mtEl = document.getElementById('hud-meter');
    const isAir = !player.onFoot && ['plane', 'jet', 'heli'].includes(player.category);
    const isHorse = !player.onFoot && player.category === 'horse';
    if (spEl) spEl.textContent = `${Math.round(Math.abs(player.speed) * (player.category === 'jet' ? 8.5 : player.category === 'plane' ? 4.2 : 3.2))} ${isAir ? 'KT' : 'KM/H'}`;
    if (mtEl) mtEl.style.width = `${Math.round(isHorse ? player.stamina : player.nitro)}%`;

    const cdEl = document.querySelector('.countdown-big');
    if (raceInfo && raceInfo.countdown > 0) {
      const txt = String(Math.ceil(raceInfo.countdown));
      if (cdEl) cdEl.textContent = txt;
      else {
        const el = document.createElement('div');
        el.className = 'countdown-big';
        el.textContent = txt;
        uiRoot.appendChild(el);
      }
    } else if (cdEl) {
      cdEl.remove();
    }

    const banner = document.querySelector('.race-banner');
    if (banner && raceInfo) {
      banner.children[0].textContent = `🏆 #${raceInfo.place}/${raceDirector.rivals.length + 1}`;
      banner.children[1].textContent = isAir ? `RING ${raceInfo.cpIndex + 1}/${raceInfo.totalCP}` : `LAP ${raceInfo.lap}/${raceInfo.totalLaps}`;
      banner.children[2].textContent = `⏱ ${formatTimeSec(raceInfo.elapsed)}`;
    }
    drawMinimap(document.getElementById('minimap-canvas'), player, world, raceInfo);
  }

  renderer.render(world.scene, mainCam);
}

requestAnimationFrame(loop);
