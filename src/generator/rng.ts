/**
 * Deterministyczny generator liczb pseudolosowych (mulberry32).
 * Jedno ziarno (seed) na sesję → powtarzalny ciąg zadań w obrębie sesji
 * (PLAN.md §3: „seedowanie deterministyczne na sesję”).
 */

export type Rng = () => number;

/** Mulberry32 — szybki, deterministyczny PRNG zwracający liczby z [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nowe ziarno sesji — oparte o czas + entropię przeglądarki. */
export function freshSeed(): number {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && "getRandomValues" in cryptoObj) {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    return buf[0];
  }
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

/** Liczba całkowita z przedziału domkniętym [min, max]. */
export function intBetween(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Losowy element nie-pustej tablicy. */
export function pick<T>(rng: Rng, arr: readonly T[]): T {
  if (arr.length === 0) {
    throw new Error("pick: empty array");
  }
  return arr[Math.floor(rng() * arr.length)];
}