import * as THREE from 'three';
import { RACE_MAP } from './catalog.js';
import { buildAirRingPositions, buildDerbyOvalCurve, buildGrandPrixCurve } from './world.js';
import { createVehicle } from './models.js';

export function computePlace(playerProgress, rivalProgressList) {
  let place = 1;
  for (const r of rivalProgressList) {
    if (r > playerProgress) place += 1;
  }
  return place;
}

export class RaceDirector {
  constructor(scene, textures, audio) {
    this.scene = scene;
    this.textures = textures;
    this.audio = audio;
    this.active = false;
    this.race = null;
    this.countdown = 0;
    this.lastBeep = 4;
    this.elapsed = 0;
    this.finished = false;
    this.claimed = false;
    this.place = 1;
    this.lap = 1;
    this.cpIndex = 0;
    this.checkpoints = [];
    this.playerProgress = 0;
    this.rivals = [];
    this.visualGroup = new THREE.Group();
    this.scene.add(this.visualGroup);
    this.markerRing = null;
    this.hurdles = [];
  }

  start(raceId, chosenVehicleId = null) {
    this.clear();
    const race = RACE_MAP[raceId];
    if (!race) return null;
    this.race = race;
    this.active = true;
    this.finished = false;
    this.claimed = false;
    this.countdown = 3.2;
    this.lastBeep = 4;
    this.elapsed = 0;
    this.lap = 1;
    this.cpIndex = 0;
    this.place = 1;
    this.playerProgress = 0;

    const vehicleId = chosenVehicleId || race.vehicleId;
    const isAir = race.category === 'plane' || race.category === 'jet';

    if (isAir) {
      const pts = buildAirRingPositions(race.category);
      this.checkpoints = pts;
      const ringRadius = race.category === 'jet' ? 14 : 11;
      const color = race.category === 'jet' ? 0x35e0ff : 0xf5c542;
      pts.forEach((pt, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadius, 0.9, 10, 28),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: idx === 0 ? 0.95 : 0.45 })
        );
        ring.position.copy(pt);
        const next = pts[(idx + 1) % pts.length];
        ring.lookAt(next);
        ring.userData.isRing = true;
        this.visualGroup.add(ring);
      });
      this.markerRing = this.visualGroup.children[0];
    } else {
      const curve = race.category === 'horse' ? buildDerbyOvalCurve() : buildGrandPrixCurve();
      const count = race.category === 'horse' ? 12 : 14;
      const pts = [];
      for (let i = 0; i < count; i++) {
        pts.push(curve.getPointAt(i / count));
      }
      this.checkpoints = pts;

      // Active floating beacon ring
      const beam = new THREE.Mesh(
        new THREE.TorusGeometry(race.category === 'horse' ? 6.5 : 8.5, 0.5, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xffcf48, transparent: true, opacity: 0.9 })
      );
      beam.rotation.x = Math.PI / 2;
      beam.position.set(pts[0].x, 1.4, pts[0].z);
      this.markerRing = beam;
      this.visualGroup.add(beam);

      // Jump hurdles for Royal Derby Horse Race!
      if (race.category === 'horse') {
        const hurdleMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ed, roughness: 0.4 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9a83a, metalness: 0.85, roughness: 0.2 });
        [0.16, 0.42, 0.68, 0.88].forEach((u) => {
          const p = curve.getPointAt(u);
          const tan = curve.getTangentAt(u);
          const h = new THREE.Group();
          h.position.set(p.x, 0.7, p.z);
          h.rotation.y = Math.atan2(tan.x, tan.z);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.0, 0.35), hurdleMat);
          const top = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 0.45), trimMat);
          top.position.y = 0.5;
          h.add(rail, top);
          this.visualGroup.add(h);
          this.hurdles.push({ x: p.x, z: p.z, r: 3.2 });
        });
      }
    }

    // Spawn AI rivals spaced cleanly beside starting point
    const startPt = this.checkpoints[0];
    const nextPt = this.checkpoints[1];
    const startYaw = Math.atan2(nextPt.x - startPt.x, nextPt.z - startPt.z);
    const rivalColors = ['crimson', 'sapphire', 'emerald', 'obsidian'];
    for (let i = 0; i < race.rivals; i++) {
      const m = createVehicle(race.vehicleId, rivalColors[i % rivalColors.length], this.textures);
      this.visualGroup.add(m);
      this.rivals.push({
        mesh: m,
        cpFloat: 0.015 * (i + 1),
        baseSpeed: isAir ? 0.22 + i * 0.02 : race.category === 'horse' ? 0.42 + i * 0.04 : 0.46 + i * 0.045,
        offset: (i - (race.rivals - 1) / 2) * (isAir ? 9 : 4.2),
        animPhase: i * 1.3,
      });
    }

    // Compute clean spawn transform slightly behind CP 0 facing CP 1
    const backDist = isAir ? 26 : 12;
    const spawn = {
      x: startPt.x - Math.sin(startYaw) * backDist,
      y: isAir ? Math.max(24, startPt.y - 2) : 0,
      z: startPt.z - Math.cos(startYaw) * backDist,
      yaw: startYaw,
      vehicleId,
    };
    return spawn;
  }

  clear() {
    while (this.visualGroup.children.length) {
      this.visualGroup.remove(this.visualGroup.children[0]);
    }
    this.rivals = [];
    this.checkpoints = [];
    this.hurdles = [];
    this.markerRing = null;
    this.active = false;
    this.race = null;
    this.finished = false;
    this.claimed = false;
  }

  update(dt, playerState) {
    if (!this.active || !this.race) return null;
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt);
      const step = Math.ceil(this.countdown);
      if (step < this.lastBeep && step >= 1) {
        this.lastBeep = step;
        this.audio.playCountdown(false);
      } else if (this.countdown === 0 && this.lastBeep > 0) {
        this.lastBeep = 0;
        this.audio.playCountdown(true);
      }
      // Keep rivals parked neatly at start line
      this._positionRivals(dt, true);
      return {
        countdown: this.countdown,
        finished: false,
        place: this.place,
        lap: this.lap,
        totalLaps: this.race.laps,
        cpIndex: this.cpIndex,
        totalCP: this.checkpoints.length,
        elapsed: 0,
        nextTarget: this.checkpoints[0],
      };
    }

    if (this.finished) {
      return { countdown: 0, finished: true, place: this.place, elapsed: this.elapsed };
    }

    this.elapsed += dt;
    const totalCP = this.checkpoints.length;
    const targetCP = this.checkpoints[this.cpIndex];
    const isAir = this.race.category === 'plane' || this.race.category === 'jet';

    const dist = isAir
      ? Math.hypot(playerState.x - targetCP.x, playerState.y - targetCP.y, playerState.z - targetCP.z)
      : Math.hypot(playerState.x - targetCP.x, playerState.z - targetCP.z);

    const passRadius = this.race.category === 'jet' ? 22 : this.race.category === 'plane' ? 18 : 13.5;
    if (dist < passRadius) {
      this.audio.playCheckpoint();
      this.cpIndex += 1;
      if (this.cpIndex >= totalCP) {
        this.cpIndex = 0;
        if (this.lap >= this.race.laps) {
          this.finished = true;
          this.playerProgress = this.race.laps * totalCP + 1;
          this.place = computePlace(
            this.playerProgress,
            this.rivals.map((r) => r.cpFloat)
          );
          this.audio.playWinFanfare();
          return { countdown: 0, finished: true, justFinished: true, place: this.place, elapsed: this.elapsed };
        }
        this.lap += 1;
      }
    }

    // Check horse hurdle collision (must jump cleanly!)
    if (this.race.category === 'horse' && playerState.y < 1.1) {
      for (const h of this.hurdles) {
        if (Math.hypot(playerState.x - h.x, playerState.z - h.z) < h.r) {
          playerState.speed *= 0.72;
        }
      }
    }

    // Highlight active checkpoint ring
    if (isAir) {
      this.visualGroup.children.forEach((child, idx) => {
        if (child.userData?.isRing && child.material) {
          child.material.opacity = idx === this.cpIndex ? 0.98 : 0.25;
        }
      });
    } else if (this.markerRing) {
      const next = this.checkpoints[this.cpIndex];
      this.markerRing.position.set(next.x, 1.4 + Math.sin(this.elapsed * 4) * 0.45, next.z);
    }

    // Update AI rivals smoothly around checkpoints with subtle rubber-banding
    this._positionRivals(dt, false);

    this.playerProgress = (this.lap - 1) * totalCP + this.cpIndex + (1 - Math.min(1, dist / 90));
    this.place = computePlace(
      this.playerProgress,
      this.rivals.map((r) => r.cpFloat)
    );

    return {
      countdown: 0,
      finished: false,
      place: this.place,
      lap: this.lap,
      totalLaps: this.race.laps,
      cpIndex: this.cpIndex,
      totalCP,
      elapsed: this.elapsed,
      nextTarget: this.checkpoints[this.cpIndex],
      distance: Math.round(dist),
    };
  }

  _positionRivals(dt, frozen) {
    const totalCP = this.checkpoints.length;
    if (!totalCP) return;
    const isAir = this.race.category === 'plane' || this.race.category === 'jet';
    for (const r of this.rivals) {
      if (!frozen) {
        // Rubber-band gently so races stay exciting!
        const gap = this.playerProgress - r.cpFloat;
        const speedBoost = THREE.MathUtils.clamp(1 + gap * 0.08, 0.78, 1.24);
        r.cpFloat += r.baseSpeed * speedBoost * dt;
      }
      const wrapped = r.cpFloat % totalCP;
      const i0 = Math.floor(wrapped);
      const i1 = (i0 + 1) % totalCP;
      const frac = wrapped - i0;
      const p0 = this.checkpoints[i0];
      const p1 = this.checkpoints[i1];
      const x = THREE.MathUtils.lerp(p0.x, p1.x, frac);
      const y = isAir ? THREE.MathUtils.lerp(p0.y, p1.y, frac) : 0;
      const z = THREE.MathUtils.lerp(p0.z, p1.z, frac);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      const rightX = -Math.cos(yaw);
      const rightZ = Math.sin(yaw);
      r.mesh.position.set(x + rightX * r.offset, y, z + rightZ * r.offset);
      r.mesh.rotation.y = yaw;

      // Animate wheels / horse legs / propellers
      r.animPhase += dt * (frozen ? 0 : 12);
      const ud = r.mesh.userData || {};
      if (ud.wheels) ud.wheels.forEach((w) => { w.rotation.x += dt * (frozen ? 0 : 14); });
      if (ud.rotors) ud.rotors.forEach((rt) => { rt.mesh.rotation[rt.axis] += rt.speed * dt; });
      if (ud.legs && ud.legs.length === 4) {
        const amp = frozen ? 0 : 0.55;
        ud.legs[0].rotation.x = Math.sin(r.animPhase) * amp;
        ud.legs[1].rotation.x = Math.sin(r.animPhase + 1.1) * amp;
        ud.legs[2].rotation.x = Math.sin(r.animPhase + Math.PI) * amp;
        ud.legs[3].rotation.x = Math.sin(r.animPhase + Math.PI + 1.1) * amp;
      }
    }
  }
}
