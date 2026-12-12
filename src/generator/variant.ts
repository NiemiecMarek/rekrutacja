/**
 * Wspólny kontrakt wariantu zadania (Faza 4).
 *
 * Kategorie (threads, containers, ai-prompting) implementują ten sam kształt,
 * więc rejestr w `index.ts` trzyma je polymorficznie: jedna kategoria =
 * jedna tablica wariantów + jeden wpis w rejestrze.
 */

import type { AnswerOption, Level, TaskInstance } from "../types";
import type { Rng } from "./rng";

export interface TaskVariant {
  id: string;
  archetype: string;
  domain: string;
  level: Level;
  constraint: string;
  /** Ile rozłącznych zestawów parametrów generuje ten wariant. */
  paramSpace: number;
  build: (rng: Rng) => Omit<TaskInstance, "id" | "variantId">;
}

/** Skrót na opcję odpowiedzi dwujęzycznej. */
export const opt = (id: string, pl: string, en: string): AnswerOption => ({
  id,
  text: { pl, en },
});