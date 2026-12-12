// Model danych (PLAN.md §1). W MVP wszystko żyje tylko w przeglądarce.
// Typy zadań (TaskTemplate / TaskInstance) dobędziemy w Fazie 2 — generator.

export type Lang = "pl" | "en";

export type Rank = "intern" | "junior" | "mid" | "senior";

export type Sublevel = "early" | "normal" | "advanced";

export type Level = "junior" | "mid" | "senior";

export interface Category {
  id: string;
  namePl: string;
  nameEn: string;
  /** Kolejność zakładki na stronie głównej. */
  order: number;
}

/** Wynik kategorii: ranga + podpoziom + liczba zaliczeń per poziom (0–3). */
export interface CategoryResult {
  categoryId: string;
  rank: Rank;
  sublevel: Sublevel | null;
  passed: Record<Level, number>;
}

/**
 * Wynik ogólny: per kategoria + jeden wynik syntetyczny.
 * Decyzja 12.12.2026: overallRank = najniższa wspólna ranga („najsłabsze ogniwo").
 */
export interface OverallResult {
  perCategory: CategoryResult[];
  overallRank: Rank | null;
}

/** Stan kandydata w sesji (ulotny, tylko w przeglądarce). */
export interface Progress {
  results: CategoryResult[];
}