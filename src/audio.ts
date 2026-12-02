import sounds from './sound-assets';
import type { GameConfig } from './config';
import type { Game } from './engine';
import type { Point } from './types';

type LoopName = 'engine' | 'turret' | 'flight';
interface SoundDefinition {
  sample?: string;
  playbackRate?: number;
  rateRange?: number;
  frequency?: number;
  endFrequency?: number;
  pitchRange?: number;
  wave?: string;
  volume: number;
  seconds?: number;
  noise?: number;
  filter?: number;
}
type AudioConfig = Omit<GameConfig['audio'], LoopName | 'sounds'> &
  Record<LoopName, SoundDefinition> & { sounds: Record<string, SoundDefinition> };
interface Loop {
  source: AudioBufferSourceNode | OscillatorNode;
  gain: GainNode;
  pan: StereoPannerNode;
}
const loopNames: LoopName[] = ['engine', 'turret', 'flight'];
const root = window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
/* 本地音乐与有限数量的 Web Audio 声部。 */
class TankAudio {
  c: AudioConfig;
  active: boolean;
  ctx: AudioContext | null;
  music: HTMLAudioElement | null;
  voices: Set<{ stop: () => void }>;
  loops: Partial<Record<LoopName, Loop>>;
  angles: Map<number, number>;
  lastTime: number | null;
  musicBlocked: boolean;
  buffers: Record<string, AudioBuffer>;
  sampleErrors: string[];
  loading: Promise<void> | null;
  sampleLoading: boolean;
  master!: GainNode;
  noise!: AudioBuffer;
  constructor(config: GameConfig['audio']) {
    this.c = config;
    this.active = false;
    this.ctx = null;
    this.music = null;
    this.voices = new Set();
    this.loops = {};
    this.angles = new Map();
    this.lastTime = null;
    this.musicBlocked = false;
    this.buffers = {};
    this.sampleErrors = [];
    this.loading = null;
    this.sampleLoading = false;
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Context = root.AudioContext || root.webkitAudioContext;
        if (!Context) return;
        this.ctx = new Context();
        const ctx = this.ctx;
        this.master = ctx.createGain();
        this.master.gain.value = this.c.masterVolume * this.c.effectsVolume;
        const limiter = ctx.createDynamicsCompressor();
        this.master.connect(limiter);
        limiter.connect(ctx.destination);
        this.noise = ctx.createBuffer(
          1,
          Math.ceil(ctx.sampleRate * this.c.noiseSeconds),
          ctx.sampleRate,
        );
        const samples = this.noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        for (const name of loopNames) if (!this.c[name].sample) this.createLoop(name);
        // 压缩音效内嵌于模块，避免音效解码依赖额外网络请求。
        this.sampleLoading = true;
        const names = [
          ...new Set(
            [...loopNames.map((k) => this.c[k]), ...Object.values(this.c.sounds)]
              .map((d) => d.sample)
              .filter((name): name is string => Boolean(name)),
          ),
        ];
        this.loading = Promise.all(
          names.map(async (name) => {
            try {
              const data = sounds[name];
              if (!data) throw Error('Missing sound');
              const binary = root.atob(data),
                bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
              this.buffers[name] = await ctx.decodeAudioData(bytes.buffer);
              for (const key of loopNames)
                if (this.c[key].sample === name) this.createLoop(key, this.buffers[name]);
            } catch (_) {
              this.sampleErrors.push(name);
            }
          }),
        ).then(() => {
          this.sampleLoading = false;
        });
        this.music = new root.Audio(this.c.musicFile);
        this.music.loop = true;
        this.music.preload = 'auto';
        this.music.hidden = true;
        root.document?.body.append(this.music);
        this.music.volume = this.c.masterVolume * this.c.musicVolume;
        this.music.addEventListener('error', () => {
          this.musicBlocked = true;
        });
      }
      if (this.active) {
        this.ctx.resume().catch(() => {});
        this.playMusic();
      }
    } catch (_) {
      /* 浏览器没有音频输出时，游戏仍可继续运行。 */
    }
  }
  createLoop(name: LoopName, buffer?: AudioBuffer) {
    const ctx = this.ctx!,
      def = this.c[name],
      source = buffer ? ctx.createBufferSource() : ctx.createOscillator(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    if (buffer) {
      (source as AudioBufferSourceNode).buffer = buffer;
      (source as AudioBufferSourceNode).loop = true;
      (source as AudioBufferSourceNode).playbackRate.value = def.playbackRate!;
    } else {
      (source as OscillatorNode).type = def.wave as OscillatorType;
      (source as OscillatorNode).frequency.value = def.frequency!;
    }
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(pan);
    pan.connect(this.master);
    source.start();
    this.loops[name] = { source, gain, pan };
  }
  playMusic() {
    if (this.music && this.active) {
      const pending = this.music.play();
      if (pending)
        pending
          .then(() => {
            this.musicBlocked = false;
            if (!this.active) this.music!.pause();
          })
          .catch(() => {
            this.musicBlocked = true;
          });
    }
  }
  setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active) {
      if (this.ctx) {
        this.ctx.resume().catch(() => {});
        this.playMusic();
      }
    } else {
      this.music?.pause();
      this.stopVoices();
      if (this.ctx) {
        for (const loop of Object.values(this.loops)) {
          loop.gain.gain.cancelScheduledValues(this.ctx.currentTime);
          loop.gain.gain.value = 0;
        }
        this.ctx.suspend().catch(() => {});
      }
    }
  }
  stopVoices() {
    for (const voice of [...this.voices]) voice.stop();
  }
  reset() {
    this.stopVoices();
    if (this.ctx)
      for (const loop of Object.values(this.loops)) {
        loop.gain.gain.cancelScheduledValues(this.ctx.currentTime);
        loop.gain.gain.value = 0;
      }
    this.angles.clear();
    this.lastTime = null;
    if (this.music) this.music.currentTime = 0;
  }
  spatial(point?: Point, listener?: Point) {
    if (!point || !listener) return { volume: 1, pan: 0 };
    const dx = point.x - listener.x,
      distance = Math.hypot(dx, point.y - listener.y);
    return {
      volume: Math.max(0, 1 - distance / this.c.hearingRange) ** 2,
      pan: Math.max(-1, Math.min(1, dx / this.c.hearingRange)),
    };
  }
  play(type: string, point?: Point, listener?: Point) {
    if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
    const def = this.c.sounds[type];
    if (!def) return;
    const spatial = this.spatial(point, listener);
    if (!spatial.volume) return;
    if (this.voices.size >= this.c.maxVoices) this.voices.values().next().value!.stop();
    if (def.sample && !this.buffers[def.sample]) return;
    const ctx = this.ctx,
      now = ctx.currentTime,
      end = now + def.seconds!,
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    const source = def.sample ? ctx.createBufferSource() : ctx.createOscillator(),
      nodes: AudioNode[] = [source, gain, pan],
      sources = [source];
    if (def.sample) {
      (source as AudioBufferSourceNode).buffer = this.buffers[def.sample];
      (source as AudioBufferSourceNode).playbackRate.value = def.playbackRate!;
    } else {
      (source as OscillatorNode).type = def.wave as OscillatorType;
      (source as OscillatorNode).frequency.setValueAtTime(def.frequency!, now);
      (source as OscillatorNode).frequency.exponentialRampToValueAtTime(def.endFrequency!, end);
    }
    const peak = Math.max(this.c.floorGain, def.volume * spatial.volume);
    gain.gain.setValueAtTime(this.c.floorGain, now);
    gain.gain.linearRampToValueAtTime(peak, now + this.c.attackSeconds);
    if (def.sample) {
      gain.gain.setValueAtTime(
        peak,
        Math.max(now + this.c.attackSeconds, end - this.c.sampleFadeSeconds),
      );
      gain.gain.linearRampToValueAtTime(0, end);
    } else gain.gain.exponentialRampToValueAtTime(this.c.floorGain, end);
    pan.pan.value = spatial.pan;
    source.connect(gain);
    gain.connect(pan);
    pan.connect(this.master);
    if (def.noise) {
      const noise = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      noise.buffer = this.noise;
      noise.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = def.filter!;
      level.gain.value = def.noise;
      noise.connect(filter);
      filter.connect(level);
      level.connect(gain);
      sources.push(noise);
      nodes.push(noise, filter, level);
    }
    let ended = false;
    const voice = {
      stop: () => {
        if (ended) return;
        ended = true;
        for (const source of sources) {
          try {
            source.stop();
          } catch (_) {}
        }
        for (const node of nodes) node.disconnect();
        this.voices.delete(voice);
      },
    };
    this.voices.add(voice);
    source.onended = voice.stop;
    for (const source of sources) {
      source.start(now);
      source.stop(end);
    }
  }
  update(game: Game, active: boolean, listener: Point = game.tanks[0].alive ? game.tanks[0] : game.alive()[0] || game.tanks[0]) {
    this.setActive(active);
    if (!active || !this.ctx) return;
    const dt = this.lastTime === null ? 0 : game.time - this.lastTime;
    this.lastTime = game.time;
    const best = {
      engine: { volume: 0, pan: 0, intensity: 0 },
      turret: { volume: 0, pan: 0, intensity: 0 },
      flight: { volume: 0, pan: 0, intensity: 0 },
    };
    const consider = (name: LoopName, point: Point, intensity: number) => {
      const s = this.spatial(point, listener),
        volume = s.volume * Math.min(1, intensity);
      if (volume > best[name].volume)
        best[name] = { volume, pan: s.pan, intensity: Math.min(1, intensity) };
    };
    for (const t of game.tanks) {
      const prev = this.angles.get(t.id);
      this.angles.set(t.id, t.angle);
      if (!t.alive) continue;
      const speed = Math.hypot(t.vx, t.vy);
      if (speed > this.c.movementThreshold) consider('engine', t, speed / game.c.tank.speed);
      if (prev !== undefined && dt > 0) {
        const rotation =
          Math.abs(Math.atan2(Math.sin(t.angle - prev), Math.cos(t.angle - prev))) / dt;
        if (rotation > this.c.rotationThreshold)
          consider('turret', t, rotation / ((game.c.tank.barrelTurnDeg * Math.PI) / 180));
      }
    }
    for (const b of game.bullets) consider('flight', b, 1 - b.travel / game.c.weapon.range);
    for (const [name, loop] of Object.entries(this.loops) as [LoopName, Loop][]) {
      const target = best[name],
        def = this.c[name],
        now = this.ctx.currentTime;
      loop.gain.gain.setTargetAtTime(target.volume * def.volume, now, this.c.fadeSeconds);
      if (def.sample)
        (loop.source as AudioBufferSourceNode).playbackRate.setTargetAtTime(
          def.playbackRate! + target.intensity * def.rateRange!,
          now,
          this.c.fadeSeconds,
        );
      else
        (loop.source as OscillatorNode).frequency.setTargetAtTime(
          def.frequency! + target.intensity * def.pitchRange!,
          now,
          this.c.fadeSeconds,
        );
      loop.pan.pan.setTargetAtTime(target.pan, now, this.c.fadeSeconds);
    }
  }
}
export default TankAudio;
