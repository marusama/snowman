import { buildAsciiLevel } from './asciiLevel';
import { CHUNKS, LEVEL_HEIGHT } from './mainLevelMap';
import type { LevelData } from './types';

/** Основной уровень игры. Саму карту смотри и правь в `mainLevelMap.ts`. */
export function buildMainLevel(): LevelData {
  return buildAsciiLevel(CHUNKS, LEVEL_HEIGHT);
}
