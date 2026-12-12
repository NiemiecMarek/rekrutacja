import type { Category } from "./types";

/**
 * Rejestr kategorii. Dodanie nowej kategorii = jeden wpis tutaj
 * (Faza 4: Kontenery, Promptowanie AI — już na miejscu jako puste karty).
 */
export const CATEGORIES: Category[] = [
  {
    id: "threads",
    namePl: "Wielowątkowość",
    nameEn: "Multithreading",
    descPl:
      "Wyścigi, zakleszczenia i synchronizacja — jak radzisz sobie ze współbieżnością.",
    descEn: "Races, deadlocks and synchronization — how you handle concurrency.",
    order: 1,
  },
  {
    id: "containers",
    namePl: "Kontenery",
    nameEn: "Containers",
    descPl:
      "Obrazy, warstwy, woluminy, sieć i podstawy bezpieczeństwa Dockerów.",
    descEn: "Images, layers, volumes, networking and Docker security basics.",
    order: 2,
  },
  {
    id: "ai-prompting",
    namePl: "Promptowanie AI",
    nameEn: "AI Prompting",
    descPl:
      "Jak pracujesz z AI: rozjazdy generowanego kodu, próg korekt i nawyk zostawiania szablonów.",
    descEn:
      "How you work with AI: code divergences, correction thresholds and the habit of leaving reusable templates.",
    order: 3,
  },
];