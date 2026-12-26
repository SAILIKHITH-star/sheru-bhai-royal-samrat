import * as THREE from 'three';
import { createCharacterNPC, createVehicle } from './models.js';

export function buildGrandPrixCurve() {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-115, 0.15, -55),
      new THREE.Vector3(-122, 0.15, 45),
      new THREE.Vector3(-85, 0.15, 118),
      new THREE.Vector3(0, 0.15, 125),
      new THREE.Vector3(82, 0.15, 95),
      new THREE.Vector3(98, 0.15, 22),
      new THREE.Vector3(75, 0.15, -62),
      new THREE.Vector3(0, 0.15, -96),
      new THREE.Vector3(-78, 0.15, -92),
    ],
    true
  );
}

export function buildDerbyOvalCurve() {
  const cx = 205;
  const cz = 0;
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    pts.push(new THREE.Vector3(cx + Math.cos(a) * 48, 0.16, cz + Math.sin(a) * 92));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

export function buildAirRingPositions(kind = 'plane') {
  if (kind === 'jet') {
    return [
      new THREE.Vector3(-60, 48, 165),
      new THREE.Vector3(-190, 62, 115),
      new THREE.Vector3(-250, 74, -10),
      new THREE.Vector3(-210, 82, -145),
      new THREE.Vector3(-85, 90, -235),
      new THREE.Vector3(65, 86, -245),
      new THREE.Vector3(195, 76, -180),
      new THREE.Vector3(280, 68, -50),
      new THREE.Vector3(270, 64, 95),
      new THREE.Vector3(175, 58, 185),
      new THREE.Vector3(60, 52, 220),
      new THREE.Vector3(-40, 44, 190),
    ];
  }
  return [
    new THREE.Vector3(-60, 28, 160),
    new THREE.Vector3(-165, 34, 95),
    new THREE.Vector3(-185, 38, -20),
    new THREE.Vector3(-140, 32, -135),
    new THREE.Vector3(-30, 36, -195),
    new THREE.Vector3(105, 42, -140),
    new THREE.Vector3(170, 34, -20),
    new THREE.Vector3(145, 30, 105),
    new THREE.Vector3(60, 28, 175),
    new THREE.Vector3(-20, 26, 170),
  ];
}

function buildPalmTree(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 9.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x6f5137, roughness: 0.9 })
  );
  trunk.position.y = 4.75;
  trunk.rotation.z = (Math.random() - 0.5) * 0.14;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a7b39, roughness: 0.72, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 4.4), leafMat);
    leaf.position.set(Math.sin(a) * 1.9, 9.2, Math.cos(a) * 1.9);
    leaf.rotation.y = a;
    leaf.rotation.x = 0.42;
    g.add(leaf);
  }
  return g;
}

export function buildRoadMesh(curve, width, texture, bump = null, segments = 120) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    pts.push(curve.getPointAt(i / segments));
  }
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const p = pts[i % segments];
    const next = pts[(i + 1) % segments];
    const prev = pts[(i - 1 + segments) % segments];
    const dir = new THREE.Vector3().subVectors(next, prev).normalize();
    const right = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

    const l = new THREE.Vector3().copy(p).addScaledVector(right, -width / 2);
    const r = new THREE.Vector3().copy(p).addScaledVector(right, width / 2);
    positions.push(l.x, l.y + 0.08, l.z, r.x, r.y + 0.08, r.z);
    const v = i / segments;
    uvs.push(0, v, 1, v);

    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: bump,
    bumpScale: bump ? 0.04 : 0,
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createMainWorld(textures) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd8a885, 0.0012);

  // Gradient Sky Dome shader for authentic golden-hour / sunny / night / rain skies
  const skyGeo = new THREE.SphereGeometry(780, 32, 20);
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x1f3d78) },
    midColor: { value: new THREE.Color(0x8e5d84) },
    horizonColor: { value: new THREE.Color(0xffb56b) },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.72, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(0xffdfb0, 0x384d3a, 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe0b0, 2.4);
  sunLight.position.set(-140, 140, 90);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 520;
  const d = 190;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  // Endless reflective Ocean plane
  const oceanGeo = new THREE.PlaneGeometry(2400, 2400, 32, 32);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0e5e7d,
    metalness: 0.72,
    roughness: 0.14,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.6;
  scene.add(ocean);

  // Main Island Landmass
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(310, 340, 3.2, 48),
    new THREE.MeshStandardMaterial({ map: textures.grassTex, roughness: 0.92, metalness: 0.02 })
  );
  island.position.set(18, -1.6, 0);
  island.receiveShadow = true;
  scene.add(island);

  // Western Sandy Beach strip
  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(118, 128, 1.2, 32),
    new THREE.MeshStandardMaterial({ map: textures.sandTex, roughness: 0.95 })
  );
  beach.position.set(-185, -0.5, 10);
  beach.receiveShadow = true;
  scene.add(beach);

  // Grand Prix / Marine Drive Loop Road
  const gpCurve = buildGrandPrixCurve();
  const gpRoad = buildRoadMesh(gpCurve, 18, textures.roadTex, textures.asphaltBump, 140);
  scene.add(gpRoad);

  // Start / Finish Gantry over west straight (-115, -55 -> -122, 45)
  const gantry = new THREE.Group();
  gantry.position.set(-116, 0, -25);
  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), new THREE.MeshStandardMaterial({ color: 0xe2b144, metalness: 0.85, roughness: 0.2 }));
  pL.position.set(-10.5, 5.5, 0);
  const pR = pL.clone(); pR.position.x = 10.5;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(22.6, 2.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x161820, metalness: 0.6, roughness: 0.3 }));
  bar.position.set(0, 10.2, 0);
  gantry.add(pL, pR, bar);
  scene.add(gantry);

  // Royal Derby Turf Oval Track (East side)
  const derbyCurve = buildDerbyOvalCurve();
  const derbyRoad = buildRoadMesh(derbyCurve, 15, textures.derbyTex, null, 96);
  scene.add(derbyRoad);

  // White Derby rails + grandstands
  const grandstand = new THREE.Mesh(
    new THREE.BoxGeometry(14, 12, 46),
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, map: textures.marbleTex, roughness: 0.45 })
  );
  grandstand.position.set(140, 6, 0);
  grandstand.castShadow = true;
  scene.add(grandstand);
  const gsRoof = new THREE.Mesh(
    new THREE.BoxGeometry(18, 1.4, 50),
    new THREE.MeshStandardMaterial({ color: 0xd9a83a, metalness: 0.85, roughness: 0.22 })
  );
  gsRoof.position.set(142, 12.6, 0);
  scene.add(gsRoof);

  // Airport Runway (South side)
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(245, 0.24, 28),
    new THREE.MeshStandardMaterial({ map: textures.runwayTex, roughness: 0.82 })
  );
  runway.position.set(-5, 0.12, 185);
  runway.receiveShadow = true;
  scene.add(runway);
  // Runway edge beacons
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffd25a });
  for (let x = -115; x <= 105; x += 22) {
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beaconMat);
    b1.position.set(x, 0.45, 171);
    const b2 = b1.clone(); b2.position.z = 199;
    scene.add(b1, b2);
  }
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.5, 22, 10),
    new THREE.MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.4 })
  );
  tower.position.set(82, 11, 215);
  tower.castShadow = true;
  const towerCab = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 4.2, 4.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x152538, metalness: 0.85, roughness: 0.15 })
  );
  towerCab.position.set(82, 23, 215);
  scene.add(tower, towerCab);

  // ROYAL HILL MANSION (North terrace)
  const hill = new THREE.Mesh(
    new THREE.CylinderGeometry(64, 82, 6, 32),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, roughness: 0.55 })
  );
  hill.position.set(0, 3, -165);
  hill.receiveShadow = true;
  scene.add(hill);

  // Ramp connecting Marine Drive loop (-96 z) up to Royal Hill (-100..-130)
  const ramp = new THREE.Mesh(
    new THREE.BoxGeometry(20, 1.2, 34),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, roughness: 0.4 })
  );
  ramp.position.set(0, 2.8, -110);
  ramp.rotation.x = 0.19;
  ramp.receiveShadow = true;
  scene.add(ramp);

  // Grand White & Gold Palace Facade
  const mansionMat = new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0xfaf7f0, roughness: 0.35, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe5b742, metalness: 0.92, roughness: 0.18 });
  const mansionMain = new THREE.Mesh(new THREE.BoxGeometry(46, 16, 24), mansionMat);
  mansionMain.position.set(0, 14, -182);
  mansionMain.castShadow = true;
  mansionMain.receiveShadow = true;
  scene.add(mansionMain);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
  dome.position.set(0, 22, -182);
  dome.castShadow = true;
  scene.add(dome);
  for (const cx of [-18, -12, -6, 6, 12, 18]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 14, 12), mansionMat);
    col.position.set(cx, 13, -168.5);
    col.castShadow = true;
    scene.add(col);
  }
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(7, 8, 1.2), goldMat);
  doorFrame.position.set(0, 10, -169.8);
  scene.add(doorFrame);

  // Sliding Golden Gate at Mansion courtyard entrance
  const gateLeft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 0.45), goldMat);
  gateLeft.position.set(-3.8, 8.6, -128);
  const gateRight = gateLeft.clone();
  gateRight.position.x = 3.8;
  scene.add(gateLeft, gateRight);

  // Infinity Pool Deck + Fountain
  const pool = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.35, 11),
    new THREE.MeshStandardMaterial({ color: 0x1bb7e8, metalness: 0.85, roughness: 0.08, emissive: 0x0a3d52, emissiveIntensity: 0.35 })
  );
  pool.position.set(-22, 6.1, -150);
  scene.add(pool);

  const fountain = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.0, 20), mansionMat);
  fountain.position.set(0, 6.5, -160);
  scene.add(fountain);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.1, 20), new THREE.MeshStandardMaterial({ color: 0x2ec4f1, roughness: 0.1, metalness: 0.7 }));
  fWater.position.set(0, 6.5, -160);
  scene.add(fWater);

  // Helipad & Jet Display on Mansion Hill
  const helipad = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 9.5, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.8 })
  );
  helipad.position.set(-44, 6.15, -162);
  scene.add(helipad);
  const hRing = new THREE.Mesh(new THREE.RingGeometry(7.2, 8.2, 32), new THREE.MeshBasicMaterial({ color: 0xf0c14b, side: THREE.DoubleSide }));
  hRing.rotation.x = -Math.PI / 2;
  hRing.position.set(-44, 6.3, -162);
  scene.add(hRing);

  const displayJet = createVehicle('fighter_jet', 'white_gold', textures);
  displayJet.position.set(40, 6, -158);
  displayJet.rotation.y = -0.8;
  scene.add(displayJet);

  // Mansion Entry Marker (glowing gold portal ring)
  const portalMat = new THREE.MeshBasicMaterial({ color: 0xf7c948, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const mansionPortal = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 10, 28), portalMat);
  mansionPortal.rotation.x = Math.PI / 2;
  mansionPortal.position.set(0, 6.3, -164);
  scene.add(mansionPortal);

  // Luxury Car Showroom & Auction Hall building (West boulevard)
  const showroom = new THREE.Mesh(
    new THREE.BoxGeometry(28, 12, 22),
    new THREE.MeshStandardMaterial({ color: 0x181c26, metalness: 0.72, roughness: 0.22 })
  );
  showroom.position.set(-60, 6, 30);
  showroom.castShadow = true;
  const srTrim = new THREE.Mesh(new THREE.BoxGeometry(29, 1.2, 23), goldMat);
  srTrim.position.set(-60, 12.2, 30);
  scene.add(showroom, srTrim);
  const auctionPortal = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 10, 28), portalMat);
  auctionPortal.rotation.x = Math.PI / 2;
  auctionPortal.position.set(-60, 0.3, 44);
  scene.add(auctionPortal);

  // Police Station (East side inside loop)
  const policeBldg = new THREE.Mesh(
    new THREE.BoxGeometry(20, 10, 16),
    new THREE.MeshStandardMaterial({ color: 0xeaf0f7, roughness: 0.5 })
  );
  policeBldg.position.set(42, 5, 48);
  policeBldg.castShadow = true;
  const policeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 1.8, 16.6),
    new THREE.MeshStandardMaterial({ color: 0x1445a6, roughness: 0.35 })
  );
  policeTrim.position.set(42, 9.5, 48);
  scene.add(policeBldg, policeTrim);

  // Coastal Skyline Towers inside the city center
  const towerPositions = [
    [-25, -35, 18, 56, 18], [5, -42, 22, 74, 18], [32, -32, 16, 48, 16],
    [-18, 12, 20, 64, 20], [12, 18, 16, 46, 16], [-32, 52, 18, 42, 18],
    [45, -2, 16, 38, 16], [5, 58, 20, 52, 16], [-48, -10, 15, 34, 15],
  ];
  const buildingMat = new THREE.MeshStandardMaterial({
    map: textures.buildingTex,
    roughness: 0.28,
    metalness: 0.65,
    emissive: new THREE.Color(0x283548),
    emissiveMap: textures.buildingTex,
    emissiveIntensity: 0.35,
  });
  const colliders = [
    { x: 0, z: -182, r: 24 },
    { x: -60, z: 30, r: 15 },
    { x: 42, z: 48, r: 11 },
  ];
  for (const [x, z, w, h, d2] of towerPositions) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d2), buildingMat);
    t.position.set(x, h / 2, z);
    t.castShadow = true;
    t.receiveShadow = true;
    scene.add(t);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.0, d2 + 0.6), goldMat);
    cap.position.set(x, h + 0.4, z);
    scene.add(cap);
    colliders.push({ x, z, r: Math.max(w, d2) * 0.56 });
  }

  // Palm Trees along Marine Drive & Beach
  for (let i = 0; i < 26; i++) {
    const pt = gpCurve.getPointAt(i / 26);
    const dir = pt.clone().normalize();
    const out = pt.clone().addScaledVector(dir, 14);
    scene.add(buildPalmTree(out.x, 0, out.z));
  }
  for (let i = 0; i < 12; i++) {
    scene.add(buildPalmTree(-150 - Math.random() * 55, 0, -70 + Math.random() * 140));
  }

  // Rain particle system
  const rainCount = 900;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 260;
    rainPos[i * 3 + 1] = Math.random() * 120;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainSystem = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: 0xbfd8f5, size: 0.45, transparent: true, opacity: 0.58 })
  );
  rainSystem.visible = false;
  scene.add(rainSystem);

  // Moving ambient Traffic cars
  const traffic = [];
  const trafficSwatches = ['obsidian', 'crimson', 'sapphire', 'white_gold', 'emerald'];
  for (let i = 0; i < 8; i++) {
    const car = createVehicle('traffic_sedan', trafficSwatches[i % trafficSwatches.length], textures);
    scene.add(car);
    traffic.push({ mesh: car, t: i / 8, speed: 0.015 + (i % 3) * 0.004, laneOffset: i % 2 === 0 ? 4.2 : -4.2 });
  }

  // Police Chase SUV (hidden until wantedStars > 0)
  const policeCar = createVehicle('police_suv', 'white_gold', textures);
  policeCar.visible = false;
  policeCar.position.set(42, 0, 62);
  scene.add(policeCar);

  const getGroundHeight = (x, z) => {
    // Royal Hill terrace
    const distHill = Math.hypot(x - 0, z + 165);
    if (distHill < 64) return 6.0;
    if (Math.abs(x) < 12 && z > -130 && z < -92) {
      const f = THREE.MathUtils.clamp((-92 - z) / 38, 0, 1);
      return f * 6.0;
    }
    if (distHill < 82) {
      return THREE.MathUtils.lerp(6.0, 0, (distHill - 64) / 18);
    }
    return 0;
  };

  const applyWeather = (mood, renderer, envUpdater) => {
    const env = envUpdater(mood);
    scene.environment = env;
    rainSystem.visible = mood === 'rain';

    if (mood === 'sunny') {
      skyUniforms.topColor.value.setHex(0x1b66cf);
      skyUniforms.midColor.value.setHex(0x63aef5);
      skyUniforms.horizonColor.value.setHex(0xe8f1fa);
      scene.fog.color.setHex(0xb4d7f5);
      scene.fog.density = 0.0010;
      sunLight.color.setHex(0xfff6e0);
      sunLight.intensity = 2.6;
      sunLight.position.set(120, 180, 90);
      hemiLight.intensity = 1.08;
      buildingMat.emissiveIntensity = 0.08;
      renderer.toneMappingExposure = 1.05;
    } else if (mood === 'night') {
      skyUniforms.topColor.value.setHex(0x030612);
      skyUniforms.midColor.value.setHex(0x0b1a3c);
      skyUniforms.horizonColor.value.setHex(0x283559);
      scene.fog.color.setHex(0x0c1530);
      scene.fog.density = 0.0016;
      sunLight.color.setHex(0x8bb4ff);
      sunLight.intensity = 0.85;
      sunLight.position.set(-100, 120, -60);
      hemiLight.intensity = 0.4;
      buildingMat.emissiveIntensity = 1.65;
      renderer.toneMappingExposure = 1.15;
    } else if (mood === 'rain') {
      skyUniforms.topColor.value.setHex(0x25303d);
      skyUniforms.midColor.value.setHex(0x4b5866);
      skyUniforms.horizonColor.value.setHex(0x7c8894);
      scene.fog.color.setHex(0x4b5764);
      scene.fog.density = 0.0021;
      sunLight.color.setHex(0xb6c7d9);
      sunLight.intensity = 1.25;
      sunLight.position.set(60, 140, 80);
      hemiLight.intensity = 0.82;
      buildingMat.emissiveIntensity = 0.85;
      renderer.toneMappingExposure = 0.98;
    } else {
      skyUniforms.topColor.value.setHex(0x1f3d78);
      skyUniforms.midColor.value.setHex(0x8e5d84);
      skyUniforms.horizonColor.value.setHex(0xffb56b);
      scene.fog.color.setHex(0xdca07b);
      scene.fog.density = 0.0012;
      sunLight.color.setHex(0xffd296);
      sunLight.intensity = 2.45;
      sunLight.position.set(-160, 95, 70);
      hemiLight.intensity = 0.9;
      buildingMat.emissiveIntensity = 0.52;
      renderer.toneMappingExposure = 1.08;
    }
  };

  return {
    scene,
    sunLight,
    gpCurve,
    derbyCurve,
    gateLeft,
    gateRight,
    mansionPortal,
    auctionPortal,
    colliders,
    traffic,
    policeCar,
    rainSystem,
    ocean,
    getGroundHeight,
    applyWeather,
    displayJet,
  };
}

export function createGarageStudio(textures) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141822);
  scene.fog = new THREE.FogExp2(0x141822, 0.018);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0x3b404d, roughness: 0.18, metalness: 0.35 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const turntable = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.6, 0.35, 48),
    new THREE.MeshStandardMaterial({ color: 0x202530, roughness: 0.22, metalness: 0.55 })
  );
  base.position.y = 0.175;
  base.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.25, 0.1, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0xf4c84c, metalness: 0.85, roughness: 0.18, emissive: 0x805808, emissiveIntensity: 0.65 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  turntable.add(base, ring);
  scene.add(turntable);

  const amb = new THREE.HemisphereLight(0xfff1d0, 0x283044, 1.35);
  const key = new THREE.DirectionalLight(0xfff6e0, 3.2);
  key.position.set(8, 12, 10);
  const fill = new THREE.DirectionalLight(0xffe0aa, 1.8);
  fill.position.set(-8, 6, 8);
  const rim = new THREE.DirectionalLight(0x7cc4ff, 1.8);
  rim.position.set(-10, 8, -10);
  scene.add(amb, key, fill, rim);

  return { scene, turntable };
}

export function createAuctionHall(textures) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2d211b);
  scene.fog = new THREE.FogExp2(0x2d211b, 0.012);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0xf5efe2, roughness: 0.22, metalness: 0.12 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 30),
    new THREE.MeshStandardMaterial({ color: 0x9b1826, roughness: 0.78 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.03, 2);
  scene.add(carpet);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf3c64b, metalness: 0.85, roughness: 0.2, emissive: 0x3b2602, emissiveIntensity: 0.25 });
  const wallBack = new THREE.Mesh(
    new THREE.BoxGeometry(34, 16, 1),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0xf7f1e6, roughness: 0.35 })
  );
  wallBack.position.set(0, 8, -10);
  scene.add(wallBack);
  for (const cx of [-11, -5.5, 5.5, 11]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 15, 12), goldMat);
    col.position.set(cx, 7.5, -9);
    scene.add(col);
  }

  const pedestal = new THREE.Group();
  pedestal.position.set(0, 0.4, -2.5);
  const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.8, 36), goldMat);
  pedestal.add(pMesh);
  scene.add(pedestal);

  // Rivals: Fox & Sapua Bhai seated on the sides reacting to bids!
  const fox = createCharacterNPC('fox');
  fox.position.set(-6.5, 0, 2.2);
  fox.rotation.y = 0.8;
  const sapua = createCharacterNPC('sapua');
  sapua.position.set(6.5, 0, 2.2);
  sapua.rotation.y = -0.8;
  scene.add(fox, sapua);

  const spot = new THREE.SpotLight(0xfff0c8, 120, 44, 0.72, 0.35);
  spot.position.set(0, 14, 5);
  spot.target = pedestal;
  const fill = new THREE.DirectionalLight(0xffe7c2, 2.2);
  fill.position.set(-8, 10, 10);
  const rim = new THREE.DirectionalLight(0x98ccff, 1.4);
  rim.position.set(8, 8, -6);
  scene.add(spot, fill, rim, new THREE.HemisphereLight(0xfff0d0, 0x4b3526, 1.45));

  return { scene, pedestal, fox, sapua };
}

export function createMansionInterior(textures) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a2216);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 28),
    new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0xf7f1e6, roughness: 0.2, metalness: 0.14 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfad254,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x5c3c05,
    emissiveIntensity: 0.38,
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.marbleTex, color: 0xfaf5eb, roughness: 0.35 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(34, 12, 1), wallMat);
  back.position.set(0, 6, -12);
  scene.add(back);

  // Giant Gold Bullion Vault Pile!
  const barGeo = new THREE.BoxGeometry(1.15, 0.42, 0.56);
  const pile = new THREE.Group();
  pile.position.set(-6.5, 0, -6.5);
  for (let row = 0; row < 5; row++) {
    for (let x = -2 + row * 0.4; x <= 2 - row * 0.4; x += 0.95) {
      for (let z = -1.5 + row * 0.25; z <= 1.5 - row * 0.25; z += 0.62) {
        const b = new THREE.Mesh(barGeo, goldMat);
        b.position.set(x, 0.21 + row * 0.42, z);
        pile.add(b);
      }
    }
  }
  scene.add(pile);

  // Wardrobe Spotlight Stage on right side
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.35, 32), goldMat);
  stage.position.set(4.5, 0.175, -2.5);
  scene.add(stage);

  const amb = new THREE.HemisphereLight(0xfff5dc, 0x5a4326, 1.5);
  const dir = new THREE.DirectionalLight(0xffecc2, 2.8);
  dir.position.set(6, 12, 8);
  const vaultLight = new THREE.PointLight(0xffd76a, 45, 22);
  vaultLight.position.set(-6.5, 6, -3);
  scene.add(amb, dir, vaultLight);

  return { scene, stage, pile };
}
