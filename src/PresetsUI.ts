import { PresetType, ParticleConfig } from './particles';

export interface UICallbacks {
  onPresetChange: (preset: PresetType) => void;
  onConfigChange: (config: Partial<ParticleConfig>) => void;
  onSpawnBurst: () => void;
  onResetCamera: () => void;
  onQualityChange: (level: 'ultra' | 'high' | 'medium' | 'low') => void;
}

export class PresetsUI {
  private callbacks: UICallbacks;
  private presetButtons: Map<string, HTMLButtonElement> = new Map();
  private isVisible: boolean = false;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.setupEventListeners();
    this.setupQualitySelector();
  }

  private setupEventListeners(): void {
    // Preset buttons
    const presetBtns = document.querySelectorAll('.preset-btn');
    presetBtns.forEach((btn) => {
      const el = btn as HTMLButtonElement;
      const preset = el.dataset.preset;
      if (preset) {
        this.presetButtons.set(preset, el);
        el.addEventListener('click', () => {
          this.setActivePreset(preset as PresetType);
          this.callbacks.onPresetChange(preset as PresetType);
        });
      }
    });

    // Color inputs
    const color1 = document.getElementById('color-primary') as HTMLInputElement;
    const color2 = document.getElementById('color-secondary') as HTMLInputElement;
    const color3 = document.getElementById('color-accent') as HTMLInputElement;

    const updateColors = () => {
      this.callbacks.onConfigChange({
        ...this.getSliders(),
      });
    };

    color1?.addEventListener('input', updateColors);
    color2?.addEventListener('input', updateColors);
    color3?.addEventListener('input', updateColors);

    // Sliders
    const sizeSlider = document.getElementById('particle-size') as HTMLInputElement;
    const speedSlider = document.getElementById('particle-speed') as HTMLInputElement;
    const spreadSlider = document.getElementById('particle-spread') as HTMLInputElement;
    const countSlider = document.getElementById('particle-count') as HTMLInputElement;

    const sizeVal = document.getElementById('size-val');
    const speedVal = document.getElementById('speed-val');
    const spreadVal = document.getElementById('spread-val');
    const countVal = document.getElementById('count-val');

    const emitSliders = () => {
      this.callbacks.onConfigChange(this.getSliders());
    };

    sizeSlider?.addEventListener('input', () => {
      if (sizeVal) sizeVal.textContent = sizeSlider.value;
      emitSliders();
    });
    speedSlider?.addEventListener('input', () => {
      if (speedVal) speedVal.textContent = speedSlider.value;
      emitSliders();
    });
    spreadSlider?.addEventListener('input', () => {
      if (spreadVal) spreadVal.textContent = spreadSlider.value;
      emitSliders();
    });
    countSlider?.addEventListener('input', () => {
      if (countVal) countVal.textContent = (parseInt(countSlider.value) || 5000).toString();
      emitSliders();
    });

    // Action buttons
    const spawnBtn = document.getElementById('spawn-burst');
    spawnBtn?.addEventListener('click', () => this.callbacks.onSpawnBurst());
    const resetBtn = document.getElementById('reset-cam');
    resetBtn?.addEventListener('click', () => this.callbacks.onResetCamera());

    // Toggle UI
    const toggleBtn = document.getElementById('toggle-ui');
    toggleBtn?.addEventListener('click', () => this.togglePanel());

    // Hero overlay buttons
    const enterBtn = document.getElementById('enter-btn');
    const skipBtn = document.getElementById('skip-btn');
    enterBtn?.addEventListener('click', () => { this.hideHero(); this.showPanel(); });
    skipBtn?.addEventListener('click', () => { this.hideHero(); this.showPanel(); });
  }

  private setupQualitySelector(): void {
    const container = document.querySelector('.quality-selector');
    if (!container) return;
    container.querySelectorAll('.quality-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const level = (btn as HTMLElement).dataset.quality as 'ultra' | 'high' | 'medium' | 'low';
        if (level) {
          container.querySelectorAll('.quality-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.callbacks.onQualityChange(level);
        }
      });
    });
  }

  private getSliders(): Partial<ParticleConfig> {
    const sizeSlider = document.getElementById('particle-size') as HTMLInputElement;
    const speedSlider = document.getElementById('particle-speed') as HTMLInputElement;
    const spreadSlider = document.getElementById('particle-spread') as HTMLInputElement;
    const countSlider = document.getElementById('particle-count') as HTMLInputElement;
    const color1 = document.getElementById('color-primary') as HTMLInputElement;
    const color2 = document.getElementById('color-secondary') as HTMLInputElement;
    const color3 = document.getElementById('color-accent') as HTMLInputElement;
    return {
      size: parseFloat(sizeSlider?.value || '3'),
      speed: parseFloat(speedSlider?.value || '1'),
      spread: parseFloat(spreadSlider?.value || '1'),
      count: parseInt(countSlider?.value || '5000'),
      color1: color1?.value || '#ff6b6b',
      color2: color2?.value || '#48dbfb',
      color3: color3?.value || '#ffd93d',
    } as unknown as ParticleConfig;
  }

  setActivePreset(preset: PresetType): void {
    this.presetButtons.forEach((btn, key) => {
      btn.classList.toggle('active', key === preset);
    });
  }

  showPanel(): void {
    this.isVisible = true;
    const panel = document.getElementById('ui-panel');
    if (panel) panel.classList.remove('ui-hidden');
  }

  hidePanel(): void {
    this.isVisible = false;
    const panel = document.getElementById('ui-panel');
    if (panel) panel.classList.add('ui-hidden');
  }

  togglePanel(): void {
    if (this.isVisible) this.hidePanel();
    else this.showPanel();
  }

  private hideHero(): void {
    const overlay = document.getElementById('hero-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  updateFPS(fps: number): void {
    const el = document.getElementById('fps-counter');
    if (el) {
      el.textContent = `${Math.round(fps)} FPS`;
      el.style.color = fps < 20 ? '#ff4444' : fps < 40 ? '#ffaa00' : '#44ff44';
    }
  }

  updateParticleCount(count: number): void {
    const el = document.getElementById('particle-counter');
    if (el) el.textContent = `${count} particles`;
  }

  updateQuality(level: string): void {
    const container = document.querySelector('.quality-selector');
    if (container) {
      container.querySelectorAll('.quality-btn').forEach((b) => {
        b.classList.toggle('active', (b as HTMLElement).dataset.quality === level);
      });
    }
  }
}
