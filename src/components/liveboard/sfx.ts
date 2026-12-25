/** Quiet chalk and duster sounds, made from filtered noise so there is nothing to download. */
let context: AudioContext | null = null;

function noise(seconds: number, frequency: number, volume: number, strokes: number) {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.floor(rate * seconds), rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    // Each stroke swells and dies, with grain so it scratches and does not hiss.
    const swell = Math.sin(((i / data.length) * strokes % 1) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * swell * (Math.random() > 0.35 ? 1 : 0.2);
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = frequency;
  filter.Q.value = 0.9;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  return { source, gain };
}

let chalk: ReturnType<typeof noise> | null = null;

/** Scratches for as long as the chalk is moving. */
export function scratch(on: boolean) {
  if (!on && !chalk) return;
  if (!chalk) {
    chalk = noise(1.8, 3200, 0, 10);
    chalk.source.loop = true;
    chalk.source.start();
  }
  if (on && context!.state === "suspended") void context!.resume();
  chalk.gain.gain.setTargetAtTime(on ? 0.05 : 0, context!.currentTime, 0.015);
}

export const dusterSound = () => noise(0.6, 700, 0.12, 2).source.start();
