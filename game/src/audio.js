// Synthesised sound: every effect is an oscillator or a noise burst shaped in code,
// so the game ships no audio files and asks the network for nothing. A soft bass pulse
// ticks under play; the rest is short blips named for the event they mark.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let pulseStep = 0;
  let pulseTimer = 0;

  /** Browsers keep audio asleep until a gesture; the first key or click wakes it. */
  function wake() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    if (!context || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds);
  }

  function noise(seconds, volume) {
    if (!context || muted) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  /** The named effects the world asks for as its events land. */
  const effects = {
    shoot() { tone(880, 320, 0.07, 'square', 0.10); },
    hit() { tone(300, 140, 0.06, 'triangle', 0.16); },
    explode() { noise(0.22, 0.5); tone(160, 40, 0.22, 'sawtooth', 0.2); },
    bigExplode() { noise(0.45, 0.7); tone(120, 28, 0.45, 'sawtooth', 0.3); },
    pickup() { tone(660, 990, 0.09, 'sine', 0.22); },
    stepUp() { tone(523, 1046, 0.16, 'sine', 0.22); },
    graze() { tone(1320, 1760, 0.05, 'sine', 0.08); },
    hurt() { noise(0.3, 0.5); tone(220, 55, 0.35, 'sawtooth', 0.3); },
    breach() { tone(196, 98, 0.3, 'triangle', 0.25); },
    wave() { tone(392, 784, 0.22, 'triangle', 0.2); },
    over() { tone(392, 98, 0.8, 'triangle', 0.25); },
  };

  /** A quiet two-note bass pulse under play, stepping through a minor pattern. */
  function tickPulse(dt, playing) {
    if (!context || muted || !playing) return;
    pulseTimer -= dt;
    if (pulseTimer > 0) return;
    pulseTimer = 0.24;
    const pattern = [55, 55, 82.4, 55, 65.4, 55, 98, 73.4];
    tone(pattern[pulseStep % pattern.length], pattern[pulseStep % pattern.length], 0.2, 'triangle', 0.12);
    pulseStep += 1;
  }

  return {
    wake,
    play(name) { if (effects[name]) effects[name](); },
    tickPulse,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
}
