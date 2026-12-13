import type { Lang, Sublevel } from "./types";

/**
 * Minimalne i18n (PL + EN). Zadania są dwujęzyczne (README §5);
 * cały UI przechodzi na PL/EN, żeby nie robić tego dwa razy.
 */
export const STRINGS = {
  pl: {
    appTitle: "Rekrutacja",
    appSubtitle:
      "Sprawdź swoje podstawowe umiejętności programisty — przechodzisz poziomy, nie oceniamy Twojego kodu.",
    tabOverall: "Wynik ogólny",
    langLabel: "Język",
    categoryPlaceholderTitle: "Ta kategoria jest w budowie",
    categoryPlaceholderBody: "Generator dla tej kategorii jest w planie.",
    overallTitle: "Wynik ogólny",
    overallIntro:
      "Podsumowanie rang ze wszystkich kategorii. Wynik ogólny to najniższa wspólna ranga („najsłabsze ogniwo”).",
    overallNoData: "Zacznij od którejkolwiek kategorii — tutaj pojawi się Twoje podsumowanie.",
    rankNone: "jeszcze bez wyniku",
    colCategory: "Kategoria",
    colRank: "Ranga",
    colSublevel: "Podpoziom",
    colLevels: "Poziomy",
    overallRankLabel: "Ranga ogólna",
    // --- Faza 3: przebieg poziomów ---
    runRulesTitle: "Jak działa ta kategoria",
    runRulesBody:
      "3 zadania na poziom. Żeby zaliczyć poziom i odblokować następny, musisz rozwiązać wszystkie 3 poprawnie. One-shot: błędna odpowiedź kończy zadanie i przechodzisz dalej. Nie zaliczysz poziomu — bieg kończy się i dostajesz wynik.",
    btnStart: "Start",
    btnRestart: "Zagraj jeszcze raz",
    btnRestartShort: "Restart",
    btnSeeResult: "Zobacz wynik",
    btnGateResult: "Zobacz wynik poziomu",
    btnContinuePrefix: "Przejdź do",
    taskWord: "Zadanie",
    taskOfSuffix: "z 3",
    correctWord: "poprawnie",
    levelPassedTitle: "Poziom zaliczony",
    levelFailedTitle: "Poziom nie zaliczony",
    gatePassedHint: "Wszystkie trzy zadania poprawnie.",
    gatePassedLast: "Wszystkie trzy zadania poprawnie — to był ostatni poziom.",
    gateFailedHint: "Przy bramce 3/3 bieg kończy się na tym poziomie.",
    resultTitle: "Wynik kategorii",
    sublevelEarly: "wczesny",
    sublevelNormal: "normalny",
    sublevelAdvanced: "zaawansowany",
    sublevelNone: "brak podpoziomu",
    sentToOverall: "Wynik trafił do zakładki „Wynik ogólny”.",
    btnGoOverall: "Zobacz wynik ogólny",
    btnNext: "Następne zadanie",
    btnCheck: "Sprawdź",
    resultCorrect: "Poprawnie!",
    resultIncorrect: "Niepoprawnie.",
    explanationLabel: "Wyjaśnienie",
    multiHint: "Wybierz wszystkie poprawne odpowiedzi.",
    textPlaceholder: "Wpisz odpowiedź…",
    slotsHint:
      "Przeciągnij token na pole w kodzie albo kliknij token, potem pole. Kliknięcie wypełnionego pola go czyści.",
    btnClearSlots: "Wyczyść pola",
    slotsShouldBe: "powinno być:",
    slotEmpty: "upuść tutaj",
    noTaskForLevel: "Brak zadań dla tego poziomu.",
    taskSpacePrefix: "Przestrzeń zadań:",
    taskSpaceSuffix: "wariantów",
    issuedPrefix: "wydano:",
    sessionPrefix: "sesja",
    // --- Faza 5: dopracowanie ---
    footerNote: "MVP: całość działa w przeglądarce — zero zapisu danych kandydata.",
    btnRestartConfirm: "Potwierdź restart",
    btnCancel: "Anuluj",
    restartConfirmHint: "Bieżący bieg i jego postęp zostaną utracone.",
  },
  en: {
    appTitle: "Recruitment",
    appSubtitle:
      "Check your core developer skills — you progress through levels, we don't grade your code.",
    tabOverall: "Overall result",
    langLabel: "Language",
    categoryPlaceholderTitle: "This category is under construction",
    categoryPlaceholderBody: "The generator for this category is planned.",
    overallTitle: "Overall result",
    overallIntro:
      "Summary of ranks across all categories. The overall result is the lowest common rank (\"weakest link\").",
    overallNoData: "Start with any category — your summary will show up here.",
    rankNone: "no result yet",
    colCategory: "Category",
    colRank: "Rank",
    colSublevel: "Sublevel",
    colLevels: "Levels",
    overallRankLabel: "Overall rank",
    // --- Phase 3: level runs ---
    runRulesTitle: "How this category works",
    runRulesBody:
      "3 tasks per level. To pass the level and unlock the next one, you must get all 3 correct. One shot: a wrong answer ends the task and you move on. If you don't pass a level, the run ends and you get a result.",
    btnStart: "Start",
    btnRestart: "Play again",
    btnRestartShort: "Restart",
    btnSeeResult: "See result",
    btnGateResult: "See level result",
    btnContinuePrefix: "Continue to",
    taskWord: "Task",
    taskOfSuffix: "of 3",
    correctWord: "correct",
    levelPassedTitle: "Level passed",
    levelFailedTitle: "Level not passed",
    gatePassedHint: "All three tasks correct.",
    gatePassedLast: "All three tasks correct — that was the last level.",
    gateFailedHint: "With the 3/3 gate the run ends at this level.",
    resultTitle: "Category result",
    sublevelEarly: "early",
    sublevelNormal: "normal",
    sublevelAdvanced: "advanced",
    sublevelNone: "no sublevel",
    sentToOverall: "The result was saved to the “Overall result” tab.",
    btnGoOverall: "See overall result",
    btnNext: "Next task",
    btnCheck: "Check",
    resultCorrect: "Correct!",
    resultIncorrect: "Incorrect.",
    explanationLabel: "Explanation",
    multiHint: "Select all correct answers.",
    textPlaceholder: "Type your answer…",
    slotsHint:
      "Drag a token onto a field in the code, or click a token and then a field. Clicking a filled field clears it.",
    btnClearSlots: "Clear fields",
    slotsShouldBe: "should be:",
    slotEmpty: "drop here",
    noTaskForLevel: "No tasks for this level.",
    taskSpacePrefix: "Task space:",
    taskSpaceSuffix: "variants",
    issuedPrefix: "issued:",
    sessionPrefix: "session",
    // --- Phase 5: polish ---
    footerNote: "MVP: everything runs in the browser — zero candidate data stored.",
    btnRestartConfirm: "Confirm restart",
    btnCancel: "Cancel",
    restartConfirmHint: "The current run and its progress will be lost.",
  },
} as const;

export type Strings = { [K in keyof (typeof STRINGS)["pl"]]: string };

export function t(lang: Lang): Strings {
  return STRINGS[lang];
}

/** Etykieta podpoziomu w wybranym języku (null → myślnik). */
export function sublevelText(sl: Sublevel | null, s: Strings): string {
  if (sl === "early") return s.sublevelEarly;
  if (sl === "normal") return s.sublevelNormal;
  if (sl === "advanced") return s.sublevelAdvanced;
  return "—";
}