export class RoyalAudio {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = muted;
    this.master = null;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineMode = 'off';
    this.sirenTimer = 0;
    this.hoofTimer = 0;
    this.rotorTimer = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc.frequency.value = 55;
      this.engineOsc2.frequency.value = 110;
      this.engineOsc.connect(filter);
      this.engineOsc2.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      this.engineOsc2.start();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.04);
    }
  }

  updateVehicle(mode, speedRatio, dt, boosting = false) {
    if (!this.ctx || !this.engineGain || this.muted) return;
    const t = this.ctx.currentTime;
    const sr = Math.max(0, Math.min(1.3, speedRatio));
    if (mode === 'car') {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc.frequency.setTargetAtTime(52 + sr * 135 + (boosting ? 35 : 0), t, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(104 + sr * 255 + (boosting ? 60 : 0), t, 0.06);
      this.engineGain.gain.setTargetAtTime(0.09 + sr * 0.14, t, 0.08);
    } else if (mode === 'bike') {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'square';
      this.engineOsc.frequency.setTargetAtTime(95 + sr * 260 + (boosting ? 60 : 0), t, 0.05);
      this.engineOsc2.frequency.setTargetAtTime(190 + sr * 520, t, 0.05);
      this.engineGain.gain.setTargetAtTime(0.08 + sr * 0.12, t, 0.08);
    } else if (mode === 'plane') {
      this.engineOsc.type = 'triangle';
      this.engineOsc2.type = 'sawtooth';
      this.engineOsc.frequency.setTargetAtTime(64 + sr * 48, t, 0.1);
      this.engineOsc2.frequency.setTargetAtTime(32 + sr * 24, t, 0.1);
      this.engineGain.gain.setTargetAtTime(0.11 + sr * 0.08, t, 0.1);
    } else if (mode === 'jet') {
      this.engineOsc.type = 'sawtooth';
      this.engineOsc2.type = 'sine';
      this.engineOsc.frequency.setTargetAtTime(120 + sr * 180 + (boosting ? 140 : 0), t, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(240 + sr * 340 + (boosting ? 220 : 0), t, 0.08);
      this.engineGain.gain.setTargetAtTime(0.1 + sr * 0.14 + (boosting ? 0.08 : 0), t, 0.08);
    } else if (mode === 'heli') {
      this.engineGain.gain.setTargetAtTime(0.04, t, 0.1);
      this.rotorTimer -= dt;
      if (this.rotorTimer <= 0) {
        this.rotorTimer = 0.11;
        this.playPulse(58, 0.07, 0.13, 'triangle');
      }
    } else if (mode === 'horse') {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      if (sr > 0.12) {
        this.hoofTimer -= dt;
        if (this.hoofTimer <= 0) {
          this.hoofTimer = Math.max(0.14, 0.36 - sr * 0.22);
          this.playPulse(135, 0.04, 0.11, 'square');
        }
      }
    } else {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
    }
  }

  playPulse(freq, dur, vol, type = 'sine', endFreq = null) {
    if (!this.ctx || this.muted || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playClick() {
    this.unlock();
    this.playPulse(680, 0.055, 0.18, 'triangle', 420);
  }

  playCountdown(go = false) {
    this.unlock();
    this.playPulse(go ? 880 : 440, go ? 0.32 : 0.15, 0.3, 'triangle', go ? 1174 : 440);
  }

  playCheckpoint() {
    this.playPulse(660, 0.09, 0.24, 'triangle', 990);
  }

  playMoneyRain() {
    this.unlock();
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      setTimeout(() => this.playPulse(f, 0.16, 0.18, 'sine', f * 1.15), idx * 55);
    });
  }

  playRoar() {
    this.unlock();
    this.playPulse(165, 0.55, 0.38, 'sawtooth', 52);
    this.playPulse(92, 0.65, 0.32, 'triangle', 38);
  }

  playGavel() {
    this.unlock();
    this.playPulse(190, 0.09, 0.42, 'square', 60);
    setTimeout(() => this.playPulse(170, 0.09, 0.34, 'square', 55), 140);
  }

  playIntroBeat() {
    this.unlock();
    const notes = [110, 110, 130.8, 98, 110, 146.8, 130.8, 82.4];
    notes.forEach((f, i) => {
      setTimeout(() => {
        this.playPulse(f, 0.26, 0.32, 'sawtooth', f * 0.5);
        if (i % 2 === 0) this.playPulse(55, 0.18, 0.35, 'sine', 28);
      }, i * 320);
    });
  }

  playWinFanfare() {
    this.unlock();
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      setTimeout(() => this.playPulse(f, 0.45, 0.26, 'triangle', f * 1.02), i * 110);
    });
  }

  playShutter() {
    this.unlock();
    this.playPulse(1200, 0.04, 0.22, 'square', 220);
  }

  updateSiren(active, dt) {
    if (!active || !this.ctx || this.muted) return;
    this.sirenTimer -= dt;
    if (this.sirenTimer <= 0) {
      this.sirenTimer = 0.7;
      this.playPulse(640, 0.32, 0.09, 'triangle', 880);
      setTimeout(() => this.playPulse(880, 0.32, 0.09, 'triangle', 640), 340);
    }
  }
}
