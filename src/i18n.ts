import type { Lang } from "./types";

/**
 * Minimalne i18n (PL + EN). Zadania będą dwujęzyczne (README §10);
 * szkielet UI też od razu przechodzi na PL/EN, żeby nie robić tego dwa razy.
 */
export const STRINGS = {
  pl: {
    appTitle: "Rekrutacja",
    appSubtitle:
      "Sprawdź swoje podstawowe umiejętności programisty — przechodzisz poziomy, nie oceniamy Twojego kodu.",
    tabOverall: "Wynik ogólny",
    langLabel: "Język",
    categoryPlaceholderTitle: "Ta kategoria jest w budowie",
    categoryPlaceholderBody:
      "Zadania pojawią się tutaj wkrótce (Faza 2 — generator zadań).",
    overallTitle: "Wynik ogólny",
    overallIntro:
      "Podsumowanie rang ze wszystkich kategorii. Wynik ogólny to najniższa wspólna ranga („najsłabsze ogniwo”).",
    overallNoData: "Zacznij od którejkolwiek kategorii — tutaj pojawi się Twoje podsumowanie.",
    rankNone: "jeszcze bez wyniku",
    colCategory: "Kategoria",
    colRank: "Ranga",
    colSublevel: "Podpoziom",
  },
  en: {
    appTitle: "Recruitment",
    appSubtitle:
      "Check your core developer skills — you progress through levels, we don't grade your code.",
    tabOverall: "Overall result",
    langLabel: "Language",
    categoryPlaceholderTitle: "This category is under construction",
    categoryPlaceholderBody: "Tasks will appear here soon (Phase 2 — task generator).",
    overallTitle: "Overall result",
    overallIntro:
      "Summary of ranks across all categories. The overall result is the lowest common rank (\"weakest link\").",
    overallNoData: "Start with any category — your summary will show up here.",
    rankNone: "no result yet",
    colCategory: "Category",
    colRank: "Rank",
    colSublevel: "Sublevel",
  },
} as const;

export type Strings = { [K in keyof (typeof STRINGS)["pl"]]: string };

export function t(lang: Lang): Strings {
  return STRINGS[lang];
}