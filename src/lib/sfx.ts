/**
 * Tiny Web Audio sound engine for interface sounds. Same approach as
 * metic.studio: no audio files, every sound is a few short oscillator tones and
 * filtered noise bursts. Sounds are rate-limited per name so fast movement does
 * not stack into noise. The on/off setting lives in localStorage.
 */

export type SfxName = 'tick' | 'click' | 'grab' | 'open' | 'close' | 'lens' | 'lensOff' | 'confirm' | 'toggle';

const STORAGE_KEY = 'portfolio-sound';
const MASTER_GAIN = 0.5;

const THROTTLE: Record<SfxName, number> = {
  tick: 45,
  click: 50,
  grab: 120,
  open: 80,
  close: 80,
  lens: 140,
  lensOff: 90,
  confirm: 250,
  toggle: 60,
};

interface Tone {
  f: number;
  to?: number;
  dur: number;
  gain: number;
  type?: OscillatorType;
  at?: number;
  attack?: number;
  lp?: number;
}

interface Burst {
  dur: number;
  gain: number;
  type?: BiquadFilterType;
  f?: number;
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabledCache: boolean | null = null;
const lastPlayed: Partial<Record<SfxName, number>> = {};
const listeners = new Set<() => void>();

function readEnabled(): boolean {
  if (enabledCache === null) {
    try {
      enabledCache = window.localStorage.getItem(STORAGE_KEY) !== '0';
    } catch {
      enabledCache = true;
    }
  }
  return enabledCache;
}

function ensure(): AudioContext | null {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = MASTER_GAIN;
    master.connect(ctx.destination);
  } catch {
    return null;
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

function tone(c: AudioContext, t: number, o: Tone) {
  if (!master) return;
  const at = t + (o.at ?? 0);
  const osc = c.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(o.gain, at + (o.attack ?? 0.002));
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  let out: AudioNode = osc;
  if (o.lp) {
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = o.lp;
    osc.connect(filter);
    out = filter;
  }
  out.connect(g);
  g.connect(master);
  osc.start(at);
  osc.stop(at + o.dur + 0.03);
}

function noise(c: AudioContext, t: number, o: Burst) {
  if (!master) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
  }
  const at = t + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const filter = c.createBiquadFilter();
  filter.type = o.type ?? 'bandpass';
  filter.frequency.setValueAtTime(o.f ?? 2000, at);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
  filter.Q.value = o.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(o.gain, at + (o.attack ?? 0.002));
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(at, 0.4 * Math.random());
  src.stop(at + o.dur + 0.03);
}

type Sound = (c: AudioContext, t: number) => void;

const SOUNDS: Record<SfxName, Sound> = {
  // soft hover tick on a link or button
  tick(c, t) {
    const r = 1 + (Math.random() - 0.5) * 0.1;
    noise(c, t, { dur: 0.012, gain: 0.06, type: 'highpass', f: 5000 });
    tone(c, t, { f: 2600 * r, to: 1900 * r, dur: 0.022, gain: 0.03 });
  },
  // press: short wood-block click
  click(c, t) {
    noise(c, t, { dur: 0.018, gain: 0.14, type: 'bandpass', f: 2800, q: 0.8 });
    tone(c, t, { f: 200, to: 80, dur: 0.06, gain: 0.22 });
  },
  // magnetic pull: quick soft "tup"
  grab(c, t) {
    noise(c, t, { dur: 0.012, gain: 0.09, type: 'highpass', f: 4000 });
    tone(c, t, { f: 1100, to: 420, dur: 0.04, gain: 0.1 });
  },
  // modal / palette opens
  open(c, t) {
    tone(c, t, { f: 180, to: 70, dur: 0.07, gain: 0.18 });
    noise(c, t, { dur: 0.3, gain: 0.08, type: 'lowpass', f: 300, to: 3600, attack: 0.05 });
  },
  // modal / palette closes
  close(c, t) {
    noise(c, t, { dur: 0.26, gain: 0.07, type: 'lowpass', f: 3200, to: 260, attack: 0.02 });
    tone(c, t, { at: 0.22, f: 160, to: 70, dur: 0.06, gain: 0.16 });
  },
  // invert lens opens: two soft steps
  lens(c, t) {
    tone(c, t, { f: 280, to: 120, dur: 0.045, gain: 0.18 });
    noise(c, t, { dur: 0.02, gain: 0.1, type: 'bandpass', f: 2200 });
    tone(c, t, { at: 0.075, f: 360, to: 170, dur: 0.05, gain: 0.2 });
    noise(c, t, { at: 0.075, dur: 0.02, gain: 0.1, type: 'bandpass', f: 3000 });
  },
  // invert lens closes
  lensOff(c, t) {
    tone(c, t, { f: 240, to: 110, dur: 0.04, gain: 0.12 });
    noise(c, t, { dur: 0.015, gain: 0.07, type: 'bandpass', f: 2400 });
  },
  // two-note rising confirm (email copied)
  confirm(c, t) {
    tone(c, t, { f: 1318.5, dur: 0.22, gain: 0.07, attack: 0.005 });
    tone(c, t, { type: 'triangle', f: 1318.5, dur: 0.22, gain: 0.025 });
    tone(c, t, { at: 0.13, f: 1975.5, dur: 0.42, gain: 0.06, attack: 0.005 });
    tone(c, t, { at: 0.13, type: 'triangle', f: 1975.5, dur: 0.42, gain: 0.02 });
  },
  // sound switched on
  toggle(c, t) {
    tone(c, t, { f: 880, dur: 0.09, gain: 0.05 });
    tone(c, t, { at: 0.09, f: 1320, dur: 0.16, gain: 0.05 });
  },
};

/** Play a sound by name. Silent when sound is off, the tab is hidden, or throttled. */
export function play(name: SfxName) {
  if (!readEnabled() || typeof document === 'undefined' || document.hidden) return;
  const now = performance.now();
  const gap = THROTTLE[name] ?? 30;
  const last = lastPlayed[name];
  if (last !== undefined && now - last < gap) return;
  lastPlayed[name] = now;
  const c = ensure();
  if (!c || !master) return;
  try {
    SOUNDS[name](c, c.currentTime + 0.001);
  } catch {
    /* audio is decoration: never break an interaction */
  }
}

export function isSoundEnabled(): boolean {
  return readEnabled();
}

export function setSoundEnabled(next: boolean) {
  if (readEnabled() === next) return;
  enabledCache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    /* storage blocked */
  }
  if (next) {
    ensure();
    play('toggle');
  }
  listeners.forEach((fn) => fn());
}

export function toggleSound() {
  setSoundEnabled(!readEnabled());
}

export function subscribeSound(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
