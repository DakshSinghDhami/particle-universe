import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ParticleSystem, PresetType } from './particles';
import { PresetsUI } from './PresetsUI';
import './style.css';

// ─── Performance Detection ─────────────────────────────────────────────

type QualityLevel = 'ultra' | 'high' | 'medium' | 'low';

interface QualitySettings {
  level: QualityLevel;
  pixelRatio: number;
  maxParticles: number;
  bgStars: number;
  antialias: boolean;
  particleSize: number;
}

const QUALITY_PRESETS: Record<QualityLevel, QualitySettings> = {
  ultra: { level: 'ultra', pixelRatio: 2, maxParticles: 20000, bgStars: 5000, antialias: true, particleSize: 4 },
  high: { level: 'high', pixelRatio: 1.5, maxParticles: 10000, bgStars: 3000, antialias: true, particleSize: 3 },
  medium: { level: 'medium', pixelRatio: 1, maxParticles: 4000, bgStars: 1500, antialias: false, particleSize: 2.5 },
  low: { level: 'low', pixelRatio: 0.75, maxParticles: 1500, bgStars: 500, antialias: false, particleSize: 2 },
};

function detectPerformance(): QualityLevel {
  const ua = navigator.userAgent;
  const mem = (navigator as any).deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Mobi|Android|iPhone/i.test(ua);
  const isLowEnd = mem <= 2 || cores <= 2;
  const isMidRange = mem <= 4 || cores <= 4;

  if (isMobile && isLowEnd) return 'low';
  if (isMobile || isMidRange) return 'medium';
  if (mem >= 8 && cores >= 8) return 'ultra';
  return 'high';
}

let quality: QualitySettings = QUALITY_PRESETS[detectPerformance()];
let qualityLevel: QualityLevel = quality.level;

// ─── Scene Setup ───────────────────────────────────────────────────────────

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a12);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 4, 16);

const renderer = new THREE.WebGLRenderer({
  antialias: quality.antialias,
  alpha: false,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
renderer.setClearColor(0x0a0a12, 1);
document.body.appendChild(renderer.domElement);

// ─── Controls ──────────────────────────────────────────────────────────────

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.5;
controls.minDistance = 3;
controls.maxDistance = 40;
controls.target.set(0, 0, 0);

// ─── Background Stars ──────────────────────────────────────────────────────

function createBackgroundStars(count: number): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const radius = 50 + Math.random() * 150;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i3 + 2] = radius * Math.cos(phi);
    const brightness = 0.3 + Math.random() * 0.7;
    colors[i3] = brightness;
    colors[i3 + 1] = brightness;
    colors[i3 + 2] = brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.15,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const stars = new THREE.Points(geometry, material);
  scene.add(stars);
  return stars;
}

const bgStars = createBackgroundStars(quality.bgStars);

// ─── Particle System ───────────────────────────────────────────────────────

const particleSystem = new ParticleSystem(scene, { count: quality.maxParticles });
const presetsUI = new PresetsUI({
  onPresetChange: (preset: PresetType) => {
    particleSystem.setPreset(preset);
  },
  onConfigChange: (config: any) => {
    const c: any = {};
    if (config.color1) {
      particleSystem.setColors(
        config.color1 || '#ff6b6b',
        config.color2 || '#48dbfb',
        config.color3 || '#ffd93d',
      );
    }
    if (config.size !== undefined) c.size = config.size;
    if (config.speed !== undefined) c.speed = config.speed;
    if (config.spread !== undefined) c.spread = config.spread;
    if (config.count !== undefined) c.count = config.count;
    particleSystem.update(c, true);
  },
  onSpawnBurst: () => {
    particleSystem.spawnBurst(new THREE.Vector3(0, 0, 0));
  },
  onResetCamera: () => {
    camera.position.set(0, 4, 16);
    controls.target.set(0, 0, 0);
    controls.update();
  },
  onQualityChange: (level: QualityLevel) => {
    quality = QUALITY_PRESETS[level];
    qualityLevel = level;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
    particleSystem.resize(quality.maxParticles);
    presetsUI.updateParticleCount(particleSystem.getParticleCount());
  },
});

// ─── Hero Background Dots ──────────────────────────────────────────────────

function createHeroBgDots(): void {
  const container = document.getElementById('hero-bg-particles');
  if (!container) return;
  const count = qualityLevel === 'low' ? 30 : qualityLevel === 'medium' ? 50 : 80;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'hero-bg-dot';
    dot.style.left = `${Math.random() * 100}%`;
    dot.style.top = `${Math.random() * 100}%`;
    dot.style.setProperty('--duration', `${2 + Math.random() * 4}s`);
    dot.style.setProperty('--delay', `${Math.random() * 5}s`);
    dot.style.setProperty('--max-opacity', `${0.3 + Math.random() * 0.5}`);
    dot.style.width = `${1 + Math.random() * 3}px`;
    dot.style.height = dot.style.width;
    container.appendChild(dot);
  }
}
createHeroBgDots();

// ─── Click Burst ───────────────────────────────────────────────────────────

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

renderer.domElement.addEventListener('click', (event: MouseEvent) => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const intersection = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, intersection);
  if (intersection) {
    intersection.x += (Math.random() - 0.5) * 2;
    intersection.y += (Math.random() - 0.5) * 2;
    intersection.z += (Math.random() - 0.5) * 2;
    particleSystem.spawnBurst(intersection);
  }
});

// ─── Resize ────────────────────────────────────────────────────────────────

function onResize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
}
window.addEventListener('resize', onResize);

// ─── FPS-based Auto Quality ───────────────────────────────────────────────

let fpsValues: number[] = [];
const FPS_SAMPLE_SIZE = 30;

function autoAdjustQuality(currentFps: number): void {
  fpsValues.push(currentFps);
  if (fpsValues.length > FPS_SAMPLE_SIZE) fpsValues.shift();
  if (fpsValues.length < 10) return;

  const avgFps = fpsValues.reduce((a, b) => a + b, 0) / fpsValues.length;
  const levels: QualityLevel[] = ['ultra', 'high', 'medium', 'low'];
  const currentIdx = levels.indexOf(qualityLevel);

  if (avgFps < 20 && currentIdx < 3) {
    // Drop to next level
    const newLevel = levels[currentIdx + 1];
    quality = QUALITY_PRESETS[newLevel];
    qualityLevel = newLevel;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
    particleSystem.resize(quality.maxParticles);
    presetsUI.updateParticleCount(particleSystem.getParticleCount());
    presetsUI.updateQuality(newLevel);
    fpsValues = [];
  } else if (avgFps > 50 && currentIdx > 0 && fpsValues.length >= FPS_SAMPLE_SIZE) {
    // Try to go up a level
    const newLevel = levels[currentIdx - 1];
    quality = QUALITY_PRESETS[newLevel];
    qualityLevel = newLevel;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.pixelRatio));
    particleSystem.resize(quality.maxParticles);
    presetsUI.updateParticleCount(particleSystem.getParticleCount());
    presetsUI.updateQuality(newLevel);
    fpsValues = [];
  }
}

// ─── Animation Loop ────────────────────────────────────────────────────────

let frameCount = 0;
let lastFpsUpdate = performance.now();

function animate(): void {
  requestAnimationFrame(animate);
  controls.update();
  bgStars.rotation.y += 0.0001;
  bgStars.rotation.x += 0.00005;
  particleSystem.update();
  renderer.render(scene, camera);

  frameCount++;
  const now = performance.now();
  if (now - lastFpsUpdate >= 1000) {
    const fps = frameCount / ((now - lastFpsUpdate) / 1000);
    presetsUI.updateFPS(fps);
    presetsUI.updateParticleCount(particleSystem.getParticleCount());
    autoAdjustQuality(fps);
    frameCount = 0;
    lastFpsUpdate = now;
  }
}

animate();
