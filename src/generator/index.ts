/**
 * Silnik generatora zadań (Faza 2).
 *
 * - Ziarno na bieg (decyzja 14.12.2026): każdy bieg dostaje własne, losowe
 *   ziarno, więc kolejne biegi losują inne zadania. Wcześniej: jedno ziarno
 *   na załadowanie strony i każdy restart odtwarzał DOKŁADNIE ten sam ciąg
 *   (obserwacja Marka: dwa odpalenia = identyczne zadania w identycznej
 *   kolejności). Determinizm zostaje dla testów: createRunner z jawnym
 *   ziarnem daje powtarzalny ciąg.
 * - Antypowtórki: runner pilnuje, żeby ten sam wariant nie wyszedł dwa razy
 *   pod rząd, dopóki pula wariantów danego poziomu się nie wyczerpie
 *   (potem licznik cyklu rośnie: `wariant#2`, `wariant#3`, ...).
 * - Pula tokenów: tasowana na instancję (różnorodność prezentacji,
 *   deterministycznie względem ziarna) — ocena idzie po id tokena, więc
 *   kolejność nie wpływa na wynik.
 * - Zero zapisu na serwerze: cały stan żyje w pamięci przeglądarki.
 */

import type { AnswerSpec, Level, TaskInstance } from "../types";
import { AI_PROMPTING_VARIANTS } from "./ai-prompting";
import { CONTAINERS_VARIANTS } from "./containers";
import { mulberry32, type Rng } from "./rng";
import { THREADS_VARIANTS } from "./threads";
import type { TaskVariant } from "./variant";

export interface TaskSession {
  seed: number;
}

/** Mieszanie ziarna sesji z id kategorii — osobny, deterministyczny ciąg na kategorię. */
function mixSeed(seed: number, categoryId: string): number {
  let h = seed >>> 0;
  for (let i = 0; i < categoryId.length; i++) {
    h = Math.imul(h ^ categoryId.charCodeAt(i), 0x9e3779b1) >>> 0;
  }
  return h >>> 0;
}

const REGISTRY: Record<string, TaskVariant[]> = {
  threads: THREADS_VARIANTS,
  containers: CONTAINERS_VARIANTS,
  "ai-prompting": AI_PROMPTING_VARIANTS,
};

/** Czy kategoria ma generator (Faza 4: wszystkie trzy kategorie MVP). */
export function hasGenerator(categoryId: string): boolean {
  return categoryId in REGISTRY;
}

/**
 * Pojemność puli (PLAN.md §3: „zliczyć kombinacje”):
 * liczba rozłącznych instance = warianty × ich przestrzenie parametrów.
 */
export function combinationCount(categoryId: string): number {
  const variants = REGISTRY[categoryId];
  if (!variants) return 0;
  return variants.reduce((sum, v) => sum + v.paramSpace, 0);
}

/**
 * Runner generuje zadania dla jednej kategorii. Posiada własny rng
 * (wysiewony z ziarna sesji) i własną historię wydań — przez to jest
 * odporny na podwójny render (StrictMode) i deterministyczny.
 */
export interface TaskRunner {
  readonly categoryId: string;
  /** Ziarno tego biegu (stopka biegu; restart = nowe ziarno). */
  readonly seed: number;
  /** Zwraca kolejne zadanie dla danego poziomu albo null (brak wariantów). */
  next(level: Level): TaskInstance | null;
  /** Liczba wydań w tej sesji runnera. */
  issuedCount(): number;
}

/** Tasowanie kolejności puli tokenów (Fisher–Yates). Deterministyczne względem ziarna. */
function shuffleTokens(answer: AnswerSpec, rng: Rng): AnswerSpec {
  if (answer.kind !== "slots") return answer;
  const tokens = [...answer.tokens];
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  return { ...answer, tokens };
}

export function createRunner(session: TaskSession, categoryId: string): TaskRunner {
  const variants = REGISTRY[categoryId] ?? [];
  const rng: Rng = mulberry32(mixSeed(session.seed, categoryId));
  const issued: Record<string, number> = {};
  let count = 0;

  return {
    categoryId,
    seed: session.seed,
    next(level: Level): TaskInstance | null {
      const byLevel = variants.filter((v) => v.level === level);
      if (byLevel.length === 0) return null;
      // Antypowtórki: najpierw niewydane; gdy wszystkie wydane — nowy cykl.
      const fresh = byLevel.filter((v) => !(v.id in issued));
      const pool = fresh.length > 0 ? fresh : byLevel;
      const variant = pool[Math.floor(rng() * pool.length)];
      const cycle = (issued[variant.id] ?? 0) + 1;
      issued[variant.id] = cycle;
      count++;
      const body = variant.build(rng);
      return {
        id: `${variant.id}#${cycle}`,
        variantId: variant.id,
        ...body,
        answer: shuffleTokens(body.answer, rng),
      };
    },
    issuedCount() {
      return count;
    },
  };
}

// ---------------------------------------------------------------------------
// Klienckie sprawdzanie odpowiedzi (decyzja 12.12.2026: ocena natychmiast)
// ---------------------------------------------------------------------------

/** Normalizacja odpowiedzi tekstowej: trim, lowercase, pojedyncze spacje. */
export function normalizeText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export type AnswerSelection = string | string[] | Record<string, string> | null;

/** Zwraca true/false po sprawdzeniu, null gdy kandydat jeszcze nie odpowiedział. */
export function checkAnswer(spec: AnswerSpec, selection: AnswerSelection): boolean | null {
  if (selection === null) return null;
  switch (spec.kind) {
    case "single":
      return typeof selection === "string" && selection === spec.correctId;
    case "multi": {
      if (!Array.isArray(selection)) return false;
      const sel = [...selection].sort();
      const correct = [...spec.correctIds].sort();
      return (
        sel.length === correct.length && sel.every((v, i) => v === correct[i])
      );
    }
    case "text": {
      if (typeof selection !== "string") return false;
      const norm = normalizeText(selection);
      return spec.accepted.some((a) => normalizeText(a) === norm);
    }
    case "slots": {
      if (selection === null) return null;
      if (typeof selection !== "object" || Array.isArray(selection)) return false;
      const sel = selection as Record<string, string>;
      return spec.slots.every((s) => sel[s.id] === s.correctTokenId);
    }
  }
}