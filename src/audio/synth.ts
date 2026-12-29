/**
 * Кирпичики синтеза: тон с изменяющейся высотой и шумовой всплеск. Из них собраны
 * и звуковые эффекты, и музыка. Функции принимают любой аудиоконтекст, в том числе
 * «офлайновый», который рисует звук в память, — так громкость можно измерить без колонок.
 */

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Частота ноты по названию: 'A4' → 440, 'C5', 'F#3', 'Bb2'. */
export function noteFrequency(name: string): number {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Непонятная нота «${name}»`);
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  const midi = 12 * (Number(match[3]) + 1) + SEMITONES[match[1]] + accidental;
  return 440 * 2 ** ((midi - 69) / 12);
}

export interface ToneOptions {
  type: OscillatorType;
  /** Начальная частота, Гц. */
  from: number;
  /** Конечная частота, если тон скользит. */
  to?: number;
  duration: number;
  volume: number;
  /** Какую долю длительности звук держится на полной громкости, прежде чем затухать. */
  hold?: number;
  /** Дрожание высоты: частота дрожания и размах, Гц. */
  vibrato?: { rate: number; depth: number };
}

export function tone(ctx: BaseAudioContext, destination: AudioNode, start: number, options: ToneOptions): void {
  const end = start + options.duration;
  const oscillator = ctx.createOscillator();
  oscillator.type = options.type;
  oscillator.frequency.setValueAtTime(options.from, start);
  if (options.to) oscillator.frequency.exponentialRampToValueAtTime(options.to, end);

  if (options.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = options.vibrato.rate;
    depth.gain.value = options.vibrato.depth;
    lfo.connect(depth).connect(oscillator.frequency);
    lfo.start(start);
    lfo.stop(end + 0.02);
  }

  // Быстрая атака без щелчка, затем плавное затухание.
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(options.volume, start + 0.006);
  if (options.hold) gain.gain.setValueAtTime(options.volume, start + options.duration * options.hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  oscillator.connect(gain).connect(destination);
  oscillator.start(start);
  oscillator.stop(end + 0.02);
}

export interface NoiseOptions {
  duration: number;
  volume: number;
  filter: BiquadFilterType;
  /** Частота фильтра в начале и, если она скользит, в конце, Гц. */
  from: number;
  to?: number;
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Секунда белого шума, одна на контекст. */
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

export function noise(ctx: BaseAudioContext, destination: AudioNode, start: number, options: NoiseOptions): void {
  const end = start + options.duration;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = options.filter;
  filter.frequency.setValueAtTime(options.from, start);
  if (options.to) filter.frequency.exponentialRampToValueAtTime(options.to, end);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(options.volume, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  source.connect(filter).connect(gain).connect(destination);
  source.start(start);
  source.stop(end + 0.02);
}
