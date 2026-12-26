import * as THREE from 'three';

export class IntroSequence {
  constructor(audio, onMoneyRain, onComplete) {
    this.audio = audio;
    this.onMoneyRain = onMoneyRain;
    this.onComplete = onComplete;
    this.time = 0;
    this.duration = 10.5;
    this.active = false;
    this.triggeredRain = false;
    this.triggeredRoar = false;
    this.caption = '';
  }

  start() {
    this.time = 0;
    this.active = true;
    this.triggeredRain = false;
    this.triggeredRoar = false;
    this.caption = 'Royal Hill Mansion • Marine City';
    this.audio.playIntroBeat();
  }

  skip() {
    if (!this.active) return;
    this.active = false;
    this.onComplete();
  }

  update(dt, camera, sheruMesh, heroCar, panthers) {
    if (!this.active) return;
    this.time += dt;

    // Smooth scissor-door swagger open between 2.8s and 7.2s
    const doorOpen = THREE.MathUtils.clamp((this.time - 2.6) / 1.4, 0, 1);
    if (heroCar?.userData?.doors?.length === 2) {
      heroCar.userData.doors[0].rotation.x = -doorOpen * 0.95;
      heroCar.userData.doors[1].rotation.x = -doorOpen * 0.95;
    }

    if (this.time < 3.2) {
      this.caption = 'Trillionaire Jet Arriving at Royal Hill…';
      const u = this.time / 3.2;
      camera.position.set(
        THREE.MathUtils.lerp(66, 22, u),
        THREE.MathUtils.lerp(28, 12.5, u),
        THREE.MathUtils.lerp(-140, -138, u)
      );
      camera.lookAt(0, 11, -162);
    } else if (this.time < 6.5) {
      this.caption = 'Bodyguard Convoy & Hypercar Ready';
      const u = (this.time - 3.2) / 3.3;
      camera.position.set(
        THREE.MathUtils.lerp(18, 5.2, u),
        THREE.MathUtils.lerp(10.5, 8.2, u),
        THREE.MathUtils.lerp(-136, -142, u)
      );
      camera.lookAt(0, 7.6, -152);
    } else if (this.time < this.duration) {
      if (!this.triggeredRoar) {
        this.triggeredRoar = true;
        this.audio.playRoar();
      }
      if (!this.triggeredRain && this.time > 7.1) {
        this.triggeredRain = true;
        this.onMoneyRain();
      }
      this.caption = '"Arban… Tarban… Poora Sheher Apna Hai!"';
      const u = (this.time - 6.5) / (this.duration - 6.5);
      camera.position.set(
        THREE.MathUtils.lerp(4.2, 8.8, u),
        THREE.MathUtils.lerp(8.2, 10.6, u),
        THREE.MathUtils.lerp(-142.5, -135, u)
      );
      camera.lookAt(0, 7.9, -151);
      if (sheruMesh?.userData?.parts?.leftArm) {
        sheruMesh.userData.parts.leftArm.rotation.x = -0.55 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
      }
    } else {
      this.active = false;
      this.onComplete();
    }

    // Subtle panther breathing idle
    panthers.forEach((p, i) => {
      if (p?.userData?.parts?.headGroup) {
        p.userData.parts.headGroup.rotation.y = Math.sin(this.time * 1.8 + i) * 0.14;
      }
    });
  }
}
