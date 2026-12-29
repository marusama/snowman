import { noise, noteFrequency, tone } from './synth';

/**
 * Фоновая музыка — «Jingle Bells» (Джеймс Пьерпонт, 1857; общественное достояние).
 * Три голоса: мелодия, бас и тихие бубенцы на каждую долю.
 *
 * Мелодия записана тактами по четыре четверти: «нота:длительность в четвертях».
 */
const CHORUS = [
  'E5:1 E5:1 E5:2',
  'E5:1 E5:1 E5:2',
  'E5:1 G5:1 C5:1.5 D5:.5',
  'E5:4',
  'F5:1 F5:1 F5:1.5 F5:.5',
  'F5:1 E5:1 E5:1 E5:.5 E5:.5',
  'E5:1 D5:1 D5:1 E5:1',
  'D5:2 G5:2',
  'E5:1 E5:1 E5:2',
  'E5:1 E5:1 E5:2',
  'E5:1 G5:1 C5:1.5 D5:.5',
  'E5:4',
  'F5:1 F5:1 F5:1.5 F5:.5',
  'F5:1 E5:1 E5:1 E5:.5 E5:.5',
  'G5:1 G5:1 F5:1 D5:1',
  'C5:4',
];
const CHORUS_CHORDS = ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];

const VERSE = [
  'G4:1 E5:1 D5:1 C5:1',
  'G4:3 G4:.5 G4:.5',
  'G4:1 E5:1 D5:1 C5:1',
  'A4:4',
  'A4:1 F5:1 E5:1 D5:1',
  'B4:4',
  'G5:1 G5:1 F5:1 D5:1',
  'E5:4',
  'G4:1 E5:1 D5:1 C5:1',
  'G4:4',
  'G4:1 E5:1 D5:1 C5:1',
  'A4:3 A4:1',
  'A4:1 F5:1 E5:1 D5:1',
  'G5:1 G5:1 G5:1 G5:1',
  'A5:1 G5:1 F5:1 D5:1',
  'C5:2 G5:2',
];
const VERSE_CHORDS = ['C', 'C', 'C', 'F', 'F', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'F', 'C', 'G', 'C'];

/** Бас на первую и третью долю такта: основной тон аккорда и его квинта. */
const BASS: Record<string, [string, string]> = {
  C: ['C3', 'G2'],
  F: ['F2', 'C3'],
  G: ['G2', 'D3'],
  D: ['D3', 'A2'],
};

const BEATS_PER_BAR = 4;

type Voice = 'lead' | 'bass' | 'bell';

export interface MusicEvent {
  /** Когда звучит, в четвертях от начала круга. */
  beat: number;
  /** Длительность в четвертях. */
  length: number;
  voice: Voice;
  frequency: number;
}

export interface Song {
  events: MusicEvent[];
  /** Длина круга в четвертях: после неё музыка начинается сначала. */
  lengthInBeats: number;
}

/** Превращает запись мелодии в расписание нот. Круг: припев, затем куплет. */
export function buildSong(): Song {
  const bars = [...CHORUS, ...VERSE];
  const chords = [...CHORUS_CHORDS, ...VERSE_CHORDS];
  const events: MusicEvent[] = [];

  bars.forEach((bar, barIndex) => {
    const barStart = barIndex * BEATS_PER_BAR;

    let beat = 0;
    for (const token of bar.split(' ')) {
      const [name, length] = token.split(':');
      events.push({ beat: barStart + beat, length: Number(length), voice: 'lead', frequency: noteFrequency(name) });
      beat += Number(length);
    }
    if (beat !== BEATS_PER_BAR) throw new Error(`Такт ${barIndex + 1} («${bar}») длиной ${beat}, а не ${BEATS_PER_BAR}`);

    const [root, fifth] = BASS[chords[barIndex]];
    events.push({ beat: barStart, length: 1.5, voice: 'bass', frequency: noteFrequency(root) });
    events.push({ beat: barStart + 2, length: 1.5, voice: 'bass', frequency: noteFrequency(fifth) });

    for (let i = 0; i < BEATS_PER_BAR; i++) {
      events.push({ beat: barStart + i, length: 0.25, voice: 'bell', frequency: 0 });
    }
  });

  events.sort((a, b) => a.beat - b.beat);
  return { events, lengthInBeats: bars.length * BEATS_PER_BAR };
}

/** Проигрывает одну ноту. `secondsPerBeat` — длительность четверти. */
export function playMusicEvent(
  ctx: BaseAudioContext,
  destination: AudioNode,
  event: MusicEvent,
  start: number,
  secondsPerBeat: number,
): void {
  const duration = event.length * secondsPerBeat;

  if (event.voice === 'lead') {
    // Нота чуть короче своей доли, чтобы одинаковые ноты подряд не сливались.
    tone(ctx, destination, start, { type: 'square', from: event.frequency, duration: duration * 0.92, volume: 0.42, hold: 0.45 });
  } else if (event.voice === 'bass') {
    tone(ctx, destination, start, { type: 'triangle', from: event.frequency, duration, volume: 0.6, hold: 0.3 });
  } else {
    noise(ctx, destination, start, { filter: 'bandpass', from: 7000, duration: 0.07, volume: 0.22 });
  }
}
