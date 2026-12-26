# Sheru Bhai: Royal Samrat Implementation Plan

> **For agentic workers:** Native execution requested immediately after user approved the design blueprint ("Okay, now create it."). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a zero-ad, offline-first, trillionaire real-time 3D Sheru Bhai open-world & 5-race game packaged as both a double-click standalone laptop HTML (`SheruBhai-RoyalSamrat.html`) and an installable Android APK (`SheruBhai-RoyalSamrat.apk`).

**Architecture:** Single Vite + Three.js (WebGL2) codebase compiled into a single-file classic IIFE `dist/index.html` with zero external runtime dependencies. Hybrid scene topology: one continuous coastal island scene (Royal Hill Mansion exterior, Marine Drive, skyline, beach, Showroom facade, Airport runway, Police Station, Grand Prix Circuit, Derby Oval, aerial race rings) plus focused 0.35s-faded sub-scenes for Mansion Interior (Gold Vault + Wardrobe), Royal Auction Hall, and 3D Garage Turntable. Android wraps the exact `dist/` bundle via `WebViewAssetLoader` (API 26–35, landscape fullscreen).

**Tech Stack:** Three.js, Vite + `vite-plugin-singlefile` (classic IIFE output), Web Audio API procedural synthesis, Node built-in test runner (`node --test`) for pure logic tests, Gradle 8.8 + OpenJDK 21 + Android SDK 35.

**Spec:** `/home/antigravity/docs/superpowers/specs/2026-12-26-sheru-bhai-royal-samrat-design.md`

## Global Constraints
- Zero ads, zero ad SDKs, zero interstitials, zero "watch ad" prompts, zero login/accounts.
- Zero external CDN scripts, fonts, or runtime network fetches (works 100% offline).
- Trillionaire start state: `$999.9T` (`₹99,99,999 CR`) cash; core rides and all 5 races unlocked immediately.
- Landscape-first responsive UI with large touch targets and keyboard/mouse controls.
- Single-file offline classic-script HTML for laptop (`file://` double-click safe) + Android 8.0+ (`minSdk 26`, WebGL2) APK.
- Procedural textures, geometry, and Web Audio synthesis only (no ripped assets or copyrighted MP3s).

## Review Focus
1. **Classic `file://` launch:** Opening `SheruBhai-RoyalSamrat.html` directly from disk must NOT emit `<script type="module">` or external asset URLs that trigger CORS blocks.
2. **Cheat code & save-state sanitization:** Invalid/unknown cheat codes, corrupted `localStorage` JSON, or negative bids must never crash or leave state NaN.
3. **Race completion edge cases:** Crossing finish on final lap increments trophy + `+$5T` exactly once; restarting or exiting mid-race cleanly resets AI timers, HUD, and camera.
4. **Auction folding & win flow:** Pressing `PASS` lets player lose a lot without crashing or losing core sandbox vehicles; `ARBAN TARBAN` wins immediately and persists unlocked collector ride/property.
5. **Camera clipping & WebGL resize:** Front selfie camera stays at a fixed clear distance ahead of Sheru Bhai's face (never inside head mesh); resizing/orientation changes keep aspect ratio and renderer size valid.

---

### Task 1: Project Scaffold, Pure Game State & Logic Tests
- **Files:** `package.json`, `vite.config.js`, `index.html`, `src/engine/state.js`, `src/engine/catalog.js`, `tests/state.test.js`
- [ ] Install `three`, `vite`, `vite-plugin-singlefile` and configure classic IIFE single-file build (`base: './'`).
- [ ] Define `catalog.js` (vehicles, collector auction lots, empire properties, wardrobe outfits/specs/headwear, cheat codes `999`/`777`/`555`/`111`/`888`/`100`/`000`, race definitions for all 5 races).
- [ ] Implement `state.js` (`createInitialState`, `loadState`, `saveState`, `applyCheatCode`, `recordRaceResult`, `buyProperty`, `formatTrillionUSD`, `formatCroresINR`, `createSafeStorage`).
- [ ] Run `node --test tests/state.test.js` verifying corrupt JSON fallback, cheat codes, race payout idempotency, and trillionaire formatting.

### Task 2: Core 3D Engine (Renderer, PBR Textures, Audio)
- **Files:** `src/engine/renderer.js`, `src/engine/textures.js`, `src/engine/audio.js`
- [ ] `renderer.js`: WebGL2 renderer with `ACESFilmicToneMapping`, soft PCF shadows, quality tiers (`high`/`medium`/`low`), procedural `PMREMGenerator` sky environment maps for metallic car/gold reflections.
- [ ] `textures.js`: 512px procedural PBR canvas textures + bump/roughness maps (asphalt + lane markings, marble veins + gold border, sand, grass/turf, water normal ripple, skyline lit-window facades, brushed gold, carbon fiber, runway markings, diamond faceted paint, red carpet).
- [ ] `audio.js`: Web Audio synthesizer unlocked on first gesture (intro desi bass drop, engine rev pitch, bike whine, hoofbeat gallop, prop hum, jet afterburner roar, heli rotor thump, auction gavel/cheer, money shimmer, lion roar, siren, UI click, mute toggle).

### Task 3: Articulated 3D Models & Hybrid World
- **Files:** `src/engine/models.js`, `src/engine/world.js`
- [ ] `models.js`: articulated `createSheruBhai()` (white lion head, mane, 3-piece suit, gold chain, swappable suits/specs/crowns/caps, cane, walking/seated poses), `createPantherGuard()`, `createFoxRival()`, `createSapuaRival()`, `createVehicle(id, paint)` for Lion Hypercar, Diamond Supercar, Diamond Crown Hypercar, Gold Bullion F1, Standard F1, Royal SUV, Police SUV, Traffic Sedan, Superbike, Classic Cruiser, articulated galloping White Stallion Horse, Propeller Stunt Plane, Fighter Jet, Emerald Royal Jet, Royal Helicopter.
- [ ] `world.js`: Coastal island terrain, animated shader ocean, Marine Drive curved boulevard, skyline towers, palm trees, streetlights, stunt ramps, Royal Hill Mansion (sliding gate, fountain, pool deck, helipad), Showroom exterior, Airport runway, Police Station, Grand Prix Circuit splines/curbs/barriers, Derby Oval track + hurdles, aerial ring generators for Plane & Jet races, weather/time controller (`sunny`, `sunset`, `rain`, `night` + rain particles + headlights).
- [ ] Focused sub-scene builders: `buildMansionInterior()` (Gold Vault + Master Bedroom Wardrobe), `buildAuctionHall()` (spotlight pedestal + Fox & Sapua seats), `buildGarageStudio()` (rotating golden showroom turntable).

### Task 4: Physics, Controls, Bodyguards, Police & Intro
- **Files:** `src/engine/physics.js`, `src/engine/input.js`, `src/engine/intro.js`
- [ ] `physics.js`: dedicated controllers for On-Foot, Car/SUV/F1 (smooth drift, nitro, pitch/roll), Bike (lean, wheelie boost), Horse (gallop rhythm, stamina, hurdle jump), Plane/Jet (bank roll, pitch, altitude limits, auto-level assist), Helicopter VTOL (auto-hover + climb/descend).
- [ ] `input.js`: unified keyboard + mouse drag orbit + dynamic mode-aware touch controls.
- [ ] `intro.js`: ~11s skippable real-time 3D camera intro (sunset jet → scissor-door hypercar & panthers → Sheru Bhai reveal + Money Rain + bass drop → live title menu with PLAY / RACES / GARAGE / AUCTION / WARDROBE).

### Task 5: 5-Race Director, Auction Engine & Clean UI Overlays
- **Files:** `src/engine/races.js`, `src/engine/auction.js`, `tests/auction.test.js`, `tests/races.test.js`, `src/ui/styles.css`, `src/ui/hud.js`, `src/ui/phone.js`, `src/ui/garage.js`, `src/ui/wardrobe.js`, `src/ui/auction_ui.js`, `src/ui/race_ui.js`, `src/ui/settings.js`, `src/main.js`
- [ ] `races.js`: all 5 races (Car 3 laps, Bike 2 laps, Horse 2 laps w/ hurdles, Prop Plane 12 sky rings, Fighter Jet 14 supersonic rings) with `3-2-1-GO!`, AI rubber-banding racers, live rank `1st/4`, timer, lap/ring HUD, finish podium & trophy payout, instant Retry / Free Roam.
- [ ] `auction.js`: live bidding vs. Fox & Sapua Bhai (`+10 TR`, `ARBAN TARBAN (ALL IN)`, `OUTBID ROAR`, `PASS/FOLD`), unlocks 3 collector rides + 4 empire properties.
- [ ] UI overlays: zero-ad clean glass/gold royal aesthetic, Golden Phone (Vehicles & Cheats, Race Hub, Bank & Empire, Selfie Camera w/ safe front offset & offline viral feed), Money Rain particle burst, Wardrobe interior switcher, Garage turntable paint studio, Settings (Weather, Quality High/Med/Low, Audio, Reset Save).
- [ ] Verify unit tests `node --test tests/*.test.js` pass.

### Task 6: Single-File Build & Automated Browser Verification
- [ ] Run `npm run build` and verify zero external URLs / module scripts inside `dist/index.html`.
- [ ] Copy to `/home/antigravity/downloads/SheruBhai-RoyalSamrat.html` and zip companion folder if helpful.
- [ ] Launch local preview server & use `browser` subagent to inspect Intro, Menu, Roam, Car/Bike/Horse/Plane/Jet races, Garage, Auction, Phone, Wardrobe, and mobile landscape touch layout — zero console errors, zero broken visuals.

### Task 7: Android APK Build via Gradle & Final Delivery
- [ ] Create `android/` Gradle project (`minSdk 26`, `targetSdk 35`, `compileSdk 35`, `buildTools 35.0.0`) embedding `dist/index.html` inside `assets/web/` served via `WebViewAssetLoader` (immersive landscape fullscreen, hardware accelerated, WebGL2 enabled, zero network permission required!).
- [ ] Generate app icon via `generate_image` (or crisp raster mipmap set) and build debug-signed APK with `gradle assembleDebug`.
- [ ] Verify APK exists, check integrity (`aapt`/`unzip`), copy to `/home/antigravity/downloads/SheruBhai-RoyalSamrat.apk`, attach as project/user artifact links if applicable, and hand over both downloads with simple install/play instructions.
