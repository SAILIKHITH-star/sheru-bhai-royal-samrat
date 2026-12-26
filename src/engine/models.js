import * as THREE from 'three';
import { PAINT_SWATCHES, WARDROBE } from './catalog.js';
import { SHERU_FACE_URI, SHERU_MANE_FUR_URI } from './portraits.js';

let cachedFaceTex = null;
let cachedManeTex = null;
function getLionTextures() {
  if (typeof document === 'undefined') return { faceTex: null, maneTex: null };
  if (!cachedFaceTex) {
    const loader = new THREE.TextureLoader();
    cachedFaceTex = loader.load(SHERU_FACE_URI);
    cachedFaceTex.colorSpace = THREE.SRGBColorSpace;
    cachedManeTex = loader.load(SHERU_MANE_FUR_URI);
    cachedManeTex.colorSpace = THREE.SRGBColorSpace;
    cachedManeTex.wrapS = THREE.RepeatWrapping;
    cachedManeTex.wrapT = THREE.RepeatWrapping;
  }
  return { faceTex: cachedFaceTex, maneTex: cachedManeTex };
}

function getSwatch(paintId) {
  return PAINT_SWATCHES.find((p) => p.id === paintId) || PAINT_SWATCHES[0];
}

function makeMat(color, metalness = 0.25, roughness = 0.45, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
}

function buildWheel(radius = 0.38, width = 0.28, accentColor = 0xd9a83a) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 20),
    makeMat(0x14161a, 0.1, 0.85)
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width + 0.02, 12),
    makeMat(accentColor, 0.88, 0.22)
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.04, 10),
    makeMat(0x1c1e24, 0.6, 0.3)
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  return g;
}

export function createSheruBhai(wardrobe = { suit: 'sheru_white', specs: 'black_shades', headwear: 'none' }) {
  const root = new THREE.Group();
  root.userData.parts = {};
  const { faceTex, maneTex } = getLionTextures();

  const suitCfg = WARDROBE.suits.find((s) => s.id === wardrobe.suit) || WARDROBE.suits[0];
  const jacketMat = makeMat(suitCfg.jacket, 0.08, 0.56);
  const trimMat = makeMat(suitCfg.trim, 0.18, 0.45);
  const pantsMat = makeMat(suitCfg.pants, 0.08, 0.58);
  const shirtMat = makeMat(suitCfg.shirt, 0.06, 0.54);
  const goldMat = makeMat(0xeab840, 0.94, 0.17, { emissive: 0x3b2602, emissiveIntensity: 0.22 });
  const furMat = makeMat(0xf4eee4, 0.03, 0.86, { map: maneTex || null });
  const maneMat = makeMat(0xf7f2e8, 0.03, 0.92, { map: maneTex || null });
  const shoeMat = makeMat(0xedeae2, 0.22, 0.42);

  // Legs (crisp white tailored trousers)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.92, 0);
  const legGeo = new THREE.CapsuleGeometry(0.115, 0.62, 6, 12);
  const lMesh = new THREE.Mesh(legGeo, pantsMat);
  lMesh.position.y = -0.4;
  lMesh.castShadow = true;
  leftLeg.add(lMesh);
  const lShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.17, 6, 10), shoeMat);
  lShoe.rotation.x = Math.PI / 2;
  lShoe.position.set(0, -0.84, 0.08);
  lShoe.castShadow = true;
  leftLeg.add(lShoe);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.92, 0);
  const rMesh = new THREE.Mesh(legGeo, pantsMat);
  rMesh.position.y = -0.4;
  rMesh.castShadow = true;
  rightLeg.add(rMesh);
  rightLeg.add(lShoe.clone());
  root.add(rightLeg);

  // Broad tailored 3-piece jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.29, 0.84, 18), jacketMat);
  torso.scale.set(1.06, 1, 0.64);
  torso.position.y = 1.28;
  torso.castShadow = true;
  root.add(torso);
  const shoulderCap = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.58, 6, 12), jacketMat);
  shoulderCap.rotation.z = Math.PI / 2;
  shoulderCap.position.y = 1.62;
  shoulderCap.castShadow = true;
  root.add(shoulderCap);

  // Buttoned white waistcoat/vest + 3 buttons
  const waistcoat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.24), shirtMat);
  waistcoat.position.set(0, 1.36, 0.1);
  root.add(waistcoat);
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), makeMat(0xdbd5c8, 0.35, 0.4));
    btn.position.set(0, 1.34 - i * 0.1, 0.226);
    root.add(btn);
  }

  // Tailored peak lapels
  const lapelL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.48, 6, 10), trimMat);
  lapelL.position.set(-0.145, 1.39, 0.18);
  lapelL.rotation.z = -0.22;
  root.add(lapelL);
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.145;
  lapelR.rotation.z = 0.22;
  root.add(lapelR);

  // Cream silk pocket square on left chest
  const pocketSquare = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.08, 4),
    makeMat(0xf5f0e1, 0.12, 0.6)
  );
  pocketSquare.position.set(0.22, 1.48, 0.21);
  pocketSquare.rotation.z = -0.18;
  root.add(pocketSquare);

  // Iconic TRIPLE-LAYERED chunky gold Cuban link chains + square "M" pendant draped cleanly in front!
  const chainSpecs = [
    { r: 0.16, tube: 0.025, y: 1.54, z: 0.195, rx: 0.96 },
    { r: 0.19, tube: 0.027, y: 1.47, z: 0.21, rx: 1.02 },
    { r: 0.22, tube: 0.031, y: 1.39, z: 0.225, rx: 1.08 },
  ];
  for (const cs of chainSpecs) {
    const ch = new THREE.Mesh(new THREE.TorusGeometry(cs.r, cs.tube, 10, 26), goldMat);
    ch.position.set(0, cs.y, cs.z);
    ch.rotation.x = cs.rx;
    root.add(ch);
  }
  const pendant = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.034), goldMat);
  pendant.position.set(0, 1.24, 0.285);
  root.add(pendant);

  // Sculpted lion tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.038, 0.68, 10), furMat);
  tail.position.set(0, 0.88, -0.34);
  tail.rotation.x = 0.65;
  root.add(tail);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), maneMat);
  tailTuft.position.set(0, 0.66, -0.58);
  root.add(tailTuft);

  // Arms (left wrist wears solid gold luxury watch + 2 chunky gold signet rings!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.43, 1.56, 0);
  const armGeo = new THREE.CapsuleGeometry(0.098, 0.5, 6, 12);
  const la = new THREE.Mesh(armGeo, jacketMat);
  la.position.y = -0.3;
  la.castShadow = true;
  leftArm.add(la);
  const lCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.098, 0.08, 12), shirtMat);
  lCuff.position.y = -0.58;
  leftArm.add(lCuff);
  // Gold luxury watch!
  const watchBand = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 8, 18), goldMat);
  watchBand.rotation.x = Math.PI / 2;
  watchBand.position.y = -0.63;
  const watchDial = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.028, 14), makeMat(0xfff1c4, 0.9, 0.14));
  watchDial.position.set(0, -0.63, 0.078);
  watchDial.rotation.x = Math.PI / 2;
  leftArm.add(watchBand, watchDial);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), furMat);
  lHand.position.y = -0.7;
  // Two chunky gold signet rings on left paw
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.011, 8, 12), goldMat);
  ring1.position.set(-0.032, -0.74, 0.075);
  const ring2 = ring1.clone();
  ring2.position.set(0.032, -0.74, 0.075);
  leftArm.add(lHand, ring1, ring2);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.43, 1.56, 0);
  const ra = new THREE.Mesh(armGeo, jacketMat);
  ra.position.y = -0.3;
  ra.castShadow = true;
  rightArm.add(ra);
  const rCuff = lCuff.clone();
  rightArm.add(rCuff);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), furMat);
  rHand.position.y = -0.7;
  rightArm.add(rHand);
  // Subtle gold boss ring on right paw too
  const rRing = ring1.clone();
  rRing.position.set(0, -0.74, 0.075);
  rightArm.add(rRing);
  root.add(rightArm);

  // ICONIC WILD IVORY-CREAM LION HEAD & HUGE FLOWING 360° MANE
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0.02);
  root.add(headGroup);

  // Volumetric fluffy cream-white mane covering back, crown, cheeks, and shoulders (pulled back behind chains!)
  const manePositions = [
    [0, 0.08, -0.14, 0.36, 1.15, 1.18, 0.92],
    [-0.25, 0.14, -0.06, 0.25, 1.05, 1.15, 0.9],
    [0.25, 0.14, -0.06, 0.25, 1.05, 1.15, 0.9],
    [-0.28, -0.08, -0.05, 0.24, 1.05, 1.25, 0.82],
    [0.28, -0.08, -0.05, 0.24, 1.05, 1.25, 0.82],
    [-0.21, -0.24, -0.06, 0.19, 1.0, 1.12, 0.72],
    [0.21, -0.24, -0.06, 0.19, 1.0, 1.12, 0.72],
    [0, -0.24, -0.07, 0.18, 1.12, 0.95, 0.72],
    [0, 0.3, -0.06, 0.26, 1.25, 0.98, 0.9],
    [-0.17, 0.28, -0.02, 0.21, 1.1, 1.0, 0.86],
    [0.17, 0.28, -0.02, 0.21, 1.1, 1.0, 0.86],
    [0, 0.0, -0.24, 0.3, 1.1, 1.18, 0.8],
  ];
  for (const [x, y, z, r, sx, sy, sz] of manePositions) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), maneMat);
    puff.scale.set(sx, sy, sz);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    headGroup.add(puff);
  }

  // Sculpted front-facing rounded lion head mapped cleanly with feathered alpha photorealistic face!
  const faceGeo = new THREE.CircleGeometry(0.36, 32);
  const posAttr = faceGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const rNorm = Math.min(1, Math.hypot(vx, vy) / 0.36);
    const bulge = (1 - rNorm * rNorm) * 0.145;
    const snoutPush = Math.max(0, 1 - Math.hypot(vx / 0.14, (vy + 0.07) / 0.12)) * 0.055;
    posAttr.setZ(i, bulge + snoutPush);
  }
  faceGeo.computeVertexNormals();

  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex || null,
    color: faceTex ? 0xffffff : 0xf4eee4,
    roughness: 0.82,
    metalness: 0.03,
    transparent: true,
    alphaTest: 0.04,
  });
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  facePlate.position.set(0, 0.04, 0.13);
  facePlate.castShadow = false;
  headGroup.add(facePlate);

  // Solid cranium backing sphere so side angles look fully rounded
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), maneMat);
  skull.position.set(0, 0.03, 0.0);
  headGroup.add(skull);

  // Swappable Specs container (black_shades already baked ultra-realistically into the photo face!)
  const specsGroup = new THREE.Group();
  headGroup.add(specsGroup);

  // Swappable Headwear container (none by default so iconic wild white mane shines!)
  const headwearGroup = new THREE.Group();
  headGroup.add(headwearGroup);

  const applyWardrobe = (w) => {
    const sc = WARDROBE.suits.find((s) => s.id === w.suit) || WARDROBE.suits[0];
    jacketMat.color.setHex(sc.jacket);
    trimMat.color.setHex(sc.trim);
    pantsMat.color.setHex(sc.pants);
    shirtMat.color.setHex(sc.shirt);
    shoeMat.color.setHex(sc.id === 'sheru_white' || sc.id === 'white_classic' ? 0xedeae2 : 0x6e471e);

    while (specsGroup.children.length) specsGroup.remove(specsGroup.children[0]);
    const sp = WARDROBE.specs.find((x) => x.id === w.specs) || WARDROBE.specs[0];
    // Only add extra 3D glasses if swapping away from the photo-authentic black Wayfarers
    if (sp.frame !== null && sp.id !== 'black_shades') {
      const fMat = makeMat(sp.frame, 0.92, 0.16);
      const lMat = makeMat(sp.lens, 0.88, 0.06, { transparent: true, opacity: 0.9 });
      const lensL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.02, 14), lMat);
      lensL.rotation.x = Math.PI / 2;
      lensL.position.set(-0.088, 0.095, 0.27);
      const lensR = lensL.clone();
      lensR.position.x = 0.088;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.024), fMat);
      bridge.position.set(0, 0.118, 0.27);
      const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 8, 18), fMat);
      rimL.position.set(-0.088, 0.095, 0.272);
      const rimR = rimL.clone();
      rimR.position.x = 0.088;
      specsGroup.add(rimL, rimR, lensL, lensR, bridge);
    }

    while (headwearGroup.children.length) headwearGroup.remove(headwearGroup.children[0]);
    const hw = WARDROBE.headwear.find((x) => x.id === w.headwear) || WARDROBE.headwear[0];
    if (hw.id === 'gold_crown' || hw.id === 'diamond_crown') {
      const cMat = makeMat(hw.color, 0.94, 0.14, { emissive: hw.id === 'diamond_crown' ? 0x1e3850 : 0x452d02, emissiveIntensity: 0.35 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.16, 0.12, 20), cMat);
      base.position.set(0, 0.39, 0.02);
      headwearGroup.add(base);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 8), cMat);
        spike.position.set(Math.cos(a) * 0.15, 0.5, Math.sin(a) * 0.15 + 0.02);
        headwearGroup.add(spike);
      }
    } else if (hw.id === 'white_cap' || hw.id === 'black_cap') {
      const capMat = makeMat(hw.color, 0.15, 0.55);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      dome.position.set(0, 0.28, 0.02);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 14), capMat);
      visor.scale.set(1, 1, 0.85);
      visor.position.set(0, 0.29, 0.22);
      headwearGroup.add(dome, visor);
    }
  };

  applyWardrobe(wardrobe);

  root.userData.parts = { leftLeg, rightLeg, leftArm, rightArm, headGroup };
  root.userData.applyWardrobe = applyWardrobe;
  return root;
}

export function createCharacterNPC(kind = 'panther') {
  const g = new THREE.Group();
  const isFox = kind === 'fox';
  const isSapua = kind === 'sapua';
  const suitColor = isFox ? 0x6b2890 : isSapua ? 0x106a45 : 0x1c202a;
  const furColor = isFox ? 0xe0742b : isSapua ? 0x358c4e : 0x262934;

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 6, 10), makeMat(suitColor, 0.18, 0.5));
  legL.position.set(-0.14, 0.42, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  legL.castShadow = true;
  legR.castShadow = true;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.76, 14), makeMat(suitColor, 0.2, 0.45));
  torso.scale.set(1.02, 1, 0.62);
  torso.position.y = 1.22;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), makeMat(furColor, 0.12, 0.6));
  head.position.set(0, 1.82, 0.03);
  head.castShadow = true;
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.068, 0.05), makeMat(0x050508, 0.9, 0.1));
  shades.position.set(0, 1.84, 0.19);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 8), makeMat(furColor, 0.1, 0.6));
  earL.position.set(-0.12, 2.04, 0.02);
  const earR = earL.clone();
  earR.position.x = 0.12;
  if (isFox) {
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 10), makeMat(0xf5f0e8, 0.08, 0.7));
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.77, 0.24);
    g.add(snout);
  }
  if (isSapua) {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), makeMat(0xe5b84b, 0.78, 0.25));
    hood.scale.set(1.0, 0.85, 0.25);
    hood.position.set(0, 1.78, -0.13);
    g.add(hood);
  }
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.04), makeMat(isFox || isSapua ? 0xf0c14b : 0xa51828, 0.7, 0.25));
  tie.position.set(0, 1.28, 0.17);
  g.add(legL, legR, torso, head, shades, earL, earR, tie);
  g.userData.parts = { leftLeg: legL, rightLeg: legR, headGroup: head };
  return g;
}

export function createVehicle(vehicleId, paintId = 'white_gold', textures = null) {
  const sw = getSwatch(paintId);
  const g = new THREE.Group();
  const bodyColor = vehicleId === 'police_suv' ? 0xf5f6f8 : vehicleId === 'traffic_sedan' ? sw.primary : sw.primary;
  const accentColor = vehicleId === 'police_suv' ? 0x164299 : sw.accent;

  const isDiamond = vehicleId === 'diamond_supercar' || vehicleId === 'diamond_crown_hyper';
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    metalness: isDiamond ? 0.96 : sw.metalness,
    roughness: isDiamond ? 0.08 : sw.roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    map: isDiamond && textures?.diamondTex ? textures.diamondTex : null,
  });
  const accentMat = makeMat(accentColor, 0.92, 0.18);
  const carbonMat = makeMat(0x1b1e25, 0.45, 0.35, { map: textures?.carbonTex || null });
  const glassMat = makeMat(0x0d1522, 0.9, 0.08, { transparent: true, opacity: 0.84 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe4a0, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1e2d, emissiveIntensity: 2.0 });

  g.userData = { wheels: [], doors: [], bodyMat, accentMat, rotors: [], legs: [], headlightMat, tailMat, category: 'car' };

  if (vehicleId === 'f1_racer' || vehicleId === 'gold_bullion_f1') {
    g.userData.category = 'car';
    const f1Mat = vehicleId === 'gold_bullion_f1' ? makeMat(0xf0c14b, 0.96, 0.14) : bodyMat;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 3.8), f1Mat);
    nose.position.set(0, 0.44, 0.1);
    nose.castShadow = true;
    const sidepods = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.38, 2.1), f1Mat);
    sidepods.position.set(0, 0.44, -0.2);
    sidepods.castShadow = true;
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.35, 1.1), carbonMat);
    cockpit.position.set(0, 0.72, -0.35);
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.09, 0.55), carbonMat);
    frontWing.position.set(0, 0.22, 2.05);
    const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.1, 0.42), accentMat);
    rearWing.position.set(0, 1.04, -1.95);
    const rearPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.32), carbonMat);
    rearPost.position.set(0, 0.75, -1.85);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 16, Math.PI), accentMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.85, -0.1);
    g.add(nose, sidepods, cockpit, frontWing, rearWing, rearPost, halo);
    const wCoords = [
      [-1.02, 0.36, 1.38], [1.02, 0.36, 1.38],
      [-1.05, 0.39, -1.36], [1.05, 0.39, -1.36],
    ];
    for (const [x, y, z] of wCoords) {
      const w = buildWheel(y, 0.36, accentColor);
      w.position.set(x, y, z);
      g.add(w);
      g.userData.wheels.push(w);
    }
    return g;
  }

  if (vehicleId === 'royal_suv' || vehicleId === 'police_suv') {
    g.userData.category = 'car';
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.85, 4.6), bodyMat);
    chassis.position.set(0, 0.88, 0);
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.82, 2.9), bodyMat);
    cabin.position.set(0, 1.65, -0.35);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.64, 2.98), glassMat);
    windshield.position.set(0, 1.64, -0.35);
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 0.16), accentMat);
    bullbar.position.set(0, 0.72, 2.34);
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), headlightMat);
    hlL.position.set(-0.75, 0.92, 2.3);
    const hlR = hlL.clone(); hlR.position.x = 0.75;
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.08), tailMat);
    tl.position.set(0, 0.92, -2.31);
    g.add(chassis, cabin, windshield, bullbar, hlL, hlR, tl);
    if (vehicleId === 'police_suv') {
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.3), carbonMat);
      barBase.position.set(0, 2.12, 0.1);
      const redL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.26), makeMat(0xff2020, 0.2, 0.2, { emissive: 0xff2020, emissiveIntensity: 3 }));
      redL.position.set(-0.3, 2.16, 0.1);
      const blueL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.26), makeMat(0x2080ff, 0.2, 0.2, { emissive: 0x2080ff, emissiveIntensity: 3 }));
      blueL.position.set(0.3, 2.16, 0.1);
      g.add(barBase, redL, blueL);
      g.userData.sirenLights = [redL, blueL];
    }
    const wCoords = [
      [-1.08, 0.45, 1.48], [1.08, 0.45, 1.48],
      [-1.08, 0.45, -1.42], [1.08, 0.45, -1.42],
    ];
    for (const [x, y, z] of wCoords) {
      const w = buildWheel(0.45, 0.34, accentColor);
      w.position.set(x, y, z);
      g.add(w);
      g.userData.wheels.push(w);
    }
    return g;
  }

  if (vehicleId === 'superbike' || vehicleId === 'classic_cruiser') {
    g.userData.category = 'bike';
    const isSuper = vehicleId === 'superbike';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 1.8), bodyMat);
    frame.position.set(0, 0.72, 0);
    frame.castShadow = true;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.85), isSuper ? bodyMat : accentMat);
    tank.position.set(0, 0.98, 0.24);
    tank.castShadow = true;
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.65), isSuper ? bodyMat : carbonMat);
    fairing.position.set(0, 0.92, 0.82);
    fairing.rotation.x = -0.35;
    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.34), glassMat);
    windscreen.position.set(0, 1.24, 0.76);
    windscreen.rotation.x = -0.5;
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.82, 8), carbonMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.14, 0.6);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), headlightMat);
    hl.position.set(0, 0.94, 1.14);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.92, 10), makeMat(0xc8cdd4, 0.95, 0.18));
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.28, 0.45, -0.45);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.68), makeMat(0x191a1f, 0.15, 0.8));
    seat.position.set(0, 0.88, -0.38);
    const wF = buildWheel(0.36, 0.16, accentColor);
    wF.position.set(0, 0.36, 0.92);
    const wR = buildWheel(0.37, 0.22, accentColor);
    wR.position.set(0, 0.37, -0.82);
    g.add(frame, tank, fairing, windscreen, handlebar, hl, exhaust, seat, wF, wR);
    g.userData.wheels.push(wF, wR);
    return g;
  }

  if (vehicleId === 'royal_horse') {
    g.userData.category = 'horse';
    const coatMat = makeMat(0xf8f5ee, 0.08, 0.58);
    const goldMat = makeMat(0xf0c24b, 0.9, 0.2, { emissive: 0x3a2502, emissiveIntensity: 0.2 });
    const saddleMat = makeMat(0x8a1524, 0.28, 0.48);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.15, 8, 16), coatMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 1.38, 0);
    body.castShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), coatMat);
    chest.position.set(0, 1.42, 0.62);
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12), coatMat);
    rump.position.set(0, 1.4, -0.6);
    const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.72, 16), saddleMat);
    saddle.rotation.x = Math.PI / 2;
    saddle.scale.set(1.0, 1.0, 0.42);
    saddle.position.set(0, 1.66, 0.05);
    const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.8), goldMat);
    saddleTrim.position.set(0, 1.72, 0.05);
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.68, 6, 12), coatMat);
    neck.position.set(0, 1.98, 0.92);
    neck.rotation.x = 0.45;
    neck.castShadow = true;
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.44, 6, 12), coatMat);
    head.position.set(0, 2.34, 1.3);
    head.rotation.x = 1.92;
    head.castShadow = true;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 8), coatMat);
    earL.position.set(-0.11, 2.58, 1.15);
    const earR = earL.clone(); earR.position.x = 0.11;
    const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.74, 6, 10), goldMat);
    mane.position.set(0, 2.1, 0.72);
    mane.rotation.x = 0.45;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.88, 10), goldMat);
    tail.position.set(0, 1.24, -1.12);
    tail.rotation.x = 0.44;
    g.add(body, chest, rump, saddle, saddleTrim, neck, head, earL, earR, mane, tail);

    const legCoords = [
      [-0.25, 1.08, 0.66], [0.25, 1.08, 0.66],
      [-0.25, 1.08, -0.66], [0.25, 1.08, -0.66],
    ];
    for (const [x, y, z] of legCoords) {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, y, z);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.78, 6, 10), coatMat);
      leg.position.y = -0.46;
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.12, 10), goldMat);
      hoof.position.y = -0.96;
      legPivot.add(leg, hoof);
      g.add(legPivot);
      g.userData.legs.push(legPivot);
    }
    return g;
  }

  if (vehicleId === 'prop_plane') {
    g.userData.category = 'plane';
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 6.2, 12), bodyMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 1.6;
    fuselage.castShadow = true;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 1.55), bodyMat);
    wing.position.set(0, 1.65, 0.45);
    wing.castShadow = true;
    const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(9.64, 0.16, 0.28), accentMat);
    wingTrim.position.set(0, 1.65, 1.08);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.65, 1.9), glassMat);
    canopy.position.set(0, 2.15, 0.1);
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.75), accentMat);
    hTail.position.set(0, 1.72, -2.7);
    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.9), bodyMat);
    vTail.position.set(0, 2.3, -2.7);
    const propGroup = new THREE.Group();
    propGroup.position.set(0, 1.6, 3.22);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.08), carbonMat);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.08), carbonMat);
    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 12), accentMat);
    hub.rotation.x = Math.PI / 2;
    propGroup.add(p1, p2, hub);
    const gL = buildWheel(0.32, 0.16, accentColor); gL.position.set(-1.3, 0.52, 0.7);
    const gR = buildWheel(0.32, 0.16, accentColor); gR.position.set(1.3, 0.52, 0.7);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.12), carbonMat); strutL.position.set(-1.0, 1.05, 0.7); strutL.rotation.z = -0.35;
    const strutR = strutL.clone(); strutR.position.x = 1.0; strutR.rotation.z = 0.35;
    g.add(fuselage, wing, wingTrim, canopy, hTail, vTail, propGroup, gL, gR, strutL, strutR);
    g.userData.rotors.push({ mesh: propGroup, axis: 'z', speed: 24 });
    return g;
  }

  if (vehicleId === 'fighter_jet' || vehicleId === 'emerald_royal_jet') {
    g.userData.category = 'jet';
    const jetMat = vehicleId === 'emerald_royal_jet' ? makeMat(0x0c6b47, 0.9, 0.16) : bodyMat;
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 8.2, 12), jetMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.y = 1.5;
    fuse.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 12), accentMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.5, 4.9);
    const deltaW = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 3.8), jetMat);
    deltaW.position.set(0, 1.4, -0.9);
    deltaW.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.58, 2.4), glassMat);
    canopy.position.set(0, 2.02, 1.3);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 1.55), accentMat);
    finL.position.set(-1.1, 2.35, -3.0);
    finL.rotation.z = 0.25;
    const finR = finL.clone(); finR.position.x = 1.1; finR.rotation.z = -0.25;
    const burnMat = new THREE.MeshBasicMaterial({ color: 0x38d8ff, transparent: true, opacity: 0.88 });
    const burnL = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.6, 10), burnMat);
    burnL.rotation.x = -Math.PI / 2;
    burnL.position.set(-0.42, 1.5, -5.2);
    const burnR = burnL.clone(); burnR.position.x = 0.42;
    g.add(fuse, nose, deltaW, canopy, finL, finR, burnL, burnR);
    g.userData.afterburners = [burnL, burnR];
    return g;
  }

  if (vehicleId === 'royal_heli') {
    g.userData.category = 'heli';
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 3.8), bodyMat);
    cabin.position.set(0, 1.8, 0.2);
    cabin.castShadow = true;
    const bubble = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 1.6), glassMat);
    bubble.position.set(0, 1.85, 1.65);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 4.4), accentMat);
    boom.position.set(0, 1.9, -3.4);
    const skidL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8), carbonMat);
    skidL.rotation.x = Math.PI / 2;
    skidL.position.set(-1.1, 0.3, 0.2);
    const skidR = skidL.clone(); skidR.position.x = 1.1;
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.95, 0.1);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.08, 0.35), carbonMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 9.6), accentMat);
    mainRotor.add(b1, b2);
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.34, 2.05, -5.4);
    tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.18), accentMat));
    g.add(cabin, bubble, boom, skidL, skidR, mainRotor, tailRotor);
    g.userData.rotors.push({ mesh: mainRotor, axis: 'y', speed: 18 }, { mesh: tailRotor, axis: 'x', speed: 24 });
    return g;
  }

  // Default: sculpted luxury supercar / hypercar / traffic sedan
  const isHyper = vehicleId === 'lion_hypercar' || vehicleId === 'diamond_crown_hyper' || vehicleId === 'diamond_supercar';
  const baseH = isHyper ? 0.56 : 0.68;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.12, baseH, 4.7), bodyMat);
  body.position.set(0, 0.64, 0);
  body.castShadow = true;
  const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.32, 1.55), bodyMat);
  noseSlope.position.set(0, 0.72, 1.6);
  noseSlope.rotation.x = 0.14;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, isHyper ? 0.52 : 0.62, 2.15), glassMat);
  cabin.position.set(0, isHyper ? 1.12 : 1.24, -0.18);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.1, 1.65), isHyper ? accentMat : bodyMat);
  roofCap.position.set(0, isHyper ? 1.38 : 1.56, -0.2);

  // Scissor doors for intro swagger!
  const doorL = new THREE.Group();
  doorL.position.set(-1.02, 0.92, 0.7);
  const dMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 1.55), bodyMat);
  dMeshL.position.set(0, 0, -0.78);
  doorL.add(dMeshL);
  const doorR = new THREE.Group();
  doorR.position.set(1.02, 0.92, 0.7);
  const dMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 1.55), bodyMat);
  dMeshR.position.set(0, 0, -0.78);
  doorR.add(dMeshR);

  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 4.72), accentMat);
  goldStripe.position.set(0, 0.94, 0);
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), headlightMat);
  hlL.position.set(-0.72, 0.74, 2.34);
  const hlR = hlL.clone(); hlR.position.x = 0.72;
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.13, 0.08), tailMat);
  tailBar.position.set(0, 0.78, -2.35);

  g.add(body, noseSlope, cabin, roofCap, doorL, doorR, goldStripe, hlL, hlR, tailBar);
  g.userData.doors = [doorL, doorR];

  if (isHyper) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.08, 0.42), accentMat);
    wing.position.set(0, 1.24, -2.18);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.25), carbonMat);
    pL.position.set(-0.62, 1.05, -2.15);
    const pR = pL.clone(); pR.position.x = 0.62;
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), accentMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.68, -2.36);
    g.add(wing, pL, pR, emblem);
  }

  const wCoords = [
    [-1.08, 0.38, 1.44], [1.08, 0.38, 1.44],
    [-1.08, 0.38, -1.36], [1.08, 0.38, -1.36],
  ];
  for (const [x, y, z] of wCoords) {
    const w = buildWheel(0.38, 0.32, accentColor);
    w.position.set(x, y, z);
    g.add(w);
    g.userData.wheels.push(w);
  }
  return g;
}
