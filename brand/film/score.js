/**
 * The music, written for this film and made here from plain waves and noise, so nobody else owns any of it.
 * It reads the same cues as the picture: if a stamp lands later, so does its sound.
 *
 * D major, 125 BPM. Everything grows out of three notes, F sharp, A and D: the three lights. A fourth joins at dawn.
 */
import { BEAT, CUE, DARK, DAWN_LIGHTS, END, LIGHTS } from "./timing.js";
import { ARRIVED, LANDED } from "./savvo.js";
import { DID, FLICKS, RESPECT, SLAMS, SNAP } from "./revivaa.js";
import { PLAYED, TURN, WON } from "./kinplay.js";
import { BULB, CLICK, PLOPS, SWIRLS } from "./lab.js";
import { clamp, lerp, seeded } from "./tools.js";

const RATE = 48000;
const LENGTH = END * BEAT;
const NAMES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const hz = (note) => {
  const [, name, octave] = /^([A-G]#?)(\d)$/.exec(note);
  return 440 * 2 ** ((NAMES[name] + octave * 12 - 57) / 12);
};
const T = (b) => b * BEAT;
const rnd = seeded(1804);

/* ---- the harmony: from, to, bass, chord ---- */
const CHORDS = [
  [0, 4, "B1", ["F#3", "A3", "D4"], 0.4],
  [4, 8, "B1", ["D3", "F#3", "A3", "C#4", "F#4"], 0.5],
  [8, 12, "G1", ["D3", "F#3", "A3", "B3", "F#4"], 0.68],
  [12, 14, "A1", ["E3", "A3", "B3", "E4", "A4"], 0.88],
  [14.5, 20, "D2", ["A3", "D4", "E4", "F#4"], 0.42],
  [20, 24, "B1", ["D3", "F#3", "A3", "C#4", "F#4"], 0.62],
  [24, 28, "G1", ["D3", "F#3", "A3", "B3", "D4"], 0.64],
  [28, 32, "D2", ["F#3", "A3", "C#4", "E4"], 0.66],
  [32, 36, "A1", ["E3", "G3", "B3", "D4", "F#4"], 0.7],
  [36, 40, "G1", ["B3", "D4", "F#4", "A4"], 0.74],
  [40, 44, "A1", ["A3", "C#4", "E4", "F#4"], 0.74],
  [44, 48, "B1", ["A3", "D4", "F#4", "C#5"], 0.76],
  [48, 52, "F#1", ["A3", "D4", "E4", "A4"], 0.78],
  [52, 56, "D2", ["F#3", "A3", "B3", "E4"], 0.56],
  [56, 60, "B1", ["D3", "A3", "D4", "E4"], 0.58],
  [60, 64, "G1", ["D3", "A3", "B3", "F#4"], 0.62],
  [64, 67.6, "A1", ["E3", "A3", "B3", "E4"], 0.66],
  [69, 72, "G1", ["D3", "A3", "B3", "F#4"], 0.4],
  [72, 76, "D2", ["A3", "D4", "E4", "F#4"], 0.42],
  [76, 80, "E2", ["G3", "B3", "D4", "F#4"], 0.48],
  [80, 84, "G1", ["A3", "B3", "D4", "F#4"], 0.62],
  [84, 88, "A1", ["A3", "D4", "E4", "B4"], 0.8],
  [88, 92, "G1", ["D3", "B3", "D4", "F#4", "A4"], 0.9],
  [92, 96, "A1", ["E3", "A3", "C#4", "E4", "B4"], 0.92],
  [96, 108, "D2", ["A3", "D4", "E4", "F#4", "A4"], 0.86],
];
const chordAt = (b) => CHORDS.find(([from, to]) => b >= from && b < to);

/** The tune, on the same three-three-two as the lights: beat in the bar, note, length. */
const TUNE = [
  [[0, "F#5", 0.7], [0.75, "A5", 0.7], [1.5, "D6", 0.9], [2.5, "C#6", 0.5], [3, "A5", 0.5], [3.5, "B5", 0.5]],
  [[0, "E5", 0.7], [0.75, "A5", 0.7], [1.5, "C#6", 0.9], [2.5, "B5", 0.5], [3, "A5", 0.5], [3.5, "F#5", 0.5]],
  [[0, "F#5", 0.7], [0.75, "B5", 0.7], [1.5, "D6", 0.9], [2.5, "E6", 0.5], [3, "D6", 0.5], [3.5, "C#6", 0.5]],
  [[0, "A5", 0.7], [0.75, "D6", 0.7], [1.5, "F#6", 0.9], [2.5, "E6", 0.5], [3, "D6", 0.9]],
];

/** The whole piece, before it is made loud. */
export async function mix() {
  const ctx = new OfflineAudioContext(2, Math.ceil(LENGTH * RATE), RATE);

  /**
   * Thousands of sounds at once would be slow to mix, so each is only built just before it plays. `cue` turns an
   * instrument into one that waits; the first thing it takes is always the beat it starts on.
   */
  const waiting = [];
  const cue = (play) => (b, ...rest) => waiting.push([T(b), () => play(b, ...rest)]);

  /* ---- the desk ---- */
  const gain = (value, to) => {
    const g = ctx.createGain();
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
  };
  const filter = (type, frequency, q, to) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    if (to) f.connect(to);
    return f;
  };
  const bright = filter("highshelf", 2600, 0.7, ctx.destination);
  bright.gain.value = 3;
  const slim = filter("lowshelf", 190, 0.7, bright);
  slim.gain.value = -2.4;
  const out = gain(1, filter("highpass", 30, 0.7, slim));
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -17;
  glue.ratio.value = 2.2;
  glue.knee.value = 12;
  glue.attack.value = 0.018;
  glue.release.value = 0.16;
  glue.connect(out);
  /** The band. It goes underwater whenever the camera dives into something. */
  const water = filter("lowpass", 20000, 0.4, glue);
  const band = gain(1, water);
  /** Whatever makes room for the kick. */
  const duck = gain(1, band);
  const drums = gain(0.9, band);
  /** Sounds you can see. They stay clear when the band goes under. */
  const props = gain(0.92, glue);

  const noise = (() => {
    const buffer = ctx.createBuffer(1, RATE * 3, RATE);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    return buffer;
  })();
  /** A room made of fading noise that gets darker as it goes. */
  const space = (seconds, dark, before) => {
    const n = Math.floor((seconds + before) * RATE);
    const buffer = ctx.createBuffer(2, n, RATE);
    for (let ch = 0; ch < 2; ch++) {
      const d = buffer.getChannelData(ch);
      let low = 0;
      for (let i = Math.floor(before * RATE); i < n; i++) {
        const t = i / RATE - before;
        const k = lerp(0.72, dark, clamp(t / seconds) ** 0.5);
        low += (rnd() * 2 - 1 - low) * k;
        d[i] = low * Math.exp((-6.4 * t) / seconds) * Math.min(1, t / 0.006);
      }
    }
    const c = ctx.createConvolver();
    c.buffer = buffer;
    return c;
  };
  const hall = space(3.1, 0.1, 0.022);
  const hallIn = filter("highpass", 220, 0.5, hall);
  hall.connect(gain(0.62, band));
  const small = space(0.55, 0.3, 0.004);
  const smallIn = filter("highpass", 260, 0.5, small);
  small.connect(gain(0.6, glue));
  // Dotted-eighth echoes, left and right in turn.
  const echoIn = gain(1);
  {
    const [l, r] = [ctx.createDelay(1), ctx.createDelay(1)];
    l.delayTime.value = r.delayTime.value = T(0.75);
    const back = filter("lowpass", 3400, 0.3, l);
    const thin = filter("highpass", 420, 0.4, gain(0.44, back));
    echoIn.connect(l);
    l.connect(r);
    r.connect(thin);
    for (const [d, p] of [[l, -0.62], [r, 0.62]]) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = p;
      d.connect(pan);
      pan.connect(gain(0.5, band));
      pan.connect(gain(0.3, hallIn));
    }
  }

  /** A place in the mix: how loud, where, and how much of each room. */
  const spot = (to, level, { pan = 0, wet = 0, close = 0, echo = 0 } = {}) => {
    const g = gain(level);
    let last = g;
    if (pan) {
      last = ctx.createStereoPanner();
      last.pan.value = clamp(pan, -1, 1);
      g.connect(last);
    }
    last.connect(to);
    if (wet) last.connect(gain(wet, hallIn));
    if (close) last.connect(gain(close, smallIn));
    if (echo) last.connect(gain(echo, echoIn));
    return g;
  };
  const wave = (() => {
    // A saw with its harshest edges sanded off.
    const n = 48;
    const im = new Float32Array(n), re = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = 1 / i ** 1.24;
    return ctx.createPeriodicWave(re, im);
  })();
  const osc = (type, f, from, to, dest, cents = 0) => {
    const o = ctx.createOscillator();
    if (type === "soft") o.setPeriodicWave(wave);
    else o.type = type;
    o.frequency.value = f;
    o.detune.value = cents;
    o.connect(dest);
    o.start(Math.max(0, from));
    o.stop(Math.min(LENGTH, to));
    return o;
  };
  const hiss = (from, seconds, dest) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.connect(dest);
    s.start(Math.max(0, from), rnd() * 2);
    s.stop(Math.min(LENGTH, from + seconds));
    return s;
  };
  /** Up in `attack` seconds, then dying away. */
  const strike = (g, t, peak, attack, decay) => {
    g.gain.setValueAtTime(0, Math.max(0, t));
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(0, t + attack, decay / 4.6);
  };

  /* ---- instruments ---- */
  /** How far everything that carries a tune sits above the bass and the pads. */
  const VOICES = 1.62;
  const pad = cue((from, to, notes, level) => {
    const [a, z] = [T(from), T(to)];
    const f = filter("lowpass", 500, 0.6, duck);
    f.frequency.setValueAtTime(420 + 900 * level, a);
    f.frequency.linearRampToValueAtTime(700 + 2900 * level, a + (z - a) * 0.7);
    f.connect(gain(0.42, hallIn));
    notes.forEach((n, i) => {
      const g = gain(0);
      const p = ctx.createStereoPanner();
      p.pan.value = lerp(-0.6, 0.6, notes.length > 1 ? i / (notes.length - 1) : 0.5) * (i % 2 ? -1 : 1);
      g.connect(p);
      p.connect(f);
      const peak = (0.074 * level) / Math.sqrt(notes.length / 4);
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(peak, a + 0.22);
      g.gain.setValueAtTime(peak, Math.max(a + 0.23, z - 0.1));
      g.gain.setTargetAtTime(0, z - 0.1, 0.16);
      for (const c of [-8, 1, 9]) osc("soft", hz(n), a, z + 1, g, c + (rnd() - 0.5) * 3);
    });
  });
  /** An electric piano. */
  const keys = cue((b, note, level, length = 0.5, o = {}) => {
    level *= VOICES;
    const t = T(b), f = hz(note);
    const g = gain(0, spot(duck, 1, { wet: 0.2, ...o }));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.004);
    g.gain.setTargetAtTime(level * 0.34, t + 0.004, 0.16);
    g.gain.setTargetAtTime(0, t + T(length), 0.07);
    const end = t + T(length) + 0.5;
    const carrier = osc("sine", f, t, end, g);
    for (const [ratio, depth, fade] of [[1, 1.5, 0.3], [14, 0.24, 0.05]]) {
      const m = gain(0, carrier.frequency);
      m.gain.setValueAtTime(f * depth * (0.5 + level * 3), t);
      m.gain.setTargetAtTime(f * depth * 0.12, t, fade);
      osc("sine", f * ratio, t, end, m);
    }
  });
  const pluck = cue((b, note, level, o = {}) => {
    level *= VOICES;
    const t = T(b), f = hz(note);
    const g = gain(0, spot(o.to ?? duck, 1, { wet: 0.24, echo: 0.3, ...o }));
    strike(g, t, level, 0.002, 0.42);
    const lp = filter("lowpass", 5200, 1.1, g);
    lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
    lp.frequency.setTargetAtTime(f * 1.6, t, 0.07);
    osc("triangle", f, t, t + 0.7, gain(0.8, lp));
    osc("soft", f, t, t + 0.7, gain(0.4, lp), 6);
    osc("soft", f, t, t + 0.7, gain(0.4, lp), -6);
  });
  /** Wood. */
  const marimba = cue((b, note, level, o = {}) => {
    level *= VOICES;
    const t = T(b), f = hz(note);
    const to = spot(o.to ?? duck, 1, { wet: 0.16, close: 0.12, ...o });
    for (const [ratio, amount, decay] of [[1, 1, 0.55], [3.93, 0.3, 0.13], [9.2, 0.1, 0.05]]) {
      if (f * ratio > 16000) continue;
      const g = gain(0, to);
      strike(g, t, level * amount, 0.0016, decay);
      osc("sine", f * ratio, t, t + decay * 1.7, g);
    }
  });
  /** Glass. The lights speak with this. */
  const glass = cue((b, note, level, o = {}) => {
    const t = T(b), f = hz(note);
    const to = spot(props, 1, { wet: 0.62, echo: 0.2, ...o });
    for (const [ratio, amount, decay] of [[1, 1, 2.6], [2.003, 0.36, 1.8], [3.01, 0.2, 1.1], [4.17, 0.11, 0.7], [5.43, 0.07, 0.4], [0.5, 0.16, 1.6]]) {
      if (f * ratio > 17000) continue;
      const g = gain(0, to);
      strike(g, t, level * amount, 0.003, decay);
      osc("sine", f * ratio, t, t + decay * 1.6, g, (rnd() - 0.5) * 4);
    }
  });
  /** The tune: a bright, slightly hollow voice. */
  const lead = cue((b, note, length, level, o = {}) => {
    level *= VOICES;
    const t = T(b), f = hz(note), end = t + T(length);
    const g = gain(0, spot(duck, 1, { wet: 0.34, echo: 0.24, ...o }));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.008);
    g.gain.setTargetAtTime(level * 0.5, t + 0.01, 0.12);
    g.gain.setTargetAtTime(0, end, 0.09);
    const lp = filter("lowpass", 3000, 0.9, g);
    lp.frequency.setValueAtTime(Math.min(11000, f * 7), t);
    lp.frequency.setTargetAtTime(f * 2.6, t, 0.14);
    osc("triangle", f, t, end + 0.6, gain(0.9, lp), -4);
    osc("soft", f, t, end + 0.6, gain(0.42, lp), 7);
    osc("sine", f * 2, t, end + 0.6, gain(0.16, lp));
  });
  /** A little you can feel, and a body that small speakers can play. */
  const bass = cue((b, note, length, level, body = 1) => {
    const t = T(b), f = hz(note), end = t + T(length);
    const env = (to, peak, hold) => {
      const g = gain(0, to);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.01);
      g.gain.setTargetAtTime(peak * hold, t + 0.02, 0.1);
      g.gain.setTargetAtTime(0, end - 0.03, 0.022);
      return g;
    };
    osc("sine", f, t, end + 0.2, env(duck, level * 0.36, 0.7));
    const lp = filter("lowpass", 1500, 1.4, env(duck, level * 0.42 * body, 0.55));
    lp.frequency.setValueAtTime(1700, t);
    lp.frequency.setTargetAtTime(430, t, 0.07);
    osc("soft", f * 2, t, end + 0.2, lp, -5);
    osc("soft", f * 2, t, end + 0.2, gain(0.7, lp), 6);
  });
  const kick = cue((b, level = 1) => {
    const t = T(b);
    const g = gain(0, drums);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5 * level, t + 0.0015);
    g.gain.setTargetAtTime(0, t + 0.06, 0.075);
    const o = osc("sine", 160, t, t + 0.6, g);
    o.frequency.setValueAtTime(168, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.055);
    o.frequency.exponentialRampToValueAtTime(43, t + 0.3);
    const click = gain(0, filter("bandpass", 3200, 0.7, drums));
    strike(click, t, 0.34 * level, 0.0006, 0.018);
    hiss(t, 0.05, click);
    // Everything else steps back for a moment.
    duck.gain.setTargetAtTime(1 - 0.52 * level, t, 0.006);
    duck.gain.setTargetAtTime(1, t + 0.07, 0.085);
  });
  const clap = cue((b, level = 1) => {
    const t = T(b);
    const g = gain(0, filter("bandpass", 1650, 0.8, spot(drums, 1.05 * level, { close: 0.5, wet: 0.12 })));
    [0, 0.011, 0.021].forEach((d, i) => {
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(i === 2 ? 1 : 0.65, t + d + 0.001);
      g.gain.setTargetAtTime(0, t + d + 0.001, i === 2 ? 0.045 : 0.004);
    });
    hiss(t, 0.35, g);
  });
  const hat = cue((b, level = 1, open = 0, pan = 0.16) => {
    const t = T(b);
    const g = gain(0, filter("highpass", 7600, 0.7, spot(drums, 0.27 * level, { pan, close: 0.12 })));
    strike(g, t, 1, 0.001, open ? 0.24 : 0.05);
    hiss(t, open ? 0.4 : 0.1, g);
  });
  const shaker = cue((b, level = 1) => {
    const t = T(b);
    const g = gain(0, filter("bandpass", 6100, 0.9, spot(drums, 0.2 * level, { pan: -0.3, close: 0.15 })));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.018);
    g.gain.setTargetAtTime(0, t + 0.018, 0.016);
    hiss(t, 0.12, g);
  });
  /** The clock itself. */
  const tick = cue((b, level = 1, high = true, pan = 0) => {
    const t = T(b);
    const to = spot(props, 0.5 * level, { pan, close: 0.4, wet: 0.16 });
    const body = gain(0, to);
    strike(body, t, 0.5, 0.0005, 0.045);
    osc("sine", high ? 2350 : 1720, t, t + 0.1, body);
    const wood = gain(0, filter("bandpass", high ? 4300 : 3100, 2.2, to));
    strike(wood, t, 0.9, 0.0004, 0.022);
    hiss(t, 0.05, wood);
  });
  /** Six o'clock, struck once. Its overtones are tuned to the key. */
  const bell = cue((b, level) => {
    const t = T(b);
    const to = spot(props, level, { wet: 0.6 });
    for (const [note, amount, decay] of [["D2", 0.5, 3.4], ["D3", 0.8, 3], ["A3", 0.34, 2.2], ["D4", 0.62, 2.4], ["F#4", 0.36, 1.8], ["A4", 0.26, 1.3], ["D5", 0.24, 0.9], ["B5", 0.12, 0.5], ["F#6", 0.07, 0.3]]) {
      const g = gain(0, to);
      strike(g, t, amount * 0.2, 0.002, decay);
      osc("sine", hz(note), t, t + decay * 1.6, g, (rnd() - 0.5) * 6);
      osc("sine", hz(note) * 1.0022, t, t + decay * 1.6, gain(0.5, g));
    }
    const hammer = gain(0, filter("bandpass", 1900, 1, to));
    strike(hammer, t, 0.34, 0.0008, 0.05);
    hiss(t, 0.1, hammer);
  });
  const impact = cue((b, level = 1) => {
    const t = T(b);
    const g = gain(0, spot(glue, 1, { wet: 0.1 }));
    strike(g, t, 0.34 * level, 0.004, 1.2);
    const o = osc("sine", 92, t, t + 2, g);
    o.frequency.setValueAtTime(92, t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.7);
    const air = gain(0, filter("lowpass", 1500, 0.5, spot(glue, 1, { wet: 0.5 })));
    strike(air, t, 0.16 * level, 0.002, 0.6);
    hiss(t, 1, air);
  });
  /** Air going past the camera. */
  const whoosh = cue((from, peak, to, level, { low = 260, high = 2600, pan = [0, 0] } = {}) => {
    const [a, m, z] = [from, peak, to].map(T);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan[0], a);
    p.pan.linearRampToValueAtTime(pan[1], z);
    p.connect(glue);
    p.connect(gain(0.26, hallIn));
    const g = gain(0, p);
    g.gain.setValueAtTime(0.0001, a);
    g.gain.exponentialRampToValueAtTime(level, m);
    g.gain.exponentialRampToValueAtTime(0.0001, z);
    const f = filter("bandpass", low, 0.8, g);
    f.frequency.setValueAtTime(low, a);
    f.frequency.exponentialRampToValueAtTime(high, m);
    f.frequency.exponentialRampToValueAtTime(low * 1.3, z);
    hiss(a, z - a, f);
    const under = filter("lowpass", 300, 0.5, gain(0.9, g));
    hiss(a, z - a, under);
  });
  const riser = cue((from, to, level, note = "A3") => {
    const [a, z] = [T(from), T(to)];
    const g = gain(0, spot(band, 1, { wet: 0.4 }));
    g.gain.setValueAtTime(0.0001, a);
    g.gain.exponentialRampToValueAtTime(level, z - 0.01);
    g.gain.linearRampToValueAtTime(0, z + 0.012);
    const f = filter("bandpass", 700, 0.7, g);
    f.frequency.setValueAtTime(700, a);
    f.frequency.exponentialRampToValueAtTime(7200, z);
    hiss(a, z - a + 0.02, f);
    const tone = filter("lowpass", 400, 1.6, gain(0.5, g));
    tone.frequency.setValueAtTime(400, a);
    tone.frequency.exponentialRampToValueAtTime(5200, z);
    for (const c of [-9, 9]) {
      const o = osc("soft", hz(note), a, z + 0.02, tone, c);
      o.frequency.setValueAtTime(hz(note), a);
      o.frequency.exponentialRampToValueAtTime(hz(note) * 2, z);
    }
  });
  /** Something small coming up, or going under. */
  const blip = cue((b, f0, f1, seconds, level, o = {}) => {
    const t = T(b);
    const g = gain(0, spot(props, 1, { close: 0.2, wet: 0.12, ...o }));
    strike(g, t, level, 0.003, seconds * 1.5);
    const s = osc("sine", f0, t, t + seconds * 3, g);
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f1, t + seconds);
  });
  const brush = cue((b, seconds, level, f0, f1, o = {}) => {
    const t = T(b);
    const g = gain(0, spot(props, 1, { close: 0.3, ...o }));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + seconds * 0.35);
    g.gain.setTargetAtTime(0, t + seconds * 0.35, seconds * 0.2);
    const f = filter("bandpass", f0, 1.1, g);
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + seconds);
    hiss(t, seconds * 2, f);
  });
  /** A knock with some weight behind it. */
  const thud = cue((b, level, { f = 118, tone = 900, o = {} } = {}) => {
    const t = T(b);
    const to = spot(props, level, { close: 0.45, ...o });
    const g = gain(0, to);
    strike(g, t, 0.85, 0.0015, 0.2);
    const s = osc("sine", f, t, t + 0.4, g);
    s.frequency.setValueAtTime(f * 1.5, t);
    s.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.12);
    const knock = gain(0, filter("bandpass", tone, 1.2, to));
    strike(knock, t, 0.8, 0.0007, 0.05);
    hiss(t, 0.12, knock);
  });
  const click = cue((b, level, f = 2600, o = {}) => {
    const t = T(b);
    const g = gain(0, filter("bandpass", f, 1.6, spot(props, level, { close: 0.35, ...o })));
    strike(g, t, 1, 0.0004, 0.016);
    hiss(t, 0.05, g);
  });

  /* ---- the evening ---- */
  for (const [from, to, , notes, level] of CHORDS) pad(from, to, notes, level);
  for (let b = 0; b < 4; b++) tick(b, 0.95, b % 2 === 0, b % 2 ? 0.14 : -0.14);
  bell(CUE.strike, 0.95);
  impact(CUE.strike, 0.75);
  // Windows go out from the top down, and the higher the floor the higher the note.
  const FLOORS = ["F#6", "D6", "B5", "A5", "F#5", "D5", "B4", "A4"];
  DARK.forEach(([b, col, row]) => {
    let note = FLOORS[row];
    if (chordAt(b)[2] === "A1") note = note.replace("F#", "E").replace("D", "C#");
    pluck(b, note, 0.105, { to: band, pan: (col - 2.5) * 0.28 });
    click(b, 0.12, 3400, { pan: (col - 2.5) * 0.28 });
  });
  for (let b = 5; b < 14; b += 0.25) if (b % 1 || b > 9) shaker(b, 0.25 + ((b - 5) / 9) * 0.75 * (b % 0.5 ? 0.6 : 1));
  for (let b = 6; b < 14; b++) kick(b, 0.34 + ((b - 6) / 8) * 0.46);
  for (const [b, n, l] of [[4, "B1", 1.6], [6, "B1", 1.6], [8, "G1", 1.4], [10, "G1", 1.4], [11.5, "G1", 0.45], [12, "A1", 1.4], [13.5, "A1", 0.4]]) bass(b, n, l, 0.5);
  riser(9.5, 14, 0.075, "A3");
  whoosh(12, 13.95, 14.4, 0.1, { high: 3600 });

  // The three lights, and after them the dark.
  LIGHTS.forEach((b, i) => {
    glass(b, ["F#5", "A5", "D6"][i], 0.21, { pan: [0.18, -0.16, 0.2][i] });
    click(b, 0.16, 2900);
  });
  for (const b of [14, 15, 16, 17, 18, 19]) tick(b, 0.34, b % 2 === 0);
  whoosh(17, 19.7, 20.5, 0.34, { low: 180, high: 3000, pan: [-0.4, 0.1] });
  riser(17, 20, 0.085, "A3");
  [18.5, 19, 19.25, 19.5, 19.625, 19.75, 19.875].forEach((b, i) => clap(b, 0.16 + i * 0.06));
  brush(18.35, 0.34, 0.1, 700, 1500, { wet: 0.2 });

  /* ---- Savvo ---- */
  const swing = (b) => b + (Math.round(b * 4) % 2 ? 0.028 : 0);
  /** The beat every room shares. Each one dresses it differently. */
  function groove(from, to, { kicks = [0, 1, 2, 3], claps = [1, 3], opens = [], hats = 0.7, shakes = 0.6, level = 1 } = {}) {
    for (let bar = from; bar < to; bar += 4) {
      kicks.forEach((k) => bar + k < to && kick(bar + k, 0.92 * level));
      claps.forEach((k) => bar + k < to && clap(bar + k, 0.62 * level));
      opens.forEach((k) => bar + k < to && hat(bar + k, 0.6 * level, 1, -0.2));
      for (let s = 0; s < 4; s += 0.25) {
        const b = bar + s;
        if (b >= to) break;
        if (hats && s % 1 === 0.5) hat(swing(b), hats * level);
        if (hats && s % 0.5) hat(swing(b), hats * 0.42 * level, 0, -0.12);
        if (shakes) shaker(swing(b), shakes * level * [1, 0.45, 0.8, 0.5][(s * 4) % 4]);
      }
    }
  }
  const line = (from, to, pattern, level) => {
    for (let bar = from; bar < to; bar += 4)
      for (const [at, length, up = 0, step] of pattern) {
        const b = bar + at;
        const q = b < to && chordAt(b);
        if (!q) continue;
        const root = step ? step(q[2]) : q[2];
        bass(b, root.replace(/\d$/, (o) => +o + up), length, level);
      }
  };
  const stabs = (from, to, at, level, length = 0.22) => {
    for (let bar = from; bar < to; bar += 4)
      for (const [s, v = 1] of at) {
        const q = bar + s < to && chordAt(bar + s);
        if (q) q[3].forEach((n, i) => keys(swing(bar + s), n, level * v, length, { pan: lerp(-0.35, 0.35, i / (q[3].length - 1)) }));
      }
  };
  impact(CUE.savvo, 0.8);
  groove(20, 32, { hats: 0.62, shakes: 0.4 });
  line(20, 32, [[0, 0.6], [0.75, 0.35], [1.5, 0.4], [2.5, 0.4], [3.25, 0.3, 1], [3.5, 0.4]], 0.62);
  stabs(20, 32, [[0], [0.75, 0.8], [1.5, 0.9], [2.5, 0.75], [3.25, 0.6]], 0.052);
  ARRIVED.forEach((b, i) => blip(b, 560, 940, 0.06, 0.13, { pan: -0.25 + (i % 2) * 0.1 }));
  LANDED.forEach((b, i) => {
    const note = ["D5", "E5", "F#5", "A5", "B5", "D6", "F#6"][i];
    marimba(b, note, 0.2, { to: props, pan: 0.3, echo: 0.24 });
    marimba(b + 0.125, note.replace(/\d$/, (o) => +o + 1), 0.09, { to: props, pan: 0.36, echo: 0.2 });
    brush(b - 0.4, 0.19, 0.05, 1800, 5200, { pan: 0.1 });
    for (let k = 1; k < 8; k++) click(b + k * 0.09, 0.05 * (1 - k / 9), 5200, { pan: 0.34 });
  });

  // Into the phone, under the surface, and up again on the other side.
  water.frequency.setValueAtTime(20000, 0);
  water.frequency.setValueAtTime(20000, T(31.1));
  water.frequency.exponentialRampToValueAtTime(520, T(32.8));
  water.frequency.setValueAtTime(520, T(33.4));
  water.frequency.exponentialRampToValueAtTime(20000, T(36));
  whoosh(31.2, 32.7, 34, 0.3, { low: 160, high: 1700, pan: [0.3, -0.1] });
  for (const b of [32, 33, 34, 35]) kick(b, 0.72);
  bass(32, "A1", 1.8, 0.56);
  bass(34, "A1", 1.4, 0.56);
  glass(33, "D6", 0.1, { pan: 0.3 });
  riser(33, 36, 0.1, "A3");
  whoosh(33.8, 35.8, 36.6, 0.32, { low: 180, high: 3200, pan: [-0.2, 0.2] });
  [34.5, 35, 35.25, 35.5, 35.625, 35.75, 35.875].forEach((b, i) => clap(b, 0.18 + i * 0.06));

  /* ---- Revivaa: the widest one ---- */
  impact(CUE.revivaa, 0.85);
  groove(36, 51, { opens: [0.5, 1.5, 2.5, 3.5], hats: 0.5, shakes: 0.75 });
  line(36, 51, [[0, 0.45], [0.5, 0.2, 1], [0.75, 0.35], [1.5, 0.35], [2, 0.3], [2.5, 0.3, 1], [2.75, 0.35], [3.5, 0.4]], 0.62);
  stabs(36, 51, [[0, 0.8], [1.5, 0.8], [2.75, 0.7]], 0.045, 0.5);
  TUNE.forEach((bar, i) =>
    bar.forEach(([s, n, l]) => {
      const b = 36 + i * 4 + s;
      if (b >= 51) return;
      lead(swing(b), n, l, 0.085);
      if (i > 1) lead(swing(b), n.replace(/\d$/, (o) => +o - 1), l, 0.045, { pan: -0.3 });
    }),
  );
  FLICKS.forEach((b, i) => {
    brush(b - 0.04, 0.12, 0.16, 1500, 5200, { pan: 0.2 + i * 0.1 });
    click(b, 0.13, 1700, { pan: 0.25 });
  });
  thud(DID, 0.42, { f: 150, tone: 1500 });
  // The camera: mirror up, mirror down.
  click(SNAP, 0.55, 3000);
  click(SNAP + 0.09, 0.42, 2100);
  brush(SNAP + 0.02, 0.12, 0.14, 5200, 2200, { wet: 0.3 });
  RESPECT.forEach((b, i) => {
    thud(b, i ? 0.24 : 0.52, { f: i ? 170 : 128, tone: i ? 1300 : 1000, o: { pan: i ? [-0.35, 0.35][i % 2] : 0 } });
    marimba(b, ["E5", "A5", "B5", "C#6", "E6", "D6", "F#6"][i], i ? 0.12 : 0.17, { to: props, pan: i ? [-0.3, 0.3][i % 2] : 0, echo: 0.2 });
  });
  SLAMS.forEach((b, i) => {
    thud(b, i ? 0.46 : 0.82, { f: i ? 120 : 92, tone: 760 });
    brush(b, 0.05, i ? 0.1 : 0.16, 3600, 1800);
  });
  impact(SLAMS[0], 0.42);
  brush(SLAMS[0] + 0.7, 0.3, 0.09, 900, 2600, { pan: 0.2 });

  /* ---- Kinplay: the light-footed one ---- */
  whoosh(50.8, 51.65, 52.6, 0.44, { low: 220, high: 3400, pan: [-0.7, 0.7] });
  [51, 51.25, 51.5, 51.75].forEach((b, i) => clap(b, 0.26 + i * 0.09));
  impact(CUE.kinplay, 0.7);
  groove(52, 67, { kicks: [0, 1.5, 2, 3.5], claps: [1, 3], hats: 0.5, shakes: 0.5 });
  line(52, 67, [[0, 0.24], [0.75, 0.2, 1], [1.5, 0.24], [2, 0.24], [2.75, 0.2, 1], [3.5, 0.24]], 0.66);
  const PICK = [0, 2, 1, 3, 2, 0, 3, 1];
  for (let b = 52, i = 0; b < 67; b += 0.5, i++) {
    const q = chordAt(b)[3];
    if (i % 8 === 0 || i % 8 === 5) continue;
    marimba(swing(b + (i % 2 ? 0.25 : 0)), q[PICK[i % 8] % q.length].replace(/\d$/, (o) => +o + 1), 0.12, { pan: i % 2 ? 0.34 : -0.34, echo: 0.12 });
  }
  PLAYED.forEach((b, i) => {
    marimba(b, ["A5", "F#5", "B5", "D5", "D6", "E5", "F#6"][i], 0.19, { to: props, pan: i % 2 ? 0.1 : 0.4 });
    click(b, 0.2, i % 2 ? 1500 : 2100, { pan: 0.25 });
  });
  ["D6", "F#6", "A6", "D7"].forEach((n, i) => glass(WON + i * 0.14, n, 0.1, { pan: 0.1 + i * 0.12 }));
  for (let i = 0; i < 9; i++) brush(TURN + i * 0.085, 0.045, 0.075, 2400, 4800, { pan: 0.1 + (i % 3) * 0.16 });
  whoosh(TURN + 0.9, TURN + 2.2, TURN + 4, 0.12, { low: 400, high: 2600, pan: [0.1, 0.5] });
  const SCALE = ["D6", "E6", "F#6", "A6", "B6"];
  for (let i = 0; i < 30; i++) marimba(TURN + 1.5 + i * 0.17 + rnd() * 0.05, SCALE[(rnd() * 5) | 0], 0.022 + rnd() * 0.02, { to: props, pan: rnd() * 0.9 - 0.1 });
  for (const [s, n, l] of [...TUNE[0].map(([s, ...r]) => [s + 60, ...r]), ...TUNE[1].slice(0, 4).map(([s, ...r]) => [s + 64, ...r])]) lead(swing(s), n, l * 0.6, 0.062);

  /* ---- the lab ---- */
  water.frequency.setValueAtTime(20000, T(66.9));
  water.frequency.exponentialRampToValueAtTime(240, T(68));
  water.frequency.setValueAtTime(240, T(68.98));
  water.frequency.exponentialRampToValueAtTime(20000, T(69.6));
  whoosh(66.7, 67.5, 68.5, 0.38, { low: 300, high: 2800 });
  thud(CLICK, 0.4, { f: 210, tone: 2400 });
  click(CLICK, 0.5, 3300);
  click(CLICK + 0.22, 0.24, 4200);
  {
    // The tube, humming.
    const g = gain(0, filter("bandpass", 320, 0.6, spot(props, 0.05)));
    for (const [b, v] of [[69, 0.9], [69.09, 0.08], [69.2, 0.75], [69.28, 0.3], [69.34, 1], [70.4, 0.35], [84, 0.3], [87, 0]]) g.gain.setTargetAtTime(v, T(b), 0.012);
    for (const f of [100, 200, 300, 500]) osc("soft", f, T(69), T(88), gain(0.4, g));
  }
  PLOPS.forEach((b, i) => {
    const wet = { pan: 0.28, wet: 0.24 };
    blip(b, 300, 980, 0.07, 0.24, wet);
    blip(b + 0.13, 420, 1300, 0.05, 0.12, wet);
    brush(b, 0.22, 0.08, 900, 300, { pan: 0.28, wet: 0.2 });
    if (i < 3) glass(b, ["F#5", "A5", "D6"][i], 0.17, { pan: 0.2 });
  });
  glass(BULB, "F#6", 0.2, { pan: 0.24 });
  click(BULB, 0.3, 5200, { pan: 0.24 });
  for (let b = 69.4; b < 87; b += 0.16 + rnd() * 0.42) blip(b, 520 + rnd() * 700, 1300 + rnd() * 1500, 0.022 + rnd() * 0.02, 0.012 + rnd() * 0.022, { pan: 0.1 + rnd() * 0.4, wet: 0.3 });
  SWIRLS.forEach(([b]) => brush(b - 0.1, 0.42, 0.055, 320, 640, { pan: 0.25, wet: 0.2 }));
  for (const [b, n] of [[69.5, "D5"], [70.25, "F#5"], [74, "A4"], [74.5, "D5"], [76, "G4"], [76.5, "B4"], [77, "D5"], [77.5, "F#5"]]) keys(b, n, 0.075, 1.6, { wet: 0.5, echo: 0.2 });
  bass(69, "G1", 2.8, 0.26, 0.4);
  bass(72, "D2", 3.8, 0.24, 0.4);
  bass(76, "E2", 1.9, 0.28, 0.5);
  // It starts to come together again, one layer every bar.
  for (let b = 78, i = 0; b < 88; b += 0.25, i++) {
    const q = chordAt(b)[3];
    pluck(b, q[[0, 2, 1, 3][i % 4] % q.length].replace(/\d$/, (o) => +o + 1), 0.026 + ((b - 78) / 10) * 0.05, { pan: i % 2 ? 0.4 : -0.4, echo: 0.12 });
  }
  for (let b = 80; b < 87; b++) kick(b, 0.5 + (b - 80) * 0.05);
  for (let b = 80; b < 88; b += 0.25) shaker(swing(b), (0.2 + (b - 80) * 0.09) * (b % 0.5 ? 0.6 : 1));
  line(78, 88, [[0, 0.4], [0.75, 0.3], [1.5, 0.4], [2, 0.4], [2.75, 0.3], [3.5, 0.4]], 0.46);
  for (let b = 84; b < 87.9; b += b < 86 ? 0.5 : b < 87 ? 0.25 : 0.125) clap(b, 0.12 + ((b - 84) / 4) * 0.42);
  riser(83, 88, 0.13, "A3");
  whoosh(85.4, 87, 88.3, 0.3, { low: 200, high: 3000, pan: [0.3, -0.1] });

  /* ---- morning ---- */
  bell(CUE.morning, 0.95);
  impact(CUE.morning, 0.95);
  hat(CUE.morning, 2.2, 1, 0.1);
  groove(88, 96, { opens: [0.5, 1.5, 2.5, 3.5], hats: 0.6, shakes: 0.8, level: 1.02 });
  line(88, 96, [[0, 0.45], [0.5, 0.2, 1], [0.75, 0.35], [1.5, 0.35], [2, 0.3], [2.5, 0.3, 1], [2.75, 0.35], [3.5, 0.4]], 0.64);
  stabs(88, 96, [[0, 0.9], [0.75, 0.7], [1.5, 0.9], [2.75, 0.8]], 0.046, 0.45);
  DAWN_LIGHTS.forEach((b, i) => {
    const n = ["F#5", "A5", "D6", "F#6"][i];
    glass(b, n, i === 3 ? 0.27 : 0.2, { pan: [0.18, -0.16, 0.2, -0.12][i] });
    lead(b, n, i === 3 ? 1.1 : 0.7, 0.085);
    if (i === 3) click(b, 0.24, 3000);
  });
  TUNE[1].forEach(([s, n, l]) => {
    lead(swing(92 + s), n, l, 0.095);
    lead(swing(92 + s), n.replace(/\d$/, (o) => +o - 1), l, 0.05, { pan: -0.3 });
  });
  // The rest of the building wakes up.
  for (let i = 0; i < 22; i++) marimba(CUE.morning + 4 + i * 0.09 + rnd() * 0.04, SCALE[(rnd() * 5) | 0], 0.02 + rnd() * 0.022, { to: props, pan: rnd() * 0.6 });
  for (let b = 88.6; b < 95; b += 0.5 + rnd() * 0.9) {
    const pan = lerp(-0.7, 0.6, (b - 88.6) / 6.4);
    const f = 3100 + rnd() * 1500;
    for (let i = 0; i < 2 + rnd() * 3; i++) blip(b + i * 0.13, f * (1 + rnd() * 0.2), f * (0.8 + rnd() * 0.7), 0.045, 0.022, { pan, wet: 0.4 });
  }
  whoosh(93.4, 95.2, 97, 0.24, { low: 240, high: 2600 });
  riser(94, 96, 0.08, "A3");
  [95, 95.25, 95.5, 95.75].forEach((b, i) => clap(b, 0.24 + i * 0.08));

  /* ---- the name ---- */
  impact(CUE.logo, 1);
  hat(CUE.logo, 2.4, 1, 0.1);
  kick(CUE.logo, 1);
  const NAME = ["D5", "E5", "F#5", "A5", "B5", "D6", "E6", "F#6", "A6", "B6", "D6", "F#6", "A6", "D7"];
  NAME.forEach((n, i) => marimba(CUE.logo + 0.5 + i * 0.125, n, 0.085, { to: props, pan: lerp(-0.45, 0.45, i / 13), echo: 0.14 }));
  bass(96, "D2", 3.6, 0.6);
  bass(100, "D2", 3.6, 0.46, 0.7);
  bass(104, "D2", 2.2, 0.34, 0.5);
  for (const b of [97, 98, 99]) kick(b, 0.8);
  for (const b of [100, 102]) kick(b, 0.6);
  for (const b of [97, 99]) clap(b, 0.5);
  for (let b = 96; b < 102; b += 0.5) hat(b + 0.25, 0.5 * (1 - (b - 96) / 7));
  // The three notes and the fourth, once more, for whoever is coming.
  LIGHTS.map((b) => b - CUE.three + 100).concat(102.25).forEach((b, i) => glass(b, ["F#5", "A5", "D6", "F#6"][i], [0.17, 0.17, 0.17, 0.23][i], { pan: [-0.2, 0.1, 0.24, 0][i] }));
  for (const b of [104, 105, 106, 107]) tick(b, 0.5 - (b - 104) * 0.07, b % 2 === 0, b % 2 ? 0.14 : -0.14);

  // Evening air under the outdoor scenes.
  for (const [from, to, level] of [[0, 19, 0.011], [86.5, 108, 0.012]]) {
    const g = gain(0, filter("lowpass", 700, 0.3, glue));
    g.gain.setValueAtTime(0, T(from));
    g.gain.linearRampToValueAtTime(level, T(from + 1));
    g.gain.setValueAtTime(level, T(to - 1.5));
    g.gain.linearRampToValueAtTime(0, T(to));
    hiss(T(from), T(to - from), g);
  }
  // The last chord is let go before the picture ends.
  out.gain.setValueAtTime(1, T(105));
  out.gain.linearRampToValueAtTime(0, T(108) - 0.02);

  waiting.sort((a, b) => a[0] - b[0]);
  const AHEAD = 0.5;
  const build = (until) => {
    while (waiting.length && waiting[0][0] < until) waiting.shift()[1]();
  };
  build(AHEAD * 2);
  for (let t = AHEAD; t < LENGTH; t += AHEAD) ctx.suspend(t).then(() => (build(t + AHEAD * 2), ctx.resume()));
  const done = await ctx.startRendering();
  return [done.getChannelData(0), done.getChannelData(1)];
}
export const score = async () => master(await mix());

/* ---- finishing: as loud as other videos in a feed, without squashing it ---- */
/** Loudness in LUFS, the way broadcasters measure it (ITU-R BS.1770). */
export function loudness([l, r]) {
  const pass = (d, [b0, b1, b2, a1, a2]) => {
    const o = new Float32Array(d.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) {
      const y = b0 * d[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = d[i];
      y2 = y1;
      y1 = o[i] = y;
    }
    return o;
  };
  const weigh = (d) => pass(pass(d, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]);
  const [a, b] = [weigh(l), weigh(r)];
  const size = RATE * 0.4, step = RATE * 0.1, power = [];
  for (let at = 0; at + size <= a.length; at += step) {
    let sum = 0;
    for (let i = at; i < at + size; i++) sum += a[i] * a[i] + b[i] * b[i];
    power.push(sum / size);
  }
  const level = (p) => -0.691 + 10 * Math.log10(p);
  const mean = (list) => list.reduce((s, p) => s + p, 0) / list.length;
  const loud = power.filter((p) => level(p) > -70);
  const gate = level(mean(loud)) - 10;
  return level(mean(loud.filter((p) => level(p) > gate)));
}
export function master(tracks, target = -14, ceiling = 0.79) {
  const ahead = Math.round(RATE * 0.004);
  let gain = 10 ** ((target - loudness(tracks)) / 20);
  let done;
  for (let turn = 0; turn < 3; turn++) {
    done = tracks.map((d) => new Float32Array(d.length));
    const n = tracks[0].length;
    const release = Math.exp(-1 / (RATE * 0.09));
    // How far each peak has to come down, spread over the few milliseconds before it.
    const need = new Float32Array(n);
    for (let i = 0; i < n; i++) need[i] = Math.min(1, ceiling / Math.max(1e-9, Math.abs(tracks[0][i]) * gain, Math.abs(tracks[1][i]) * gain));
    const queue = new Int32Array(n);
    let head = 0, tail = 0, held = 1;
    let smooth = 1;
    const attack = 1 - Math.exp(-3.2 / ahead);
    for (let i = 0; i < n; i++) {
      const j = Math.min(n - 1, i + ahead);
      if (i === 0) for (let k = 0; k <= j; k++) { while (tail > head && need[queue[tail - 1]] >= need[k]) tail--; queue[tail++] = k; }
      else if (i + ahead < n) { while (tail > head && need[queue[tail - 1]] >= need[j]) tail--; queue[tail++] = j; }
      while (queue[head] < i) head++;
      const low = need[queue[head]];
      held = low < held ? low : 1 - (1 - held) * release;
      if (held > low) held = Math.min(held, 1);
      smooth += (Math.min(held, 1) - smooth) * (held < smooth ? attack : 1);
      for (const ch of [0, 1]) done[ch][i] = clamp(tracks[ch][i] * gain * smooth, -ceiling, ceiling);
    }
    const now = loudness(done);
    if (Math.abs(now - target) < 0.1) break;
    gain *= 10 ** ((target - now) / 20);
  }
  return done;
}
/** 24-bit stereo WAV. */
export function wav([l, r]) {
  const n = l.length;
  const v = new DataView(new ArrayBuffer(44 + n * 6));
  const text = (at, s) => [...s].forEach((ch, i) => v.setUint8(at + i, ch.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + n * 6, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 6, true);
  v.setUint16(32, 6, true);
  v.setUint16(34, 24, true);
  text(36, "data");
  v.setUint32(40, n * 6, true);
  let at = 44;
  for (let i = 0; i < n; i++)
    for (const d of [l, r]) {
      const s = Math.round(clamp(d[i], -1, 1) * 8388607);
      v.setUint8(at++, s & 255);
      v.setUint8(at++, (s >> 8) & 255);
      v.setUint8(at++, (s >> 16) & 255);
    }
  return new Blob([v.buffer], { type: "audio/wav" });
}
