import * as THREE from 'three';

export const QUALITY_PRESETS = {
  high: { pixelRatioCap: 1.75, shadowSize: 2048, antialias: true, shadows: true, trafficCount: 14, particles: 1.0 },
  medium: { pixelRatioCap: 1.25, shadowSize: 1024, antialias: true, shadows: true, trafficCount: 9, particles: 0.7 },
  low: { pixelRatioCap: 1.0, shadowSize: 512, antialias: false, shadows: false, trafficCount: 5, particles: 0.4 },
};

export function createSkyEnvTexture(renderer, mood = 'sunset') {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);

  if (mood === 'sunny') {
    grad.addColorStop(0.0, '#1f6bd6');
    grad.addColorStop(0.42, '#78b8f5');
    grad.addColorStop(0.55, '#f2e8d5');
    grad.addColorStop(0.65, '#3b7fa1');
    grad.addColorStop(1.0, '#182e3b');
  } else if (mood === 'night') {
    grad.addColorStop(0.0, '#040816');
    grad.addColorStop(0.45, '#102044');
    grad.addColorStop(0.56, '#2f3d66');
    grad.addColorStop(0.7, '#0f1628');
    grad.addColorStop(1.0, '#06070c');
  } else if (mood === 'rain') {
    grad.addColorStop(0.0, '#2c3747');
    grad.addColorStop(0.46, '#5a6878');
    grad.addColorStop(0.58, '#87939e');
    grad.addColorStop(0.72, '#3a4a57');
    grad.addColorStop(1.0, '#1c242b');
  } else {
    // sunset (default golden-hour Mumbai luxury vibe)
    grad.addColorStop(0.0, '#1c3b73');
    grad.addColorStop(0.32, '#7c557d');
    grad.addColorStop(0.48, '#f09459');
    grad.addColorStop(0.55, '#ffd793');
    grad.addColorStop(0.66, '#5d6b80');
    grad.addColorStop(1.0, '#262321');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle glowing sun/moon disc for sharp car clearcoat reflections
  ctx.fillStyle = mood === 'night' ? 'rgba(205,225,255,0.85)' : 'rgba(255,245,210,0.95)';
  ctx.beginPath();
  ctx.arc(178, mood === 'sunny' ? 30 : 54, mood === 'night' ? 6 : 11, 0, Math.PI * 2);
  ctx.fill();

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.colorSpace = THREE.SRGBColorSpace;
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  const rt = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function createRenderer(canvas, initialQuality = 'high') {
  const preset = QUALITY_PRESETS[initialQuality] || QUALITY_PRESETS.high;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: preset.antialias,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true, // needed for Selfie Camera live capture
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = preset.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const applyQuality = (quality, sunLight = null) => {
    const p = QUALITY_PRESETS[quality] || QUALITY_PRESETS.high;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pixelRatioCap));
    renderer.shadowMap.enabled = p.shadows;
    if (sunLight) {
      sunLight.castShadow = p.shadows;
      if (sunLight.shadow.mapSize.x !== p.shadowSize) {
        sunLight.shadow.mapSize.set(p.shadowSize, p.shadowSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    }
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };

  const handleResize = (camera) => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  return { renderer, applyQuality, handleResize };
}
