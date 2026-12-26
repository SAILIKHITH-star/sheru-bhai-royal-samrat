import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function configureRepeat(tex, rx = 1, ry = 1, isSRGB = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createTextures() {
  // 1. Asphalt with aggregate noise & yellow/white lane markings
  const roadC = makeCanvas(512, 512);
  const rctx = roadC.getContext('2d');
  rctx.fillStyle = '#2c2f36';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 34 + Math.floor(Math.random() * 30);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rctx.fillRect(x, y, 2, 2);
  }
  rctx.fillStyle = 'rgba(245,245,240,0.85)';
  rctx.fillRect(18, 0, 10, 512);
  rctx.fillRect(484, 0, 10, 512);
  rctx.fillStyle = 'rgba(235,192,70,0.92)';
  for (let y = 16; y < 512; y += 96) {
    rctx.fillRect(250, y, 12, 56);
  }
  const roadTex = configureRepeat(new THREE.CanvasTexture(roadC), 1, 16, true);

  // Asphalt bump map
  const bumpC = makeCanvas(256, 256);
  const bctx = bumpC.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 95 + Math.floor(Math.random() * 80);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = configureRepeat(new THREE.CanvasTexture(bumpC), 4, 32, false);

  // 2. White & gold veined marble for Royal Hill Mansion & Auction Hall
  const marbleC = makeCanvas(512, 512);
  const mctx = marbleC.getContext('2d');
  mctx.fillStyle = '#f5f2eb';
  mctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24; i++) {
    mctx.strokeStyle = i % 3 === 0 ? 'rgba(205,168,85,0.28)' : 'rgba(160,155,148,0.22)';
    mctx.lineWidth = 1 + Math.random() * 3.5;
    mctx.beginPath();
    let x = Math.random() * 512;
    let y = 0;
    mctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (Math.random() - 0.5) * 90;
      y += 56;
      mctx.lineTo(x, y);
    }
    mctx.stroke();
  }
  // Royal tile grid with subtle gold inlay
  mctx.strokeStyle = 'rgba(212,168,67,0.45)';
  mctx.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    mctx.beginPath(); mctx.moveTo(p, 0); mctx.lineTo(p, 512); mctx.stroke();
    mctx.beginPath(); mctx.moveTo(0, p); mctx.lineTo(512, p); mctx.stroke();
  }
  const marbleTex = configureRepeat(new THREE.CanvasTexture(marbleC), 4, 4, true);

  // 3. Turf / grass for island & Royal Derby Track
  const grassC = makeCanvas(512, 512);
  const gctx = grassC.getContext('2d');
  gctx.fillStyle = '#2d6b34';
  gctx.fillRect(0, 0, 512, 512);
  // Subtle mowed stripes
  for (let i = 0; i < 8; i++) {
    gctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    gctx.fillRect(0, i * 64, 512, 64);
  }
  for (let i = 0; i < 12000; i++) {
    const g = 88 + Math.floor(Math.random() * 48);
    gctx.fillStyle = `rgb(${32 + Math.floor(Math.random() * 20)},${g},${36})`;
    gctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 4);
  }
  const grassTex = configureRepeat(new THREE.CanvasTexture(grassC), 14, 14, true);

  // 4. Sandy beach
  const sandC = makeCanvas(512, 512);
  const sctx = sandC.getContext('2d');
  sctx.fillStyle = '#dcc18e';
  sctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10000; i++) {
    const v = 185 + Math.floor(Math.random() * 45);
    sctx.fillStyle = `rgb(${v},${v - 22},${v - 62})`;
    sctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const sandTex = configureRepeat(new THREE.CanvasTexture(sandC), 10, 10, true);

  // 5. Skyscraper lit glass facade
  const bldgC = makeCanvas(256, 512);
  const fctx = bldgC.getContext('2d');
  fctx.fillStyle = '#1e2c40';
  fctx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 28; row++) {
    for (let col = 0; col < 10; col++) {
      const lit = Math.random();
      if (lit > 0.55) {
        fctx.fillStyle = lit > 0.85 ? '#ffe3a3' : '#9ad3ff';
      } else {
        fctx.fillStyle = '#121d2d';
      }
      fctx.fillRect(10 + col * 24, 10 + row * 18, 16, 11);
    }
  }
  const buildingTex = configureRepeat(new THREE.CanvasTexture(bldgC), 1, 2, true);

  // 6. Airport Runway
  const runC = makeCanvas(512, 512);
  const ructx = runC.getContext('2d');
  ructx.fillStyle = '#25272d';
  ructx.fillRect(0, 0, 512, 512);
  ructx.fillStyle = '#f2f2ef';
  ructx.fillRect(14, 0, 12, 512);
  ructx.fillRect(486, 0, 12, 512);
  for (let y = 24; y < 512; y += 128) {
    ructx.fillRect(244, y, 24, 68);
  }
  // Piano keys near threshold
  for (let i = 0; i < 6; i++) {
    ructx.fillStyle = 'rgba(255,255,255,0.75)';
    ructx.fillRect(58 + i * 68, 440, 28, 52);
  }
  const runwayTex = configureRepeat(new THREE.CanvasTexture(runC), 1, 6, true);

  // 7. Dirt track for Royal Derby
  const dirtC = makeCanvas(512, 512);
  const dctx = dirtC.getContext('2d');
  dctx.fillStyle = '#8b5f39';
  dctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const r = 115 + Math.floor(Math.random() * 45);
    dctx.fillStyle = `rgb(${r},${Math.floor(r * 0.68)},${Math.floor(r * 0.42)})`;
    dctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
  }
  dctx.fillStyle = 'rgba(255,255,255,0.85)';
  dctx.fillRect(12, 0, 8, 512);
  dctx.fillRect(492, 0, 8, 512);
  const derbyTex = configureRepeat(new THREE.CanvasTexture(dirtC), 1, 10, true);

  // 8. Diamond faceted sparkle map
  const diamC = makeCanvas(256, 256);
  const dmctx = diamC.getContext('2d');
  dmctx.fillStyle = '#d9edff';
  dmctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const sz = 12 + Math.random() * 26;
    const b = 185 + Math.floor(Math.random() * 70);
    dmctx.fillStyle = `rgb(${b},${Math.min(255, b + 12)},255)`;
    dmctx.beginPath();
    dmctx.moveTo(x, y - sz * 0.6);
    dmctx.lineTo(x + sz * 0.5, y);
    dmctx.lineTo(x, y + sz * 0.6);
    dmctx.lineTo(x - sz * 0.5, y);
    dmctx.closePath();
    dmctx.fill();
  }
  const diamondTex = configureRepeat(new THREE.CanvasTexture(diamC), 2, 2, true);

  // 9. Carbon fiber weave
  const carbC = makeCanvas(128, 128);
  const cctx = carbC.getContext('2d');
  cctx.fillStyle = '#181a20';
  cctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      cctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#2b2f3a' : '#101216';
      cctx.fillRect(x, y, 6, 4);
    }
  }
  const carbonTex = configureRepeat(new THREE.CanvasTexture(carbC), 8, 8, true);

  // 10. Currency note texture for Money Rain
  const noteC = makeCanvas(128, 64);
  const nctx = noteC.getContext('2d');
  nctx.fillStyle = '#4f9c60';
  nctx.fillRect(0, 0, 128, 64);
  nctx.strokeStyle = '#e8c458';
  nctx.lineWidth = 4;
  nctx.strokeRect(4, 4, 120, 56);
  nctx.fillStyle = '#f8e69a';
  nctx.beginPath();
  nctx.arc(64, 32, 16, 0, Math.PI * 2);
  nctx.fill();
  nctx.fillStyle = '#1d4c2a';
  nctx.font = 'bold 14px sans-serif';
  nctx.textAlign = 'center';
  nctx.fillText('₹1T', 64, 37);
  const noteTex = new THREE.CanvasTexture(noteC);
  noteTex.colorSpace = THREE.SRGBColorSpace;

  return {
    roadTex,
    asphaltBump,
    marbleTex,
    grassTex,
    sandTex,
    buildingTex,
    runwayTex,
    derbyTex,
    diamondTex,
    carbonTex,
    noteTex,
  };
}
