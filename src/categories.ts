import type { Category } from "./types";

/**
 * Rejestr kategorii. Dodanie nowej kategorii = jeden wpis tutaj
 * (Faza 4: Kontenery, Promptowanie AI — już na miejscu jako puste karty).
 */
export const CATEGORIES: Category[] = [
  { id: "threads", namePl: "Wielowątkowość", nameEn: "Multithreading", order: 1 },
  { id: "containers", namePl: "Kontenery", nameEn: "Containers", order: 2 },
  { id: "ai-prompting", namePl: "Promptowanie AI", nameEn: "AI Prompting", order: 3 },
];