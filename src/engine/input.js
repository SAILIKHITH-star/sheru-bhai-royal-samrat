export function createInputController(canvas) {
  const keys = {
    up: false, down: false, left: false, right: false,
    boost: false, jump: false, climb: false, dive: false,
  };
  const touch = {
    up: false, down: false, left: false, right: false,
    boost: false, jump: false, climb: false, dive: false,
  };
  let orbitYaw = 0;
  let orbitPitch = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const actions = {};

  const mapKey = (code, isDown) => {
    switch (code) {
      case 'KeyW': case 'ArrowUp': keys.up = isDown; break;
      case 'KeyS': case 'ArrowDown': keys.down = isDown; break;
      case 'KeyA': case 'ArrowLeft': keys.left = isDown; break;
      case 'KeyD': case 'ArrowRight': keys.right = isDown; break;
      case 'ShiftLeft': case 'ShiftRight': keys.boost = isDown; break;
      case 'Space': keys.jump = isDown; keys.boost = isDown; break;
      case 'KeyQ': keys.climb = isDown; break;
      case 'KeyE': keys.dive = isDown; break;
      case 'KeyF': if (isDown && actions.exit) actions.exit(); break;
      case 'KeyM': if (isDown && actions.moneyRain) actions.moneyRain(); break;
      case 'KeyP': case 'Tab':
        if (isDown && actions.phone) {
          actions.phone();
          return true;
        }
        break;
      case 'KeyC': if (isDown && actions.camera) actions.camera(); break;
      case 'Escape': if (isDown && actions.pause) actions.pause(); break;
      default: break;
    }
    return false;
  };

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    mapKey(e.code, true);
  });
  window.addEventListener('keyup', (e) => mapKey(e.code, false));

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    orbitYaw -= dx * 0.006;
    orbitPitch = Math.max(-0.5, Math.min(0.85, orbitPitch + dy * 0.004));
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  return {
    getState() {
      return {
        up: keys.up || touch.up,
        down: keys.down || touch.down,
        left: keys.left || touch.left,
        right: keys.right || touch.right,
        boost: keys.boost || touch.boost,
        jump: keys.jump || touch.jump,
        climb: keys.climb || touch.climb,
        dive: keys.dive || touch.dive,
      };
    },
    setTouch(name, value) {
      if (name in touch) touch[name] = Boolean(value);
    },
    clearTouch() {
      Object.keys(touch).forEach((k) => { touch[k] = false; });
    },
    getOrbit() {
      if (!dragging) {
        orbitYaw *= 0.94;
        orbitPitch *= 0.94;
      }
      return { yaw: orbitYaw, pitch: orbitPitch };
    },
    onAction(name, fn) {
      actions[name] = fn;
    },
  };
}
