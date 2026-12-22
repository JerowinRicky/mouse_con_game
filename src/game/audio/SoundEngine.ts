export interface AudioVolumes {
  master: number;
  environment: number;
  vehicles: number;
  character: number;
  ui: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private volumes: AudioVolumes = {
    master: 0.7,
    environment: 0.5,
    vehicles: 0.65,
    character: 0.6,
    ui: 0.55,
  };
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private hornOsc: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  getVolumes(): AudioVolumes {
    return { ...this.volumes };
  }

  setVolume(channel: keyof AudioVolumes, value: number): void {
    this.volumes[channel] = Math.max(0, Math.min(1, value));
  }

  playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.06);

    const vol = this.volumes.master * this.volumes.ui * 0.12;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.075);
  }

  updateEngine(active: boolean, speedMs: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (active && !this.engineOsc) {
      this.engineOsc = ctx.createOscillator();
      this.engineGain = ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
    }

    if (this.engineOsc && this.engineGain) {
      const targetVol = active ? this.volumes.master * this.volumes.vehicles * 0.05 : 0;
      const targetFreq = 52 + Math.min(180, Math.abs(speedMs) * 3.2);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
      this.engineGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.08);
    }
  }

  setHorn(active: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (active && !this.hornOsc) {
      this.hornOsc = ctx.createOscillator();
      this.hornGain = ctx.createGain();
      this.hornOsc.type = 'triangle';
      this.hornOsc.frequency.value = 340;
      this.hornGain.gain.value = this.volumes.master * this.volumes.vehicles * 0.12;
      this.hornOsc.connect(this.hornGain);
      this.hornGain.connect(ctx.destination);
      this.hornOsc.start();
    } else if (!active && this.hornOsc) {
      this.hornOsc.stop();
      this.hornOsc.disconnect();
      this.hornGain?.disconnect();
      this.hornOsc = null;
      this.hornGain = null;
    }
  }
}

export const soundEngine = new SoundEngine();
