// Model danych (PLAN.md §1). W MVP wszystko żyje tylko w przeglądarce.
// Schemat zadania (Faza 2): TaskTemplate = formuła z puli parametrów,
// TaskInstance = wygenerowane zadanie (szablon + parametry + seed).

export type Lang = "pl" | "en";

export type Rank = "intern" | "junior" | "mid" | "senior";

export type Sublevel = "early" | "normal" | "advanced";

export type Level = "junior" | "mid" | "senior";

export interface Category {
  id: string;
  namePl: string;
  nameEn: string;
  /** Krótki opis na ekranie startu (co sprawdza kategoria), PL/EN. */
  descPl: string;
  descEn: string;
  /** Kolejność zakładki na stronie głównej. */
  order: number;
}

/** Wynik kategorii: ranga + podpoziom + liczba zaliczeń per poziom (0–3). */
export interface CategoryResult {
  categoryId: string;
  rank: Rank;
  sublevel: Sublevel | null;
  passed: Record<Level, number>;
  /** Poziom, na którym bieg się zakończył (do rozbicia w widoku wyniku). */
  reached: Level;
}

/**
 * Wynik ogólny: per kategoria + jeden wynik syntetyczny.
 * Decyzja 12.12.2026: overallRank = najniższa wspólna ranga („najsłabsze ogniwo”).
 */
export interface OverallResult {
  perCategory: CategoryResult[];
  overallRank: Rank | null;
}

/** Stan kandydata w sesji (ulotny, tylko w przeglądarce): kategoria → wynik. */
export type Progress = Record<string, CategoryResult>;

// ---------------------------------------------------------------------------
// Schemat zadania (Faza 2 — generator)
// ---------------------------------------------------------------------------

/** Treść zadania w obu językach + opcjonalny fragment kodu (neutralny językowo). */
export interface LocalizedText {
  pl: string;
  en: string;
}

export interface AnswerOption {
  id: string;
  text: LocalizedText;
}

/**
 * Sprawdzalna odpowiedź (decyzja 12.12.2026: weryfikacja kliencka,
 * odpowiedź single/multi-select lub krótki tekst normalizowany).
 * Od 13.12.2026 dodatkowo `slots` — drag & drop tokenów w pola kodu
 * (korekta Marka: układanie blokad ma być przeciąganiem, nie quizem ABCD).
 */
export type AnswerSpec =
  | {
      kind: "single";
      options: AnswerOption[];
      correctId: string;
    }
  | {
      kind: "multi";
      options: AnswerOption[];
      /** Zestaw poprawny — wybór musi się zgadzać dokładnie. */
      correctIds: string[];
    }
  | {
      kind: "text";
      /** Akceptowane odpowiedzi po normalizacji (trim, lowercase, zbite spacje). */
      accepted: string[];
    }
  | {
      kind: "slots";
      /** Tokeny przeciągane do pól (fragmenty kodu); mogą służyć wielokrotnie. */
      tokens: AnswerOption[];
      /** Pola w kolejności wyświetlania; kod zadania ma markery `@@id@@`. */
      slots: { id: string; correctTokenId: string }[];
    };

/** Wygenerowane zadanie — gotowe do wyświetlenia i sprawdzenia w przeglądarce. */
export interface TaskInstance {
  /** Unikalny w sesji: `wariant#licznik` (np. `threads.deadlock.transfer.junior#2`). */
  id: string;
  variantId: string;
  archetype: string;
  domain: string;
  level: Level;
  /** Etykieta ograniczenia scenariusza (np. „two locks”, „no busy-wait”). */
  constraint: string;
  question: LocalizedText;
  /** Fragment kodu/pseudokodu, opcjonalnie. */
  code: string | null;
  answer: AnswerSpec;
  explanation: LocalizedText;
}