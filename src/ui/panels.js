import {
  PAINT_SWATCHES,
  PROPERTIES,
  RACES,
  VEHICLES,
  WARDROBE,
  WEATHERS,
} from '../engine/catalog.js';
import {
  formatCroresINR,
  formatTimeSec,
  formatTrillionUSD,
  getPassiveIncomePerTick,
} from '../engine/state.js';
import { SHERU_AVATAR_URI, SHERU_PORTRAIT_URI } from '../engine/portraits.js';

export function showToast(msg, ms = 2200) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export function spawnMoneyRainDOM(count = 28) {
  let layer = document.getElementById('money-overlay');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'money-overlay';
    document.body.appendChild(layer);
  }
  const icons = ['💸', '💵', '🪙', '₹', '👑'];
  for (let i = 0; i < count; i++) {
    const b = document.createElement('div');
    b.className = 'bill';
    b.textContent = icons[i % icons.length];
    b.style.left = `${Math.random() * 98}vw`;
    b.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    b.style.animationDelay = `${Math.random() * 0.45}s`;
    layer.appendChild(b);
    setTimeout(() => b.remove(), 3400);
  }
}

export function drawMinimap(canvas, player, world, raceInfo) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 0.16;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0c354c';
  ctx.fillRect(0, 0, w, h);

  // Island disc
  ctx.fillStyle = '#28522f';
  ctx.beginPath();
  ctx.arc(cx + 18 * scale, cy, 300 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Grand Prix loop
  ctx.strokeStyle = '#9aa1aa';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const pts = world.gpCurve.getPoints(48);
  pts.forEach((p, idx) => {
    const px = cx + p.x * scale;
    const py = cy + p.z * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();

  // Derby oval
  ctx.strokeStyle = '#b98952';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const dpts = world.derbyCurve.getPoints(28);
  dpts.forEach((p, idx) => {
    const px = cx + p.x * scale;
    const py = cy + p.z * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();

  // Airport runway
  ctx.fillStyle = '#3c4048';
  ctx.fillRect(cx - 125 * scale, cy + 178 * scale, 240 * scale, 14 * scale);

  // Royal Hill Mansion gold dot
  ctx.fillStyle = '#f0c14b';
  ctx.beginPath();
  ctx.arc(cx, cy - 165 * scale, 4, 0, Math.PI * 2);
  ctx.fill();

  // Active Race next target beacon
  if (raceInfo?.nextTarget) {
    ctx.fillStyle = '#35e0ff';
    ctx.beginPath();
    ctx.arc(cx + raceInfo.nextTarget.x * scale, cy + raceInfo.nextTarget.z * scale, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Police dot if visible
  if (world.policeCar.visible) {
    ctx.fillStyle = '#ff3847';
    ctx.beginPath();
    ctx.arc(cx + world.policeCar.position.x * scale, cy + world.policeCar.position.z * scale, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player arrow
  const px = cx + player.x * scale;
  const py = cy + player.z * scale;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-player.yaw + Math.PI);
  ctx.fillStyle = '#ffe185';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderIntroUI(root, caption, onSkip) {
  root.innerHTML = `
    <button class="btn-gold-sm intro-skip" id="btn-skip-intro">SKIP INTRO ▶</button>
    <div class="intro-bar">
      <div class="intro-caption" id="intro-cap">${caption}</div>
    </div>
  `;
  root.querySelector('#btn-skip-intro').onclick = onSkip;
}

export function renderMenuUI(root, state, handlers) {
  root.innerHTML = `
    <div class="menu-overlay" style="background:linear-gradient(90deg,rgba(8,7,5,0.72) 0%,rgba(8,7,5,0.12) 55%,rgba(8,7,5,0.55) 100%);">
      <div class="brand-logo">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:8px;">
          <img src="${SHERU_PORTRAIT_URI}" alt="Sheru Bhai" style="width:76px;height:76px;border-radius:18px;border:2.5px solid #f0c14b;box-shadow:0 8px 24px rgba(0,0,0,0.65);object-fit:cover;object-position:top;" />
          <div>
            <h1 class="brand-title">SHERU BHAI</h1>
            <div class="brand-sub">ROYAL SAMRAT 3D</div>
          </div>
        </div>
        <div class="wealth-pill">
          <span>💰 ${formatTrillionUSD(state.cashT)}</span>
          <span>•</span>
          <span>${formatCroresINR(state.cashT)}</span>
          <span>•</span>
          <span style="color:#5df29a;">ZERO ADS</span>
        </div>
        <div style="margin-top:8px;font-size:12px;font-weight:800;letter-spacing:0.12em;color:var(--gold-bright);text-shadow:0 2px 8px rgba(0,0,0,0.85);">CREATED BY SAI LIKHIT</div>
      </div>

      <div class="menu-actions-right">
        <button class="btn-gold menu-play-btn" id="menu-play">▶ PLAY</button>
        <div class="menu-grid">
          <button class="btn-dark" id="menu-races">🏁 RACES (5)</button>
          <button class="btn-dark" id="menu-garage">🏎 GARAGE</button>
          <button class="btn-dark" id="menu-auction">👑 AUCTION</button>
          <button class="btn-dark" id="menu-wardrobe">🧥 WARDROBE</button>
        </div>
        <button class="btn-gold-sm" id="menu-replay-intro">🎬 Replay Intro</button>
      </div>
    </div>
  `;
  root.querySelector('#menu-play').onclick = handlers.play;
  root.querySelector('#menu-races').onclick = handlers.races;
  root.querySelector('#menu-garage').onclick = handlers.garage;
  root.querySelector('#menu-auction').onclick = handlers.auction;
  root.querySelector('#menu-wardrobe').onclick = handlers.wardrobe;
  root.querySelector('#menu-replay-intro').onclick = handlers.intro;
}

export function renderHUD(root, state, player, wantedStars, raceData, handlers) {
  const isAir = !player.onFoot && (player.category === 'plane' || player.category === 'jet' || player.category === 'heli');
  const isHorse = !player.onFoot && player.category === 'horse';
  const speedKmh = Math.round(Math.abs(player.speed) * (player.category === 'jet' ? 8.5 : player.category === 'plane' ? 4.2 : 3.2));
  const meterLabel = isHorse ? 'STAMINA' : 'NITRO';
  const meterPct = Math.round(isHorse ? player.stamina : player.nitro);
  const starsHtml = wantedStars > 0 ? `<span class="wanted-stars">${'★'.repeat(wantedStars)}</span>` : '';

  const raceBanner = raceData?.active
    ? `<div class="race-banner">
         <span>🏆 #${raceData.place}/${raceData.totalRacers}</span>
         <span>${raceData.isAir ? `RING ${raceData.cpIndex + 1}/${raceData.totalCP}` : `LAP ${raceData.lap}/${raceData.totalLaps}`}</span>
         <span>⏱ ${formatTimeSec(raceData.elapsed)}</span>
         <button class="btn-danger" id="hud-exit-race">EXIT</button>
       </div>`
    : '';

  const countdownHtml = raceData?.countdown > 0
    ? `<div class="countdown-big">${Math.ceil(raceData.countdown)}</div>`
    : '';

  root.innerHTML = `
    <div class="hud-top-left">
      <canvas id="minimap-canvas" width="128" height="128"></canvas>
      ${starsHtml ? `<div class="hud-pill">${starsHtml}</div>` : ''}
    </div>

    ${raceBanner}
    ${countdownHtml}

    <div class="hud-top-right">
      <div class="hud-pill">💰 ${formatTrillionUSD(state.cashT)}</div>
      <div class="hud-pill">🏆 ${state.trophies}</div>
      <button class="btn-gold-sm" id="hud-weather">${state.weather.toUpperCase()}</button>
      <button class="btn-gold-sm" id="hud-cam">CAM</button>
      <button class="btn-gold-sm" id="hud-pause">⏸</button>
    </div>

    <div class="speed-box">
      <span id="hud-speed">${speedKmh} ${isAir ? 'KT' : 'KM/H'}</span>
      <span>${meterLabel}</span>
      <div class="meter-bar"><div class="meter-fill" id="hud-meter" style="width:${meterPct}%"></div></div>
    </div>

    <div class="hud-bottom-left">
      <button class="ctrl-btn" data-touch="left">◀<small>LEFT</small></button>
      <button class="ctrl-btn" data-touch="right">▶<small>RIGHT</small></button>
      ${isAir ? `<button class="ctrl-btn" data-touch="climb">▲<small>UP</small></button><button class="ctrl-btn" data-touch="dive">▼<small>DOWN</small></button>` : ''}
    </div>

    <div class="hud-bottom-right">
      <div class="quick-row">
        <button class="ctrl-btn rain" id="hud-rain" title="Money Rain">🦁<small>RAIN</small></button>
        <button class="ctrl-btn" id="hud-phone" title="Royal Phone">📱<small>PHONE</small></button>
        <button class="ctrl-btn" id="hud-exit" title="Enter/Exit">🚪<small>${player.onFoot ? 'RIDE' : 'EXIT'}</small></button>
        ${player.onFoot ? `<button class="ctrl-btn" id="hud-mansion">🏛<small>VAULT</small></button>` : ''}
      </div>
      <div class="pedal-row">
        ${isHorse ? `<button class="ctrl-btn" data-touch="jump">⤴<small>JUMP</small></button>` : ''}
        <button class="ctrl-btn boost" data-touch="boost">⚡<small>${isHorse ? 'GALLOP' : 'NITRO'}</small></button>
        <button class="ctrl-btn" data-touch="down">⬇<small>${player.onFoot ? 'BACK' : 'BRAKE'}</small></button>
        <button class="ctrl-btn gas" data-touch="up">⬆<small>${player.onFoot ? 'RUN' : 'GAS'}</small></button>
      </div>
    </div>

    <div class="key-hint">WASD/Arrows · Shift/Space Boost/Jump · Q/E Altitude · F Exit · P Phone · M Money Rain · C Cam</div>
  `;

  root.querySelector('#hud-weather').onclick = handlers.cycleWeather;
  root.querySelector('#hud-cam').onclick = handlers.cycleCam;
  root.querySelector('#hud-pause').onclick = handlers.openSettings;
  root.querySelector('#hud-rain').onclick = handlers.moneyRain;
  root.querySelector('#hud-phone').onclick = handlers.openPhone;
  root.querySelector('#hud-exit').onclick = handlers.toggleExit;
  const mansionBtn = root.querySelector('#hud-mansion');
  if (mansionBtn) mansionBtn.onclick = handlers.openMansion;
  const exitRaceBtn = root.querySelector('#hud-exit-race');
  if (exitRaceBtn) exitRaceBtn.onclick = handlers.exitRace;

  root.querySelectorAll('[data-touch]').forEach((btn) => {
    const k = btn.dataset.touch;
    const down = (e) => { e.preventDefault(); btn.classList.add('active'); handlers.setTouch(k, true); };
    const up = (e) => { e.preventDefault(); btn.classList.remove('active'); handlers.setTouch(k, false); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
  });
}

export function renderPhoneModal(root, state, activeTab, handlers) {
  let body = '';
  if (activeTab === 'vehicles') {
    body = `
      <div class="cheat-row">
        <input class="cheat-input" id="cheat-code-input" maxlength="3" placeholder="Code: 999" inputmode="numeric" />
        <button class="btn-gold-sm" id="cheat-submit">CALL</button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">Codes: 999 F1 · 888 Diamond · 777 Jet · 666 Prop · 555 Horse · 333 Heli · 111 Bike · 100 Rain · 000 Clear</div>
      <div class="item-grid">
        ${VEHICLES.map((v) => {
          const unlocked = state.unlockedVehicles.includes(v.id);
          return `<button class="item-tile ${unlocked ? '' : 'locked'}" data-spawn="${v.id}">
            <strong>${unlocked ? v.name : `🔒 ${v.name}`}</strong>
            <span>${v.tag}${v.code ? ` • #${v.code}` : ''}</span>
          </button>`;
        }).join('')}
      </div>
    `;
  } else if (activeTab === 'races') {
    body = `
      <div class="item-grid" style="grid-template-columns:1fr;">
        ${RACES.map((r) => {
          const best = state.bestTimes[r.id];
          return `<button class="item-tile" data-race="${r.id}">
            <strong>🏁 ${r.name} (+$${r.prizeT}T)</strong>
            <span>${r.desc}${best ? ` • Best: ${formatTimeSec(best)}` : ''}</span>
          </button>`;
        }).join('')}
      </div>
    `;
  } else if (activeTab === 'bank') {
    const income = getPassiveIncomePerTick(state);
    body = `
      <div class="bank-card" style="display:flex;align-items:center;gap:12px;">
        <img src="${SHERU_PORTRAIT_URI}" alt="Sheru Bhai" style="width:78px;height:78px;border-radius:14px;border:2px solid #f0c14b;object-fit:cover;object-position:center top;flex-shrink:0;" />
        <div>
          <div style="font-size:10px;letter-spacing:0.12em;color:var(--muted);">SHERU BHAI BLACK CARD</div>
          <div class="bank-big" style="font-size:25px;">${formatTrillionUSD(state.cashT)}</div>
          <div style="font-size:12px;color:var(--gold-bright);">${formatCroresINR(state.cashT)}</div>
          <div style="font-size:11px;color:#62f09a;margin-top:3px;">Passive: +$${income.toFixed(1)}T / cycle</div>
        </div>
      </div>
      <div style="margin-bottom:10px;display:flex;gap:8px;">
        <button class="btn-gold-sm" style="flex:1;" id="phone-open-auction">👑 Live Royal Auction</button>
        <button class="btn-gold-sm" style="flex:1;" id="phone-open-vault">🏛 Gold Vault</button>
      </div>
      <div class="item-grid" style="grid-template-columns:1fr;">
        ${PROPERTIES.map((p) => {
          const own = state.ownedProperties.includes(p.id);
          return `<div class="item-tile">
            <strong>${own ? '✅' : '🔒'} ${p.name}</strong>
            <span>${p.desc} • +$${p.incomePerTick}T/cycle</span>
          </div>`;
        }).join('')}
      </div>
    `;
  } else {
    body = `
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <button class="btn-gold" style="flex:1;padding:10px;" id="phone-snap">📸 SNAP SELFIE</button>
        <button class="btn-gold-sm" id="phone-toggle-selfie">🔄 Cam</button>
      </div>
      <div style="font-size:12px;color:var(--gold-bright);margin-bottom:8px;">Followers: ${state.followers.toLocaleString()} • Fame: ${state.fame.toLocaleString()}</div>
      ${state.posts.map((p) => `
        <div class="post-card">
          <img src="${p.snapshot || SHERU_AVATAR_URI}" alt="Sheru Bhai" />
          <div>
            <div style="font-size:12px;font-weight:700;">${p.caption}</div>
            <div style="font-size:11px;color:var(--gold-bright);">❤️ ${p.likes.toLocaleString()} • ${p.time}</div>
          </div>
        </div>
      `).join('')}
    `;
  }

  root.innerHTML = `
    <div class="modal-backdrop" id="modal-bg">
      <div class="phone-frame">
        <div class="panel-header">
          <h3 class="panel-title">📱 ROYAL PHONE</h3>
          <button class="btn-gold-sm" id="phone-close">✕</button>
        </div>
        <div class="tab-bar">
          <button class="tab-btn ${activeTab === 'vehicles' ? 'active' : ''}" data-tab="vehicles">Rides</button>
          <button class="tab-btn ${activeTab === 'races' ? 'active' : ''}" data-tab="races">Races</button>
          <button class="tab-btn ${activeTab === 'bank' ? 'active' : ''}" data-tab="bank">Bank</button>
          <button class="tab-btn ${activeTab === 'selfie' ? 'active' : ''}" data-tab="selfie">Selfie</button>
        </div>
        ${body}
      </div>
    </div>
  `;

  root.querySelector('#phone-close').onclick = handlers.close;
  root.querySelector('#modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') handlers.close(); };
  root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => handlers.switchTab(b.dataset.tab); });
  root.querySelectorAll('[data-spawn]').forEach((b) => { b.onclick = () => handlers.spawnVehicle(b.dataset.spawn); });
  root.querySelectorAll('[data-race]').forEach((b) => { b.onclick = () => handlers.startRace(b.dataset.race); });

  const cheatBtn = root.querySelector('#cheat-submit');
  const cheatInput = root.querySelector('#cheat-code-input');
  if (cheatBtn && cheatInput) {
    cheatBtn.onclick = () => handlers.submitCheat(cheatInput.value);
    cheatInput.onkeydown = (e) => { if (e.key === 'Enter') handlers.submitCheat(cheatInput.value); };
  }
  const aucBtn = root.querySelector('#phone-open-auction');
  if (aucBtn) aucBtn.onclick = handlers.openAuction;
  const vaultBtn = root.querySelector('#phone-open-vault');
  if (vaultBtn) vaultBtn.onclick = handlers.openMansion;
  const snapBtn = root.querySelector('#phone-snap');
  if (snapBtn) snapBtn.onclick = handlers.snapSelfie;
  const togBtn = root.querySelector('#phone-toggle-selfie');
  if (togBtn) togBtn.onclick = handlers.toggleSelfieCam;
}

export function renderGarageUI(root, state, selectedId, handlers) {
  const v = VEHICLES.find((x) => x.id === selectedId) || VEHICLES[0];
  const unlocked = state.unlockedVehicles.includes(v.id);
  const paintId = state.vehiclePaints[v.id] || v.defaultPaint;

  root.innerHTML = `
    <div style="position:absolute;top:16px;left:18px;right:18px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;">
      <div class="hud-pill">🏎 ROYAL GARAGE • ${v.name}</div>
      <button class="btn-gold-sm" id="garage-back">← Back</button>
    </div>
    <div class="studio-bar">
      <div class="swatch-row">
        <span style="font-size:12px;font-weight:800;color:var(--gold-bright);">PAINT:</span>
        ${PAINT_SWATCHES.map((sw) => `
          <button class="swatch-dot ${paintId === sw.id ? 'active' : ''}" data-paint="${sw.id}" title="${sw.label}" style="background:#${sw.primary.toString(16).padStart(6, '0')}"></button>
        `).join('')}
        <button class="btn-gold" style="margin-left:auto;padding:9px 20px;font-size:14px;" id="garage-drive">
          ${unlocked ? 'DRIVE NOW ▶' : 'WIN IN AUCTION 👑'}
        </button>
      </div>
      <div class="garage-scroll" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;">
        ${VEHICLES.map((item) => `
          <button class="btn-gold-sm" style="white-space:nowrap;${item.id === v.id ? 'background:var(--gold);color:#161002;' : ''}" data-vid="${item.id}">
            ${state.unlockedVehicles.includes(item.id) ? '' : '🔒 '}${item.name}
          </button>
        `).join('')}
      </div>
    </div>
  `;
  root.querySelector('#garage-back').onclick = handlers.back;
  root.querySelector('#garage-drive').onclick = () => (unlocked ? handlers.drive(v.id) : handlers.openAuction());
  root.querySelectorAll('[data-vid]').forEach((b) => { b.onclick = () => handlers.select(b.dataset.vid); });
  root.querySelectorAll('[data-paint]').forEach((b) => { b.onclick = () => handlers.setPaint(v.id, b.dataset.paint); });
}

export function renderAuctionUI(root, snap, handlers) {
  const stamp = snap.status === 'won'
    ? `<div style="display:inline-block;margin-top:6px;padding:3px 12px;border-radius:8px;background:#2ecc71;color:#081f12;font-weight:900;font-size:13px;letter-spacing:0.08em;">✅ SOLD TO SHERU BHAI!</div>`
    : snap.status === 'lost'
      ? `<div style="display:inline-block;margin-top:6px;padding:3px 12px;border-radius:8px;background:#e53945;color:#fff;font-weight:900;font-size:13px;letter-spacing:0.08em;">PASSED — SAPUA WINS</div>`
      : '';
  root.innerHTML = `
    <div class="auction-top">
      <div style="font-size:11px;letter-spacing:0.16em;color:var(--gold);">ROYAL AUCTION • LOT #${snap.lotNumber}/${snap.totalLots}</div>
      <div style="font-size:20px;font-weight:900;">${snap.lot.title}</div>
      <div style="font-size:15px;font-weight:800;color:var(--gold-bright);">BID: $${snap.currentBid}T • Leading: ${snap.highBidder}</div>
      ${stamp}
    </div>
    <button class="btn-gold-sm" style="position:absolute;top:16px;right:18px;" id="auc-exit">← Exit</button>
    <div class="auction-dialogue">${snap.dialogue}</div>
    <div class="auction-btns">
      ${snap.status === 'bidding' ? `
        <button class="btn-dark" id="auc-raise">+$10T RAISE</button>
        <button class="btn-gold" id="auc-allin">🔥 ARBAN TARBAN (ALL IN)</button>
        <button class="btn-gold-sm" id="auc-roar" style="padding:12px 18px;font-size:14px;">🦁 OUTBID ROAR</button>
        <button class="btn-danger" id="auc-pass" style="padding:12px 18px;">PASS / FOLD</button>
      ` : `
        <button class="btn-gold" id="auc-next">NEXT LOT ▶</button>
        <button class="btn-dark" id="auc-retry">RETRY LOT</button>
      `}
    </div>
  `;
  root.querySelector('#auc-exit').onclick = handlers.exit;
  const rBtn = root.querySelector('#auc-raise');
  if (rBtn) rBtn.onclick = handlers.raise;
  const aBtn = root.querySelector('#auc-allin');
  if (aBtn) aBtn.onclick = handlers.allIn;
  const roBtn = root.querySelector('#auc-roar');
  if (roBtn) roBtn.onclick = handlers.roar;
  const pBtn = root.querySelector('#auc-pass');
  if (pBtn) pBtn.onclick = handlers.pass;
  const nBtn = root.querySelector('#auc-next');
  if (nBtn) nBtn.onclick = handlers.next;
  const reBtn = root.querySelector('#auc-retry');
  if (reBtn) reBtn.onclick = handlers.retry;
}

export function renderWardrobeUI(root, state, isVaultView, handlers) {
  const bottomBar = isVaultView
    ? `<div class="studio-bar" style="flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;">
         <div>
           <div style="font-size:11px;letter-spacing:0.14em;color:var(--gold);">SHERU BHAI BULLION RESERVE</div>
           <div style="font-size:22px;font-weight:900;color:var(--gold-bright);">${formatTrillionUSD(state.cashT)} • ${formatCroresINR(state.cashT)}</div>
           <div style="font-size:12px;color:#62f09a;">Properties Owned: ${state.ownedProperties.length}/${PROPERTIES.length} • Passive: +$${getPassiveIncomePerTick(state).toFixed(1)}T/cycle</div>
         </div>
         <button class="btn-gold" id="wb-rain">🦁 MAKE IT RAIN</button>
       </div>`
    : `<div class="studio-bar">
         <div class="swatch-row">
           <span style="font-size:11px;font-weight:800;color:var(--gold-bright);">SUIT:</span>
           ${WARDROBE.suits.map((s) => `<button class="btn-gold-sm" style="${state.wardrobe.suit === s.id ? 'background:var(--gold);color:#161002;' : ''}" data-suit="${s.id}">${s.label}</button>`).join('')}
         </div>
         <div class="swatch-row">
           <span style="font-size:11px;font-weight:800;color:var(--gold-bright);">SPECS:</span>
           ${WARDROBE.specs.map((s) => `<button class="btn-gold-sm" style="${state.wardrobe.specs === s.id ? 'background:var(--gold);color:#161002;' : ''}" data-specs="${s.id}">${s.label}</button>`).join('')}
           <span style="font-size:11px;font-weight:800;color:var(--gold-bright);margin-left:8px;">CROWN:</span>
           ${WARDROBE.headwear.map((s) => `<button class="btn-gold-sm" style="${state.wardrobe.headwear === s.id ? 'background:var(--gold);color:#161002;' : ''}" data-hw="${s.id}">${s.label}</button>`).join('')}
         </div>
       </div>`;

  root.innerHTML = `
    <div style="position:absolute;top:16px;left:18px;right:18px;display:flex;justify-content:space-between;pointer-events:none;">
      <div class="hud-pill">${isVaultView ? `🏛 GOLD VAULT • ${formatTrillionUSD(state.cashT)}` : '🧥 MASTER WARDROBE'}</div>
      <div style="display:flex;gap:8px;">
        <button class="btn-gold-sm" id="wb-toggle">${isVaultView ? '🧥 Wardrobe' : '🏛 Gold Vault'}</button>
        <button class="btn-gold-sm" id="wb-exit">← Back</button>
      </div>
    </div>
    ${bottomBar}
  `;
  root.querySelector('#wb-exit').onclick = handlers.back;
  root.querySelector('#wb-toggle').onclick = handlers.toggleView;
  const rainBtn = root.querySelector('#wb-rain');
  if (rainBtn && handlers.moneyRain) rainBtn.onclick = handlers.moneyRain;
  root.querySelectorAll('[data-suit]').forEach((b) => { b.onclick = () => handlers.setSuit(b.dataset.suit); });
  root.querySelectorAll('[data-specs]').forEach((b) => { b.onclick = () => handlers.setSpecs(b.dataset.specs); });
  root.querySelectorAll('[data-hw]').forEach((b) => { b.onclick = () => handlers.setHeadwear(b.dataset.hw); });
}

export function renderRaceSelectModal(root, state, handlers) {
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-bg">
      <div class="panel-card">
        <div class="panel-header">
          <h3 class="panel-title">🏁 CHOOSE YOUR RACE (ALL 5 OPEN)</h3>
          <button class="btn-gold-sm" id="rs-close">✕</button>
        </div>
        <div class="item-grid" style="grid-template-columns:1fr;">
          ${RACES.map((r) => {
            const best = state.bestTimes[r.id];
            return `<button class="item-tile" data-start-race="${r.id}">
              <strong>${r.name} — Win +$${r.prizeT}T &amp; 🏆</strong>
              <span>${r.desc}${best ? ` • Best: ${formatTimeSec(best)}` : ''}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
  root.querySelector('#rs-close').onclick = handlers.close;
  root.querySelector('#modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') handlers.close(); };
  root.querySelectorAll('[data-start-race]').forEach((b) => { b.onclick = () => handlers.startRace(b.dataset.startRace); });
}

export function renderRaceFinishModal(root, race, place, elapsed, prizeT, newBest, handlers) {
  root.innerHTML = `
    <div class="modal-backdrop">
      <div class="panel-card" style="text-align:center;max-width:440px;">
        <div style="font-size:48px;">${place === 1 ? '🏆' : '🎉'}</div>
        <h2 class="panel-title" style="font-size:26px;">${place === 1 ? 'CHAMPION — 1ST PLACE!' : `FINISHED #${place}`}</h2>
        <div style="margin:10px 0;font-size:15px;color:var(--gold-bright);">
          ${race.name} • ${formatTimeSec(elapsed)} ${newBest ? '(NEW BEST!)' : ''}
        </div>
        <div style="font-size:18px;font-weight:900;color:#62f09a;margin-bottom:16px;">+$${prizeT}T Earned!</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn-gold" id="rf-retry">RACE AGAIN</button>
          <button class="btn-dark" id="rf-roam">FREE ROAM</button>
        </div>
      </div>
    </div>
  `;
  root.querySelector('#rf-retry').onclick = handlers.retry;
  root.querySelector('#rf-roam').onclick = handlers.roam;
}

export function renderSettingsModal(root, state, handlers) {
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-bg">
      <div class="panel-card" style="max-width:420px;">
        <div class="panel-header">
          <h3 class="panel-title">⏸ PAUSE &amp; SETTINGS (ZERO ADS)</h3>
          <button class="btn-gold-sm" id="set-close">✕</button>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">WEATHER &amp; TIME</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${WEATHERS.map((w) => `<button class="btn-gold-sm" style="${state.weather === w.id ? 'background:var(--gold);color:#161002;' : ''}" data-weather="${w.id}">${w.label}</button>`).join('')}
          </div>
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:12px;color:var(--muted);margin-bottom:6px;">3D GRAPHICS QUALITY</div>
          <div style="display:flex;gap:6px;">
            ${['high', 'medium', 'low'].map((q) => `<button class="btn-gold-sm" style="${state.quality === q ? 'background:var(--gold);color:#161002;' : ''}" data-quality="${q}">${q.toUpperCase()}</button>`).join('')}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
          <button class="btn-gold-sm" id="set-mute">${state.muted ? '🔇 Unmute Audio' : '🔊 Mute Audio'}</button>
          <button class="btn-gold-sm" id="set-menu">🏠 Main Menu</button>
          <button class="btn-danger" id="set-reset">Reset Save</button>
        </div>
      </div>
    </div>
  `;
  root.querySelector('#set-close').onclick = handlers.close;
  root.querySelector('#modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') handlers.close(); };
  root.querySelectorAll('[data-weather]').forEach((b) => { b.onclick = () => handlers.setWeather(b.dataset.weather); });
  root.querySelectorAll('[data-quality]').forEach((b) => { b.onclick = () => handlers.setQuality(b.dataset.quality); });
  root.querySelector('#set-mute').onclick = handlers.toggleMute;
  root.querySelector('#set-menu').onclick = handlers.toMenu;
  root.querySelector('#set-reset').onclick = handlers.reset;
}
