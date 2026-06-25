import * as THREE from 'three';

export type PresetType = 'galaxy' | 'fireworks' | 'tornado' | 'explosion' | 'nebula';

export interface ParticleConfig {
  count: number;
  size: number;
  speed: number;
  spread: number;
  color1: THREE.Color;
  color2: THREE.Color;
  color3: THREE.Color;
}

interface ParticleState {
  velocities: THREE.Vector3[];
  basePositions: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  sizes: Float32Array;
  colors: Float32Array;
}

const DEFAULT_CONFIG: ParticleConfig = {
  count: 5000,
  size: 3.0,
  speed: 1.0,
  spread: 1.0,
  color1: new THREE.Color('#ff6b6b'),
  color2: new THREE.Color('#48dbfb'),
  color3: new THREE.Color('#ffd93d'),
};

export class ParticleSystem {
  private scene: THREE.Scene;
  private points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private state: ParticleState;
  private config: ParticleConfig;
  private preset: PresetType = 'galaxy';
  private clock: THREE.Clock;
  private time: number = 0;

  // For burst spawning
  private burstQueue: THREE.Vector3[] = [];

  constructor(scene: THREE.Scene, config: Partial<ParticleConfig> = {}) {
    this.scene = scene;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.clock = new THREE.Clock();

    // Geometry
    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.config.count * 3);
    const colors = new Float32Array(this.config.count * 3);
    const sizes = new Float32Array(this.config.count);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Material
    this.material = new THREE.PointsMaterial({
      size: this.config.size,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    this.state = {
      velocities: [],
      basePositions: new Float32Array(this.config.count * 3),
      life: new Float32Array(this.config.count),
      maxLife: new Float32Array(this.config.count),
      sizes: sizes,
      colors: colors,
    };

    this.initParticles();
  }

  private initParticles(): void {
    const position = this.geometry.attributes.position.array as Float32Array;
    const color = this.geometry.attributes.color.array as Float32Array;
    const size = this.geometry.attributes.size.array as Float32Array;

    for (let i = 0; i < this.config.count; i++) {
      const i3 = i * 3;
      const radius = Math.random() * 10;

      // Spiral distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      position[i3] = radius * Math.sin(phi) * Math.cos(theta);
      position[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.3;
      position[i3 + 2] = radius * Math.cos(phi);

      this.state.basePositions[i3] = position[i3];
      this.state.basePositions[i3 + 1] = position[i3 + 1];
      this.state.basePositions[i3 + 2] = position[i3 + 2];

      size[i] = this.config.size * (0.3 + Math.random() * 0.7);
      this.state.sizes[i] = size[i];

      color[i3] = this.config.color1.r + Math.random() * 0.3;
      color[i3 + 1] = this.config.color1.g + Math.random() * 0.2;
      color[i3 + 2] = this.config.color1.b + Math.random() * 0.2;

      this.state.velocities.push(new THREE.Vector3(
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
      ));

      this.state.life[i] = Math.random();
      this.state.maxLife[i] = 2 + Math.random() * 3;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
  }

  setPreset(preset: PresetType): void {
    this.preset = preset;
    this.time = 0;
    this.applyPreset();
  }

  private applyPreset(): void {
    const position = this.geometry.attributes.position.array as Float32Array;
    const color = this.geometry.attributes.color.array as Float32Array;
    const size = this.geometry.attributes.size.array as Float32Array;
    const count = this.config.count;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      let x = 0, y = 0, z = 0;
      const spread = this.config.spread;

      switch (this.preset) {
        case 'galaxy': {
          const armCount = 4;
          const arm = Math.floor(Math.random() * armCount);
          const angle = (arm / armCount) * Math.PI * 2 + Math.random() * 0.4;
          const radius = Math.pow(Math.random(), 0.6) * 15 * spread;
          const armOffset = angle + radius * 0.15;
          const scatter = radius * 0.08 + 0.1;
          x = Math.cos(armOffset) * radius + (Math.random() - 0.5) * scatter;
          z = Math.sin(armOffset) * radius + (Math.random() - 0.5) * scatter;
          y = (Math.random() - 0.5) * 0.5 * spread;
          break;
        }
        case 'fireworks': {
          const burstRadius = Math.random() * 8 * spread;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          x = burstRadius * Math.sin(phi) * Math.cos(theta);
          y = burstRadius * Math.sin(phi) * Math.sin(theta);
          z = burstRadius * Math.cos(phi);
          break;
        }
        case 'tornado': {
          const t = Math.random() * Math.PI * 4;
          const height = (Math.random() - 0.5) * 20 * spread;
          const r = 0.5 + Math.abs(height) * 0.4 + Math.random() * 0.5;
          x = Math.cos(t) * r * spread;
          z = Math.sin(t) * r * spread;
          y = height;
          break;
        }
        case 'explosion': {
          const dir = new THREE.Vector3(
            Math.random() - 0.5,
            Math.random() - 0.5,
            Math.random() - 0.5,
          ).normalize();
          const dist = Math.pow(Math.random(), 0.3) * 12 * spread;
          x = dir.x * dist;
          y = dir.y * dist;
          z = dir.z * dist;
          break;
        }
        case 'nebula': {
          const radiusN = Math.pow(Math.random(), 0.5) * 14 * spread;
          const thetaN = Math.random() * Math.PI * 2;
          const phiN = Math.acos(2 * Math.random() - 1);
          const noise = 0.3 + Math.random() * 0.7;
          x = radiusN * Math.sin(phiN) * Math.cos(thetaN) * noise;
          y = radiusN * Math.sin(phiN) * Math.sin(thetaN) * noise * 0.4;
          z = radiusN * Math.cos(phiN) * noise;
          break;
        }
      }

      position[i3] = x;
      position[i3 + 1] = y;
      position[i3 + 2] = z;

      this.state.basePositions[i3] = x;
      this.state.basePositions[i3 + 1] = y;
      this.state.basePositions[i3 + 2] = z;

      // Reinitialize velocity
      this.state.velocities[i].set(
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
      );

      this.state.life[i] = Math.random();
      this.state.maxLife[i] = 2 + Math.random() * 3;

      // Colors based on preset
      const t = Math.random();
      let c: THREE.Color;
      if (t < 0.33) c = this.config.color1.clone();
      else if (t < 0.66) c = this.config.color2.clone();
      else c = this.config.color3.clone();

      if (this.preset === 'nebula') {
        c.multiplyScalar(0.5 + Math.random() * 0.5);
      } else if (this.preset === 'tornado') {
        c.lerp(new THREE.Color('#8b5cf6'), Math.random() * 0.5);
      } else if (this.preset === 'galaxy') {
        const dist = Math.sqrt(x * x + y * y + z * z);
        const mix = Math.min(dist / 12, 1);
        c.lerp(new THREE.Color('#c084fc'), mix * 0.5);
      }

      color[i3] = c.r;
      color[i3 + 1] = c.g;
      color[i3 + 2] = c.b;

      size[i] = this.config.size * (0.3 + Math.random() * 0.7);
      this.state.sizes[i] = size[i];
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
  }

  update(config?: Partial<ParticleConfig>, instant = false): void {
    if (config) {
      if (config.size !== undefined) {
        this.material.size = config.size * 0.5;
      }
      if (config.count !== undefined && config.count !== this.config.count) {
        this.resize(config.count);
      }
      Object.assign(this.config, config);
      if (instant) this.applyPreset();
    }

    const delta = this.clock.getDelta();
    this.time += delta;
    const position = this.geometry.attributes.position.array as Float32Array;
    const color = this.geometry.attributes.color.array as Float32Array;
    const count = this.config.count;
    const speed = this.config.speed;
    const spread = this.config.spread;

    // Process burst queue
    if (this.burstQueue.length > 0) {
      const burstPos = this.burstQueue.shift()!;
      for (let i = 0; i < 100 && i < count; i++) {
        const idx = Math.floor(Math.random() * count);
        const i3 = idx * 3;
        const dir = new THREE.Vector3(
          Math.random() - 0.5,
          Math.random() - 0.5,
          Math.random() - 0.5,
        ).normalize();
        const dist = Math.random() * 4;
        position[i3] = burstPos.x + dir.x * dist;
        position[i3 + 1] = burstPos.y + dir.y * dist;
        position[i3 + 2] = burstPos.z + dir.z * dist;
        this.state.velocities[idx].set(dir.x * 0.1, dir.y * 0.1, dir.z * 0.1);
      }
    }

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      this.state.life[i] -= delta;

      if (this.state.life[i] <= 0) {
        this.state.life[i] = this.state.maxLife[i] * (0.5 + Math.random() * 0.5);
        // Reset particle to new position based on preset
        const idx = Math.floor(Math.random() * count);
        this.state.basePositions[i3] = position[idx * 3];
        this.state.basePositions[i3 + 1] = position[idx * 3 + 1];
        this.state.basePositions[i3 + 2] = position[idx * 3 + 2];

        const t = Math.random();
        let c: THREE.Color;
        if (t < 0.33) c = this.config.color1.clone();
        else if (t < 0.66) c = this.config.color2.clone();
        else c = this.config.color3.clone();
        color[i3] = c.r;
        color[i3 + 1] = c.g;
        color[i3 + 2] = c.b;
      }

      const vel = this.state.velocities[i];
      const time = this.time;

      switch (this.preset) {
        case 'galaxy': {
          const dx = position[i3];
          const dz = position[i3 + 2];
          const dist = Math.sqrt(dx * dx + dz * dz) + 0.01;
          const angle = Math.atan2(dz, dx);
          const speed2 = 0.3 / (1 + dist * 0.1);
          position[i3] += Math.cos(angle + speed2 * speed * 0.5) * speed2 * speed * 0.1 - dx * 0.002;
          position[i3 + 2] += Math.sin(angle + speed2 * speed * 0.5) * speed2 * speed * 0.1 - dz * 0.002;
          position[i3 + 1] += Math.sin(time * 0.5 + i * 0.01) * 0.002 * speed;
          break;
        }
        case 'fireworks': {
          position[i3] += vel.x * speed * 0.5;
          position[i3 + 1] += vel.y * speed * 0.5 - 0.002 * speed;
          position[i3 + 2] += vel.z * speed * 0.5;
          vel.multiplyScalar(0.998);
          break;
        }
        case 'tornado': {
          const x = position[i3];
          const z = position[i3 + 2];
          const angle = Math.atan2(z, x) + 0.02 * speed;
          const r = Math.sqrt(x * x + z * z);
          const targetR = 0.3 + Math.abs(position[i3 + 1]) * 0.15 * spread;
          const newR = r + (targetR - r) * 0.01;
          position[i3] = Math.cos(angle) * newR + Math.sin(time * 2 + i) * 0.01;
          position[i3 + 2] = Math.sin(angle) * newR + Math.cos(time * 2 + i) * 0.01;
          position[i3 + 1] += Math.sin(time + i * 0.01) * 0.01 * speed;
          if (position[i3 + 1] > 10 * spread) position[i3 + 1] = -10 * spread;
          if (position[i3 + 1] < -10 * spread) position[i3 + 1] = 10 * spread;
          break;
        }
        case 'explosion': {
          position[i3] += vel.x * speed;
          position[i3 + 1] += vel.y * speed;
          position[i3 + 2] += vel.z * speed;
          vel.multiplyScalar(0.995);
          // Fade out
          const dist2 = Math.sqrt(
            position[i3] ** 2 + position[i3 + 1] ** 2 + position[i3 + 2] ** 2,
          );
          if (dist2 > 15 * spread) {
            const resetDir = new THREE.Vector3(
              Math.random() - 0.5,
              Math.random() - 0.5,
              Math.random() - 0.5,
            ).normalize();
            const resetDist = Math.random() * 2;
            position[i3] = resetDir.x * resetDist;
            position[i3 + 1] = resetDir.y * resetDist;
            position[i3 + 2] = resetDir.z * resetDist;
            vel.set(
              (Math.random() - 0.5) * 0.05,
              (Math.random() - 0.5) * 0.05,
              (Math.random() - 0.5) * 0.05,
            );
          }
          break;
        }
        case 'nebula': {
          const drift = 0.002 * speed;
          position[i3] += Math.sin(time * 0.3 + i * 0.01) * drift;
          position[i3 + 1] += Math.cos(time * 0.4 + i * 0.015) * drift * 0.5;
          position[i3 + 2] += Math.sin(time * 0.35 + i * 0.012) * drift;
          // Gentle pull back to base
          position[i3] += (this.state.basePositions[i3] - position[i3]) * 0.001;
          position[i3 + 1] += (this.state.basePositions[i3 + 1] - position[i3 + 1]) * 0.001;
          position[i3 + 2] += (this.state.basePositions[i3 + 2] - position[i3 + 2]) * 0.001;
          break;
        }
      }
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  spawnBurst(position: THREE.Vector3): void {
    this.burstQueue.push(position);
  }

  resize(newCount: number): void {
    const oldCount = this.config.count;
    this.config.count = newCount;

    const positions = new Float32Array(newCount * 3);
    const colors = new Float32Array(newCount * 3);
    const sizes = new Float32Array(newCount);

    // Copy old data
    const oldPos = this.geometry.attributes.position.array as Float32Array;
    const oldCol = this.geometry.attributes.color.array as Float32Array;
    const oldSize = this.geometry.attributes.size.array as Float32Array;

    const copyLen = Math.min(oldCount, newCount) * 3;
    for (let i = 0; i < copyLen; i++) {
      positions[i] = oldPos[i];
      colors[i] = oldCol[i];
    }
    for (let i = 0; i < Math.min(oldCount, newCount); i++) {
      sizes[i] = oldSize[i];
    }

    // Fill new particles
    for (let i = oldCount; i < newCount; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = Math.random() * 8;
      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = r * Math.cos(phi);
      colors[i3] = this.config.color1.r;
      colors[i3 + 1] = this.config.color1.g;
      colors[i3 + 2] = this.config.color1.b;
      sizes[i] = this.config.size;

      this.state.velocities.push(new THREE.Vector3(
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
      ));
      this.state.life = this.resizeArray(this.state.life, i, Math.random());
      this.state.maxLife = this.resizeArray(this.state.maxLife, i, 2 + Math.random() * 3);

      const i3base = i3;
      this.state.basePositions = this.resizeArray3(this.state.basePositions, i3, positions[i3]);
      this.state.basePositions = this.resizeArray3(this.state.basePositions, i3 + 1, positions[i3 + 1]);
      this.state.basePositions = this.resizeArray3(this.state.basePositions, i3 + 2, positions[i3 + 2]);
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;

    // Reset velocities array if needed
    if (newCount > oldCount) {
      // handled above
    }
  }

  private resizeArray(arr: Float32Array, newLen: number, fill: number): Float32Array {
    if (newLen < arr.length) return arr;
    const newArr = new Float32Array(newLen + 1);
    newArr.set(arr);
    newArr[newLen] = fill;
    return newArr;
  }

  private resizeArray3(arr: Float32Array, index: number, fill: number): Float32Array {
    if (index < arr.length) {
      arr[index] = fill;
      return arr;
    }
    const newArr = new Float32Array(arr.length + 3);
    newArr.set(arr);
    newArr[index] = fill;
    return newArr;
  }

  dispose(): void {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }

  getObject(): THREE.Points {
    return this.points;
  }

  getParticleCount(): number {
    return this.config.count;
  }

  setColors(c1: string, c2: string, c3: string): void {
    this.config.color1.set(c1);
    this.config.color2.set(c2);
    this.config.color3.set(c3);
    this.applyPreset();
  }
}
