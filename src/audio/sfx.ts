import { noise, noteFrequency, tone } from './synth';

/** Звуковой эффект: планирует свои тоны и шумы начиная с момента `start`. */
type Effect = (ctx: BaseAudioContext, destination: AudioNode, start: number) => void;

/** Несколько нот подряд одним тембром. */
function arpeggio(notes: string[], step: number, noteDuration: number, type: OscillatorType, volume: number): Effect {
  return (ctx, destination, start) => {
    notes.forEach((name, i) => {
      tone(ctx, destination, start + i * step, { type, from: noteFrequency(name), duration: noteDuration, volume });
    });
  };
}

/** Все звуки игры. Короткие и «приставочные», под пиксель-арт. */
export const SFX = {
  /** Прыжок: короткий взлёт вверх. */
  jump: (ctx, destination, start) => {
    tone(ctx, destination, start, { type: 'square', from: 280, to: 560, duration: 0.13, volume: 0.3 });
  },

  /** Уголёк погашен: глухой шлепок и шипение пара. */
  stomp: (ctx, destination, start) => {
    tone(ctx, destination, start, { type: 'square', from: 220, to: 70, duration: 0.12, volume: 0.45 });
    noise(ctx, destination, start + 0.02, { filter: 'lowpass', from: 3200, to: 700, duration: 0.2, volume: 0.4 });
  },

  /** Бросок снежка: короткий свист. */
  throw: (ctx, destination, start) => {
    noise(ctx, destination, start, { filter: 'bandpass', from: 1900, to: 700, duration: 0.1, volume: 0.5 });
    tone(ctx, destination, start, { type: 'triangle', from: 720, to: 360, duration: 0.09, volume: 0.25 });
  },

  /** Снежок рассыпался. */
  snowburst: (ctx, destination, start) => {
    noise(ctx, destination, start, { filter: 'highpass', from: 2400, duration: 0.06, volume: 0.3 });
  },

  /** Подобрано ведро: бодрый пробег вверх. */
  pickup: arpeggio(['C5', 'E5', 'G5', 'C6'], 0.065, 0.11, 'square', 0.28),

  /** Снеговик тает: долгий дрожащий спуск. */
  melt: (ctx, destination, start) => {
    tone(ctx, destination, start, {
      type: 'triangle',
      from: 520,
      to: 90,
      duration: 0.65,
      volume: 0.55,
      hold: 0.3,
      vibrato: { rate: 9, depth: 22 },
    });
    noise(ctx, destination, start, { filter: 'lowpass', from: 1500, to: 300, duration: 0.5, volume: 0.15 });
  },

  /** Падение в яму: быстрый спуск. */
  fall: (ctx, destination, start) => {
    tone(ctx, destination, start, { type: 'square', from: 520, to: 70, duration: 0.4, volume: 0.3 });
  },

  /** Зажёгся фонарь: два колокольчика. */
  checkpoint: (ctx, destination, start) => {
    tone(ctx, destination, start, { type: 'sine', from: noteFrequency('E6'), duration: 0.3, volume: 0.35 });
    tone(ctx, destination, start + 0.1, { type: 'sine', from: noteFrequency('B6'), duration: 0.5, volume: 0.35 });
  },

  /** Из костра выскочили угольки: хлопок и два «прыга». */
  erupt: (ctx, destination, start) => {
    noise(ctx, destination, start, { filter: 'lowpass', from: 1400, to: 250, duration: 0.25, volume: 0.7 });
    tone(ctx, destination, start + 0.03, { type: 'square', from: 300, to: 900, duration: 0.1, volume: 0.22 });
    tone(ctx, destination, start + 0.11, { type: 'square', from: 360, to: 1000, duration: 0.1, volume: 0.22 });
  },

  /** Жизни кончились: печальный спуск. */
  gameOver: (ctx, destination, start) => {
    ['E4', 'C4', 'A3'].forEach((name, i) => {
      tone(ctx, destination, start + i * 0.28, { type: 'triangle', from: noteFrequency(name), duration: 0.3, volume: 0.5, hold: 0.5 });
    });
    tone(ctx, destination, start + 0.84, { type: 'triangle', from: noteFrequency('A2'), duration: 0.8, volume: 0.55, hold: 0.3 });
  },

  /** Письмо доставлено: фанфара и аккорд. */
  win: (ctx, destination, start) => {
    arpeggio(['C5', 'E5', 'G5', 'C6'], 0.1, 0.14, 'square', 0.26)(ctx, destination, start);
    ['C6', 'E6', 'G6'].forEach((name) => {
      tone(ctx, destination, start + 0.42, { type: 'square', from: noteFrequency(name), duration: 0.7, volume: 0.14, hold: 0.4 });
    });
  },
} satisfies Record<string, Effect>;

export type SfxName = keyof typeof SFX;
