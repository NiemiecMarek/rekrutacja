/**
 * Logika przebiegu poziomów (Faza 3).
 *
 * Decyzje (PLAN.md §0, trzeci blok, 12.12.2026):
 * - Bramka 3/3: poziom zaliczony dopiero przy wszystkich 3 poprawnych zadaniach;
 *   przy błędzie bieg kończy się na tym poziomie (README §4: „nie zaliczy juniora → intern”).
 * - One-shot: błędna odpowiedź kończy zadanie (wyjaśnienie → następne zadanie
 *   z puli poziomu); 3 zadania = 3 próby, bez powtórek.
 * - Ranga = najwyższy zaliczony poziom (0 zaliczeń → intern);
 *   podpoziom = podpoziom najwyższego zaliczonego poziomu (1/3 wczesny, 2/3 normalny, 3/3 zaawansowany).
 *
 * Stan ulotny — żyje wyłącznie w przeglądarce (PLAN.md §1).
 */

import { createRunner, type TaskRunner } from "./generator";
import { freshSeed } from "./generator/rng";
import type { CategoryResult, Level, Rank, Sublevel, TaskInstance } from "./types";

export const TASKS_PER_LEVEL = 3;

export const LEVEL_ORDER: Level[] = ["junior", "mid", "senior"];

export const RANK_ORDER: Rank[] = ["intern", "junior", "mid", "senior"];

export type RunPhase = "running" | "gate" | "finished";

export interface RunState {
  categoryId: string;
  runner: TaskRunner;
  phase: RunPhase;
  /** Poziom aktualnie rozgrywany (albo ostatni — moment zakończenia biegu). */
  level: Level;
  /** Index bieżącego zadania w poziomie (0..2) — w fazie „running”. */
  taskIndex: number;
  task: TaskInstance | null;
  /** Wyniki zadań bieżącego poziomu (dopisywane przy każdym sprawdzeniu). */
  levelResults: boolean[];
  /** Liczba poprawnych odpowiedzi w bieżącym poziomie. */
  correctCount: number;
  /** Liczba poprawnych na poziom, w całym biegu. */
  passed: Record<Level, number>;
  /** Wynik po zakończeniu biegu (phase „finished”). */
  rank: Rank | null;
  sublevel: Sublevel | null;
}

/** Mapowanie liczby poprawnych na podpoziom (decyzja 12.12.2026: liniowo 1/2/3). */
export function sublevelOf(count: number): Sublevel | null {
  if (count <= 0) return null;
  if (count === 1) return "early";
  if (count === 2) return "normal";
  return "advanced";
}

/** Bramka poziomu (decyzja 12.12.2026: 3/3). */
export function isLevelPassed(correctCount: number): boolean {
  return correctCount === TASKS_PER_LEVEL;
}

export function createRun(categoryId: string): RunState {
  // Nowe ziarno na każdy bieg (decyzja 14.12.2026): kolejne biegi losują
  // inne zadania w innej kolejności. Determinizm został tylko dla testów
  // (createRunner z jawnym ziarnem).
  const runner = createRunner({ seed: freshSeed() }, categoryId);
  const base: RunState = {
    categoryId,
    runner,
    phase: "running",
    level: "junior",
    taskIndex: 0,
    task: null,
    levelResults: [],
    correctCount: 0,
    passed: { junior: 0, mid: 0, senior: 0 },
    rank: null,
    sublevel: null,
  };
  const task = runner.next("junior");
  return { ...base, task };
}

/** Wynik z liczby zaliczeń per poziom (README §4: ranga = najwyższy zaliczony poziom). */
export function computeResult(passed: Record<Level, number>): {
  rank: Rank;
  sublevel: Sublevel | null;
} {
  let rank: Rank = "intern";
  let sublevel: Sublevel | null = null;
  for (const lvl of LEVEL_ORDER) {
    if (isLevelPassed(passed[lvl])) {
      rank = lvl;
      sublevel = sublevelOf(passed[lvl]);
    }
  }
  return { rank, sublevel };
}

function finishRun(state: RunState): RunState {
  const { rank, sublevel } = computeResult(state.passed);
  return { ...state, phase: "finished", task: null, rank, sublevel };
}

/**
 * Odnotowuje wynik bieżącego zadania (one-shot). Po trzecim zadaniu
 * poziomu zamyka poziom — faza „gate”.
 */
export function submitAnswer(state: RunState, correct: boolean): RunState {
  if (state.phase !== "running" || !state.task) return state;
  const correctCount = state.correctCount + (correct ? 1 : 0);
  const levelResults = [...state.levelResults, correct];
  const passed = { ...state.passed, [state.level]: correctCount };
  const taskIndex = state.taskIndex + 1;
  if (taskIndex < TASKS_PER_LEVEL) {
    const task = state.runner.next(state.level);
    return { ...state, correctCount, levelResults, passed, taskIndex, task };
  }
  return { ...state, correctCount, levelResults, passed, taskIndex, task: null, phase: "gate" };
}

/** Po bramce: następny poziom albo koniec biegu (twarda bramka 3/3). */
export function advanceFromGate(state: RunState): RunState {
  const levelIdx = LEVEL_ORDER.indexOf(state.level);
  const passedLevel = isLevelPassed(state.passed[state.level]);
  if (!passedLevel || levelIdx === LEVEL_ORDER.length - 1) {
    return finishRun(state);
  }
  const level = LEVEL_ORDER[levelIdx + 1];
  const task = state.runner.next(level);
  return { ...state, phase: "running", level, taskIndex: 0, task, levelResults: [], correctCount: 0 };
}

/** Wynik zakończonego biegu → wpis do store'u progresu (App). */
export function toCategoryResult(state: RunState): CategoryResult {
  return {
    categoryId: state.categoryId,
    rank: state.rank ?? "intern",
    sublevel: state.sublevel,
    passed: { ...state.passed },
    reached: state.level,
  };
}

/** Wynik ogólny: najniższa wspólna ranga (decyzja 12.12.2026: „najsłabsze ogniwo”). */
export function overallRank(results: CategoryResult[]): Rank | null {
  if (results.length === 0) return null;
  let min: Rank = results[0].rank;
  for (const r of results) {
    if (RANK_ORDER.indexOf(r.rank) < RANK_ORDER.indexOf(min)) min = r.rank;
  }
  return min;
}