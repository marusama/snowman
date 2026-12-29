import type * as Phaser from 'phaser';
import { AUDIO } from '../config';
import { buildSong, playMusicEvent, type Song } from './music';
import { SFX, type SfxName } from './sfx';

/** Как часто планировщик музыки просыпается, мс, и на сколько секунд вперёд ставит ноты. */
const SCHEDULER_INTERVAL_MS = 50;
const SCHEDULE_AHEAD = 0.3;

const STORAGE_KEYS = { music: 'snowman.music', sound: 'snowman.sound' };

function loadFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

function saveFlag(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? 'on' : 'off');
  } catch {
    // Хранилище недоступно (например, приватный режим) — настройка просто не запомнится.
  }
}

/**
 * Весь звук игры: синтезированные эффекты и фоновая музыка. Один экземпляр на игру,
 * он живёт дольше сцены — поэтому музыка не начинается заново после каждой гибели.
 */
class AudioEngine {
  private ctx?: AudioContext;
  private sfxBus?: GainNode;
  private musicBus?: GainNode;
  private musicInput?: AudioNode;

  private song?: Song;
  /** Момент по часам аудио, когда начался текущий круг музыки. */
  private loopStart?: number;
  private nextEvent = 0;
  /** На какой четверти музыку поставили на паузу. */
  private pausedAtBeat = 0;

  private music = loadFlag(STORAGE_KEYS.music);
  private sound = loadFlag(STORAGE_KEYS.sound);

  get musicOn(): boolean {
    return this.music;
  }

  get soundOn(): boolean {
    return this.sound;
  }

  /** Подключается к аудиосистеме движка. Если браузер не умеет Web Audio, игра остаётся беззвучной. */
  init(soundManager: Phaser.Sound.BaseSoundManager): void {
    if (this.ctx) return;
    // Контекст есть только у менеджера на Web Audio; у запасных вариантов движка его нет.
    const context = 'context' in soundManager ? (soundManager.context as AudioContext | undefined) : undefined;
    if (!context) return;
    this.ctx = context;

    this.sfxBus = context.createGain();
    this.sfxBus.gain.value = AUDIO.sfxVolume;
    this.sfxBus.connect(context.destination);

    // Музыка идёт через фильтр, срезающий резкие верха прямоугольной волны.
    this.musicBus = context.createGain();
    this.musicBus.gain.value = this.music ? AUDIO.musicVolume : 0;
    this.musicBus.connect(context.destination);
    const softener = context.createBiquadFilter();
    softener.type = 'lowpass';
    softener.frequency.value = 2400;
    softener.connect(this.musicBus);
    this.musicInput = softener;

    this.song = buildSong();
    window.setInterval(() => this.scheduleMusic(), SCHEDULER_INTERVAL_MS);

    // Браузер не даёт звучать до первого действия игрока. Движок сам снимает этот
    // запрет, а здесь страховка на случай, если он пропустил событие.
    const resume = () => {
      if (context.state === 'suspended' && !document.hidden) void context.resume();
    };
    window.addEventListener('keydown', resume);
    window.addEventListener('pointerdown', resume);
  }

  play(name: SfxName): void {
    if (!this.ctx || !this.sfxBus || !this.sound) return;
    SFX[name](this.ctx, this.sfxBus, this.ctx.currentTime + 0.01);
  }

  /** Включает или выключает музыку; возвращает новое состояние. */
  toggleMusic(): boolean {
    this.music = !this.music;
    saveFlag(STORAGE_KEYS.music, this.music);

    if (this.ctx && this.musicBus && this.song) {
      const now = this.ctx.currentTime;
      const secondsPerBeat = 60 / AUDIO.tempo;
      if (this.music) {
        // Продолжаем с того места, где остановились.
        this.loopStart = now + 0.1 - this.pausedAtBeat * secondsPerBeat;
        this.nextEvent = this.song.events.findIndex((event) => event.beat >= this.pausedAtBeat);
        if (this.nextEvent < 0) this.nextEvent = 0;
      } else if (this.loopStart !== undefined) {
        this.pausedAtBeat = Math.max(0, (now - this.loopStart) / secondsPerBeat) % this.song.lengthInBeats;
      }
      // Плавно, чтобы не было щелчка и уже запланированные ноты затихли.
      this.musicBus.gain.setTargetAtTime(this.music ? AUDIO.musicVolume : 0, now, 0.05);
    }
    return this.music;
  }

  /** Включает или выключает звуковые эффекты; возвращает новое состояние. */
  toggleSound(): boolean {
    this.sound = !this.sound;
    saveFlag(STORAGE_KEYS.sound, this.sound);
    return this.sound;
  }

  /**
   * Ставит в расписание ноты на ближайшие доли секунды. Точное время нот задают
   * часы аудио, а не этот таймер, поэтому музыка не «плавает», даже если таймер опоздал.
   */
  private scheduleMusic(): void {
    const { ctx, song, musicInput } = this;
    if (!ctx || !song || !musicInput || !this.music || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const secondsPerBeat = 60 / AUDIO.tempo;
    if (this.loopStart === undefined) {
      this.loopStart = now + 0.15;
      this.nextEvent = 0;
    }

    for (;;) {
      const event = song.events[this.nextEvent];
      const time = this.loopStart + event.beat * secondsPerBeat;
      if (time > now + SCHEDULE_AHEAD) break;
      // Ноты, время которых уже прошло (вкладка «спала»), пропускаем.
      if (time >= now - 0.02) playMusicEvent(ctx, musicInput, event, Math.max(time, now), secondsPerBeat);

      this.nextEvent++;
      if (this.nextEvent >= song.events.length) {
        this.nextEvent = 0;
        this.loopStart += song.lengthInBeats * secondsPerBeat;
      }
    }
  }
}

export const audio = new AudioEngine();
