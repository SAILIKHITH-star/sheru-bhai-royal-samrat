import * as THREE from 'three';

export function createPhysicsState() {
  return {
    x: 0,
    y: 6,
    z: -140,
    yaw: 0, // 0 faces +Z in Three.js standard vehicles
    pitch: 0,
    roll: 0,
    speed: 0,
    vy: 0,
    stamina: 100,
    nitro: 100,
    grounded: true,
    onFoot: false,
    vehicleId: 'lion_hypercar',
    category: 'car',
    animPhase: 0,
    walkPhase: 0,
    cameraYawOffset: 0,
    cameraMode: 0, // 0 chase, 1 close/dramatic, 2 high
    frontSelfie: false,
  };
}

export function stepPlayerPhysics(p, input, spec, world, dt, allowCollisions = true) {
  const clampDt = Math.min(dt, 0.05);
  const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const throttle = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  const boost = Boolean(input.boost);
  const jump = Boolean(input.jump);
  const alt = (input.climb ? 1 : 0) - (input.dive ? 1 : 0);

  if (p.onFoot) {
    const moveSpeed = boost ? 16 : 9.5;
    p.yaw += steer * 2.6 * clampDt;
    const targetSpeed = throttle * moveSpeed;
    p.speed = THREE.MathUtils.lerp(p.speed, targetSpeed, 10 * clampDt);
    p.x += Math.sin(p.yaw) * p.speed * clampDt;
    p.z += Math.cos(p.yaw) * p.speed * clampDt;

    const groundY = world.getGroundHeight(p.x, p.z);
    if (jump && p.grounded) {
      p.vy = 9.5;
      p.grounded = false;
    }
    p.vy -= 24 * clampDt;
    p.y += p.vy * clampDt;
    if (p.y <= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
    }
    p.pitch = 0;
    p.roll = 0;
    p.walkPhase += Math.abs(p.speed) * clampDt * 0.9;
  } else if (p.category === 'car' || p.category === 'bike') {
    const maxS = spec.topSpeed * (boost && p.nitro > 5 ? 1.28 : 1.0);
    if (boost && throttle >= 0 && p.nitro > 0) {
      p.nitro = Math.max(0, p.nitro - 28 * clampDt);
    } else {
      p.nitro = Math.min(100, p.nitro + 12 * clampDt);
    }
    const accelRate = spec.accel * (boost && p.nitro > 5 ? 1.38 : 1.0);
    if (throttle > 0) {
      p.speed = Math.min(maxS, p.speed + accelRate * clampDt);
    } else if (throttle < 0) {
      p.speed = Math.max(-maxS * 0.35, p.speed - accelRate * 1.15 * clampDt);
    } else {
      p.speed *= Math.max(0, 1 - 1.9 * clampDt);
      if (Math.abs(p.speed) < 0.2) p.speed = 0;
    }
    const speedFactor = THREE.MathUtils.clamp(Math.abs(p.speed) / 14, 0.2, 1.0);
    const turnDir = p.speed >= -0.5 ? 1 : -1;
    p.yaw += steer * spec.handling * speedFactor * turnDir * clampDt;
    p.x += Math.sin(p.yaw) * p.speed * clampDt;
    p.z += Math.cos(p.yaw) * p.speed * clampDt;

    const targetRoll = p.category === 'bike' ? -steer * 0.42 * speedFactor : -steer * 0.08 * speedFactor;
    const targetPitch = p.category === 'bike' && boost && p.speed > 15 ? -0.22 : (throttle > 0 ? -0.03 : throttle < 0 ? 0.04 : 0);
    p.roll = THREE.MathUtils.lerp(p.roll, targetRoll, 8 * clampDt);
    p.pitch = THREE.MathUtils.lerp(p.pitch, targetPitch, 7 * clampDt);

    const groundY = world.getGroundHeight(p.x, p.z);
    if (p.y > groundY + 0.05 || p.vy > 0) {
      p.vy -= 22 * clampDt;
      p.y += p.vy * clampDt;
    }
    if (p.y <= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
    }
    p.animPhase += p.speed * clampDt * 1.8;
  } else if (p.category === 'horse') {
    const canGallop = boost && p.stamina > 8;
    if (canGallop && throttle > 0) {
      p.stamina = Math.max(0, p.stamina - 24 * clampDt);
    } else {
      p.stamina = Math.min(100, p.stamina + 16 * clampDt);
    }
    const maxS = spec.topSpeed * (canGallop ? 1.38 : 1.0);
    if (throttle > 0) {
      p.speed = Math.min(maxS, p.speed + spec.accel * (canGallop ? 1.4 : 1.0) * clampDt);
    } else if (throttle < 0) {
      p.speed = Math.max(-8, p.speed - 24 * clampDt);
    } else {
      p.speed *= Math.max(0, 1 - 2.6 * clampDt);
    }
    p.yaw += steer * spec.handling * 0.85 * clampDt;
    p.x += Math.sin(p.yaw) * p.speed * clampDt;
    p.z += Math.cos(p.yaw) * p.speed * clampDt;

    const groundY = world.getGroundHeight(p.x, p.z);
    if (jump && p.grounded) {
      p.vy = 11.2;
      p.grounded = false;
    }
    p.vy -= 23 * clampDt;
    p.y += p.vy * clampDt;
    if (p.y <= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
    }
    p.roll = THREE.MathUtils.lerp(p.roll, -steer * 0.14, 7 * clampDt);
    p.pitch = THREE.MathUtils.lerp(p.pitch, p.grounded ? 0 : -Math.sign(p.vy) * 0.25, 6 * clampDt);
    p.animPhase += Math.abs(p.speed) * clampDt * 0.55;
  } else if (p.category === 'plane' || p.category === 'jet') {
    const minCruise = p.category === 'jet' ? 42 : 24;
    const maxS = spec.topSpeed * (boost && p.nitro > 4 ? 1.32 : 1.0);
    if (boost && p.nitro > 0) p.nitro = Math.max(0, p.nitro - 20 * clampDt);
    else p.nitro = Math.min(100, p.nitro + 12 * clampDt);

    if (throttle > 0) p.speed = Math.min(maxS, p.speed + spec.accel * clampDt);
    else if (throttle < 0) p.speed = Math.max(minCruise * 0.5, p.speed - spec.accel * 0.7 * clampDt);
    else p.speed = THREE.MathUtils.lerp(p.speed, Math.max(minCruise, p.speed), 1.8 * clampDt);

    // Intuitive arcade bank-to-turn + Q/E climb/dive
    p.yaw += steer * spec.handling * 0.85 * clampDt;
    const climbRate = alt * (p.category === 'jet' ? 44 : 28);
    p.y += climbRate * clampDt;
    p.y = THREE.MathUtils.clamp(p.y, Math.max(4, world.getGroundHeight(p.x, p.z) + 2.5), 160);

    p.x += Math.sin(p.yaw) * p.speed * clampDt;
    p.z += Math.cos(p.yaw) * p.speed * clampDt;
    p.roll = THREE.MathUtils.lerp(p.roll, -steer * 0.65, 6 * clampDt);
    p.pitch = THREE.MathUtils.lerp(p.pitch, -alt * 0.36, 6 * clampDt);
    p.grounded = false;
  } else if (p.category === 'heli') {
    // Simple arcade VTOL with auto-hover stability
    const moveMax = spec.topSpeed * (boost ? 1.25 : 1.0);
    p.yaw += steer * 1.9 * clampDt;
    const targetSpeed = throttle * moveMax;
    p.speed = THREE.MathUtils.lerp(p.speed, targetSpeed, 4.5 * clampDt);
    p.x += Math.sin(p.yaw) * p.speed * clampDt;
    p.z += Math.cos(p.yaw) * p.speed * clampDt;
    p.y += alt * 22 * clampDt;
    const minY = world.getGroundHeight(p.x, p.z);
    if (p.y < minY) p.y = minY;
    p.y = Math.min(145, p.y);
    p.grounded = p.y <= minY + 0.1;
    p.pitch = THREE.MathUtils.lerp(p.pitch, throttle * 0.16, 6 * clampDt);
    p.roll = THREE.MathUtils.lerp(p.roll, -steer * 0.18, 6 * clampDt);
  }

  // Soft island boundary keep-in (larger sky room for aircraft)
  const maxRadius = p.category === 'jet' ? 370 : p.category === 'plane' || p.category === 'heli' ? 330 : 285;
  const dist = Math.hypot(p.x - 18, p.z);
  if (dist > maxRadius) {
    const a = Math.atan2(p.z, p.x - 18);
    p.x = 18 + Math.cos(a) * maxRadius;
    p.z = Math.sin(a) * maxRadius;
    p.speed *= 0.6;
  }

  // Simple solid collision vs skyline skyscrapers on land
  let collided = false;
  if (allowCollisions && (p.onFoot || p.category === 'car' || p.category === 'bike' || p.category === 'horse')) {
    for (const c of world.colliders) {
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const d = Math.hypot(dx, dz);
      const minD = c.r + (p.onFoot ? 1.2 : 2.3);
      if (d < minD && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        p.x = c.x + nx * minD;
        p.z = c.z + nz * minD;
        if (Math.abs(p.speed) > 12) collided = true;
        p.speed *= -0.25;
      }
    }
  }
  return { collided };
}

export function applyMeshPose(mesh, p, dt, boosting = false) {
  mesh.position.set(p.x, p.y, p.z);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = p.yaw;
  mesh.rotation.x = p.pitch;
  mesh.rotation.z = p.roll;

  const ud = mesh.userData || {};
  if (ud.wheels) {
    for (const w of ud.wheels) w.rotation.x += p.animPhase * 0.16;
  }
  if (ud.rotors) {
    for (const r of ud.rotors) {
      r.mesh.rotation[r.axis] += r.speed * dt;
    }
  }
  if (ud.afterburners) {
    const s = boosting ? 1.45 + Math.random() * 0.45 : 0.75 + Math.random() * 0.2;
    for (const b of ud.afterburners) {
      b.scale.set(1, s, 1);
      b.visible = p.speed > 10;
    }
  }
  if (ud.legs && ud.legs.length === 4) {
    const moving = Math.abs(p.speed) > 1;
    const amp = moving ? Math.min(0.65, Math.abs(p.speed) / 28) : 0.05;
    ud.legs[0].rotation.x = Math.sin(p.animPhase) * amp;
    ud.legs[1].rotation.x = Math.sin(p.animPhase + 1.1) * amp;
    ud.legs[2].rotation.x = Math.sin(p.animPhase + Math.PI) * amp;
    ud.legs[3].rotation.x = Math.sin(p.animPhase + Math.PI + 1.1) * amp;
  }
  if (ud.parts && p.onFoot) {
    const moving = Math.abs(p.speed) > 0.6;
    const swing = moving ? Math.sin(p.walkPhase) * 0.55 : 0;
    ud.parts.leftLeg.rotation.x = swing;
    ud.parts.rightLeg.rotation.x = -swing;
    ud.parts.leftArm.rotation.x = -swing * 0.7;
    ud.parts.rightArm.rotation.x = swing * 0.5;
  }
}

export function updateFollowCamera(camera, p, dt, orbitYaw = 0, orbitPitch = 0) {
  // Dedicated safe Selfie Camera (never clips inside Sheru Bhai's head!)
  if (p.frontSelfie) {
    const dist = p.onFoot ? 3.8 : 7.2;
    const height = p.onFoot ? 2.1 : 2.8;
    const tx = p.x + Math.sin(p.yaw) * dist;
    const tz = p.z + Math.cos(p.yaw) * dist;
    const ty = p.y + height;
    camera.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 8));
    camera.lookAt(p.x, p.y + (p.onFoot ? 1.65 : 1.5), p.z);
    return;
  }

  let dist = 10.5;
  let height = 4.6;
  if (p.onFoot) { dist = 6.2; height = 3.2; }
  else if (p.category === 'bike') { dist = 7.4; height = 3.0; }
  else if (p.category === 'horse') { dist = 7.8; height = 3.8; }
  else if (p.category === 'plane') { dist = 15; height = 5.4; }
  else if (p.category === 'jet') { dist = 17; height = 5.5; }
  else if (p.category === 'heli') { dist = 15.5; height = 6.2; }

  if (p.cameraMode === 1) { dist *= 0.75; height *= 0.85; }
  else if (p.cameraMode === 2) { dist *= 1.45; height *= 1.65; }

  const totalYaw = p.yaw + orbitYaw;
  const cx = p.x - Math.sin(totalYaw) * dist;
  const cz = p.z - Math.cos(totalYaw) * dist;
  const cy = Math.max(p.y + height + orbitPitch * 3.0, 1.4);

  const desiredFov = p.category === 'jet' ? 68 + Math.min(12, Math.max(0, (p.speed - 60) * 0.14)) : p.category === 'car' ? 60 + Math.min(10, Math.max(0, (p.speed - 35) * 0.18)) : 60;
  if (Math.abs(camera.fov - desiredFov) > 0.2) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, Math.min(1, dt * 5));
    camera.updateProjectionMatrix();
  }

  camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 7.5));
  camera.lookAt(
    p.x + Math.sin(p.yaw) * (p.onFoot ? 1.5 : 5.5),
    p.y + (p.onFoot ? 1.55 : 1.7),
    p.z + Math.cos(p.yaw) * (p.onFoot ? 1.5 : 5.5)
  );
}
