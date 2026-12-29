// Проверка проходимости основного уровня: npm run check:level
//
// Поиск в ширину по положениям героя. Физика повторяет игровую (те же числа из
// src/config.ts), но с запасом: прыжок и бег по умолчанию на 3% слабее настоящих,
// без «прощающих» окон. Если скрипт говорит, что Санта достижим, — уровень проходим.
// Угольки не учитываются: их можно раздавить или погасить. Костры и ямы смертельны.
//
// Флаги:
//   --print           напечатать карту по кускам с линейкой колонок
//   --coverage        показать, в какие колонки герой вообще может попасть
//   --handicap=0.9    насколько ослабить прыжок и бег (1 — как в игре)
//
// Нужен Node 22.18+ (скрипт импортирует .ts-файлы напрямую).
import { GRAVITY, PLAYER, TILE } from '../src/config.ts';
import { CHUNKS, LEVEL_HEIGHT } from '../src/level/mainLevelMap.ts';

const T = TILE, G = GRAVITY, DT = 1 / 60;
const HANDICAP = Number((process.argv.find((a) => a.startsWith('--handicap=')) ?? '=0.97').split('=')[1]);
// Размеры хитбоксов героя и костра заданы в src/entities/Snowman.ts и Campfire.ts.
const P = {
  run: PLAYER.runSpeed * HANDICAP,
  groundAccel: PLAYER.groundAccel,
  groundDecel: PLAYER.groundDecel,
  airAccel: PLAYER.airAccel,
  airDecel: PLAYER.airDecel,
  jump: PLAYER.jumpSpeed * HANDICAP,
  cut: PLAYER.jumpCutMultiplier,
  maxFall: PLAYER.maxFallSpeed,
  w: 24,
  h: 42,
};
const FIRE = { w: 16, h: 20 };

// --- Сборка сетки ---
const rows = Array.from({ length: LEVEL_HEIGHT }, () => '');
const chunkStart = [];
for (const chunk of CHUNKS) {
  const w = chunk.rows[0].length;
  chunk.rows.forEach((r, i) => { if (r.length !== w) throw new Error(`${chunk.name}: ряд ${i} длиной ${r.length} вместо ${w}`); });
  chunkStart.push({ name: chunk.name, x: rows[0].length, w });
  const pad = LEVEL_HEIGHT - chunk.rows.length;
  for (let y = 0; y < LEVEL_HEIGHT; y++) rows[y] += y < pad ? '.'.repeat(w) : chunk.rows[y - pad];
}
const W = rows[0].length, H = LEVEL_HEIGHT;
const solid = (c, r) => c < 0 || c >= W ? true : r < 0 || r >= H ? false : rows[r][c] === '#' || rows[r][c] === 'B';
const fires = [];
let start = null, santa = null;
const counts = {};
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
  const ch = rows[r][c];
  counts[ch] = (counts[ch] ?? 0) + 1;
  if (ch === 'f') fires.push({ l: c * T + (T - FIRE.w) / 2, r: c * T + (T + FIRE.w) / 2, t: (r + 1) * T - FIRE.h, b: (r + 1) * T });
  if (ch === 'P') start = { x: c * T + 16, y: (r + 1) * T };
  if (ch === 'S') santa = { x: c * T + 16, y: (r + 1) * T };
  if ('cfuSKP'.includes(ch) && !solid(c, r + 1)) console.log(`ВНИМАНИЕ: «${ch}» в колонке ${c}, ряд ${r} висит в воздухе`);
}
const firesByCol = new Map();
for (const f of fires) { const c = Math.floor(f.l / T); firesByCol.set(c, f); }

if (process.argv.includes('--print')) {
  for (const { name, x, w } of chunkStart) {
    console.log(`\n── ${name} (колонки ${x}–${x + w - 1})`);
    console.log('   ' + Array.from({ length: w }, (_, i) => (i % 10 === 0 ? String((i / 10) % 10) : ' ')).join(''));
    console.log('   ' + Array.from({ length: w }, (_, i) => String(i % 10)).join(''));
    const used = rows.map((r) => r.slice(x, x + w));
    const first = used.findIndex((r) => /[^.]/.test(r));
    for (let y = Math.max(0, first - 1); y < H; y++) console.log(String(y).padStart(2) + ' ' + used[y]);
  }
}

// --- Физика ---
const approach = (v, target, d) => (v < target ? Math.min(v + d, target) : Math.max(v - d, target));
const EPS = 0.001;
function hitsSolid(x, y) {
  const c0 = Math.floor((x - P.w / 2 + EPS) / T), c1 = Math.floor((x + P.w / 2 - EPS) / T);
  const r0 = Math.floor((y - P.h + EPS) / T), r1 = Math.floor((y - EPS) / T);
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (solid(c, r)) return true;
  return false;
}
function hitsFire(x, y) {
  const c0 = Math.floor((x - P.w / 2) / T), c1 = Math.floor((x + P.w / 2) / T);
  for (let c = c0; c <= c1; c++) {
    const f = firesByCol.get(c);
    if (f && x + P.w / 2 > f.l && x - P.w / 2 < f.r && y > f.t && y - P.h < f.b) return true;
  }
  return false;
}
const onGround = (x, y) => hitsSolid(x, y + 1);

/** Один шаг физики. s = {x, y, vx, vy, grounded}. Возвращает 'dead' | undefined. */
function step(s, dir, jumpHeld) {
  let rate;
  if (dir === 0) rate = s.grounded ? P.groundDecel : P.airDecel;
  else if (s.vx !== 0 && Math.sign(s.vx) !== dir) rate = s.grounded ? P.groundDecel : P.airAccel;
  else rate = s.grounded ? P.groundAccel : P.airAccel;
  s.vx = approach(s.vx, dir * P.run, rate * DT);
  if (s.rising) {
    if (s.vy >= 0) s.rising = false;
    else if (!jumpHeld) { s.vy *= P.cut; s.rising = false; }
  }
  s.vy = Math.min(s.vy + G * DT, P.maxFall);

  let nx = s.x + s.vx * DT;
  if (hitsSolid(nx, s.y)) {
    // Упёрся в стену: прижимаемся к границе клетки.
    if (s.vx > 0) nx = Math.floor((nx + P.w / 2) / T) * T - P.w / 2;
    else nx = Math.ceil((nx - P.w / 2) / T) * T + P.w / 2;
    if (hitsSolid(nx, s.y)) nx = s.x;
    s.vx = 0;
  }
  s.x = nx;

  let ny = s.y + s.vy * DT;
  s.grounded = false;
  if (hitsSolid(s.x, ny)) {
    if (s.vy > 0) { ny = Math.floor(ny / T) * T; s.grounded = true; }
    else ny = Math.ceil((ny - P.h) / T) * T + P.h;
    s.vy = 0;
  }
  s.y = ny;

  if (hitsFire(s.x, s.y)) return 'dead';
  if (s.y > H * T + 100) return 'dead';
}

const goalX = santa.x - 2 * T;
const QX = 4;
const vxClass = (vx) => { const a = Math.abs(vx); return a >= 0.9 * P.run ? Math.sign(vx) * 2 : a >= 0.45 * P.run ? Math.sign(vx) : 0; };
const classSpeed = [0, 0.45 * P.run, P.run];
const key = (s) => `${Math.round(s.x / QX)}|${Math.round(s.y)}|${vxClass(s.vx)}`;
const fromState = (s) => { const c = vxClass(s.vx); return { x: Math.round(s.x / QX) * QX, y: s.y, vx: Math.sign(c) * classSpeed[Math.abs(c)], vy: 0, grounded: true, rising: false }; };

// Набор действий из каждого положения: пройти немного, остановиться или прыгнуть
// (долгий/короткий прыжок, с разным управлением в воздухе).
const actions = [];
for (const d of [-1, 1]) for (const n of [2, 6]) for (const after of [d, 0]) actions.push({ kind: 'walk', d, n, after });
actions.push({ kind: 'walk', d: 0, n: 8, after: 0 });
for (const hold of [60, 3, 9]) {
  for (const d1 of [-1, 0, 1]) actions.push({ kind: 'jump', hold, d1, t: 999, d2: d1 });
  for (const d1 of [-1, 1]) for (const t of [8, 16, 26]) for (const d2 of [0, -d1]) actions.push({ kind: 'jump', hold, d1, t, d2 });
}

function simulate(s0, a) {
  const s = { ...s0 };
  let frames = 0;
  if (a.kind === 'walk') {
    for (; frames < a.n; frames++) {
      if (step(s, a.d, false) === 'dead') return null;
      if (s.x + P.w / 2 >= goalX) return { goal: true };
      if (!s.grounded) break;
    }
    while (!s.grounded && frames++ < 300) {
      if (step(s, a.after, false) === 'dead') return null;
      if (s.x + P.w / 2 >= goalX) return { goal: true };
    }
    return s.grounded ? s : null;
  }
  // Прыжок: нужен хотя бы кадр на земле.
  s.vy = -P.jump; s.rising = true; s.grounded = false;
  for (; frames < 300; frames++) {
    const dir = frames < a.t ? a.d1 : a.d2;
    if (step(s, dir, frames < a.hold) === 'dead') return null;
    if (s.x + P.w / 2 >= goalX) return { goal: true };
    if (s.grounded) return s;
  }
  return null;
}

const s0 = { x: start.x, y: start.y, vx: 0, vy: 0, grounded: true, rising: false };
const queue = [s0];
const seen = new Map([[key(s0), null]]);
let reached = false, maxX = s0.x, head = 0;
const reachedCols = new Set();
while (head < queue.length && !reached) {
  const cur = queue[head++];
  const base = fromState(cur);
  if (!onGround(base.x, base.y) || hitsSolid(base.x, base.y)) continue;
  for (const a of actions) {
    const res = simulate(base, a);
    if (!res) continue;
    if (res.goal) { reached = true; break; }
    const k = key(res);
    if (seen.has(k)) continue;
    seen.set(k, key(cur));
    queue.push(res);
    maxX = Math.max(maxX, res.x);
    reachedCols.add(Math.floor(res.x / T));
  }
}

console.log(`\nШирина уровня: ${W} клеток (${chunkStart.length} кусков). Объекты: угольков ${counts.c ?? 0}, костров ${counts.f ?? 0}, вёдер ${counts.u ?? 0}, фонарей ${counts.K ?? 0}.`);
console.log(`Запас физики: ${HANDICAP === 1 ? 'нет (точные значения)' : 'прыжок и бег ×' + HANDICAP}. Состояний просмотрено: ${seen.size}.`);
if (reached) console.log('РЕЗУЛЬТАТ: Санта достижим.');
else {
  process.exitCode = 1;
  const col = Math.floor(maxX / T);
  const ch = chunkStart.findLast((c) => c.x <= col);
  console.log(`РЕЗУЛЬТАТ: НЕ ПРОХОДИТСЯ. Дальше всего: колонка ${col} — кусок «${ch.name}», локальная колонка ${col - ch.x}.`);
}

// Какие опоры вообще достижимы: полезно, чтобы заметить недоступные платформы.
if (process.argv.includes('--coverage')) {
  for (const { name, x, w } of chunkStart) {
    const line = Array.from({ length: w }, (_, i) => (reachedCols.has(x + i) ? '█' : '·')).join('');
    console.log(line + ' ' + name);
  }
}
