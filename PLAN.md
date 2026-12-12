# Rekrutacja — plan prac

> Status: **tylko plan, brak kodu.** Dokument roboczy, dopracowany po decyzjach z 12.12.2026.
> Opis i założenia: [`README.md`](./README.md)

---

## 0. Decyzje Podjęte (12.12.2026)

- **Nie oceniamy kodu** — model **przejść poziomowych** (bramki junior → mid → senior).
- **Brak kont i zapisu danych** — kandydat klika link, na końcu dostaje rezultat; nic nie zostaje na serwerze.
- **Stos:** rekomendacja w całości kliencka (SPA), deploy statyczny.
- **Kategoria „Promptowanie AI"** — sprawdza *pracę z AI* (rozhodowanie przy rozjeździe kodu, meta-nawyk skilla), nie jeden prompt.
- **Język zadań:** PL + EN.
- **Ocena (mechanika „zaliczenia") celowo odłożona** — nie skupiamy się na niej teraz.

### Decyzje z 12.12.2026 (drugi blok — domknięcie §5)

- **Mapowanie podpoziomów:** liniowo — 1/3 = wczesny, 2/3 = normalny, 3/3 = zaawansowany.
- **Mechanika zaliczenia:** weryfikacja kliencka — sprawdzalne odpowiedzi
  (single/multi-select lub krótki tekst normalizowany), ocena natychmiast w przeglądarce.
- **Wynik ogólny:** per kategoria (ranga + podpoziom) + jeden wynik syntetyczny =
  **najniższa wspólna ranga** („najsłabsze ogniwo"); bez uśredniania.

## 1. Proponowana architektura

- **Frontend (rdzeń):** SPA w przeglądarce — generacja zadań, logika przejść poziomów, liczenie i wyświetlanie wyniku.
- **Backend:** **brak w MVP.** Całość bezstanowa, deploy jako strona statyczna → zerowy zapis danych kandydata.
  - *Opcjonalnie później:* minimalna bezstanowa funkcja, tylko jeśli *Promptowanie AI* będzie wymagało sędziego LLM.
- **Model danych (tylko w przeglądarce, ulotny):**
  - `Category` (nazwa, kolejność zakładki),
  - `TaskTemplate` (kategoria, archetyp, pulę, poziom, treść PL/EN),
  - `TaskInstance` (wygenerowane zadanie: szablon + parametry + seed),
  - `Progress` (stan kandydata w sesji: zaliczone poziomy, podpoziomy),
  - `Result` (ranga + podpoziom per kategoria, podsumowanie ogólne).

## 2. Fazy prac

**Faza 0 — Dopracowanie decyzji**
Zamknąć otwarte pytania (§5): mapowanie podpoziomów, agregacja wyniku ogólnego, scenariusze AI.

**Faza 1 — Szkielet SPA** ✅ (12.12.2026)
Struktura strony, zakładki, nawigacja, puste podstrony kategorii + strona wyniku ogólnego.
Wykonane: Vite + React + TypeScript, zakładki (3 kategorie + wynik ogólny), przełącznik PL/EN,
typy modelu danych (`src/types.ts`), rejestr kategorii (`src/categories.ts` — dodanie kategorii
= jeden wpis), build + lint czysto, smoke test w przeglądarce.

**Faza 2 — Generator zadań (pierwsza kategoria)** ✅ (12.12.2026)
Schemat zadania + generator kombinatoryczny (PL/EN). Jedna kategoria end-to-end: **wielowątkowość**.
Wykonane: schemat `AnswerSpec`/`TaskInstance` (single/multi/text, `src/types.ts`), deterministyczny
PRNG (mulberry32, ziarno sesji — `src/generator/rng.ts`), pula 15 wariantów w 5 archetypach
(race-outcome, deadlock-detect, sync-choice, trace-order, bug-fix) × 3 poziomy z parametryzacją
liczbową (`src/generator/threads.ts`), runner z antypowtórkami + licznik pojemności
(`src/generator/index.ts`), karta zadania z odpowiedziami i natychmiastową weryfikacją kliencką
(`src/components/TaskCard.tsx`). Pojemność: **31 rozłącznych instance** (15 wariantów × przestrzenie
parametrów). Build + lint czysto; smoke test w przeglądarce (PL/EN, wszystkie poziomy, single/multi,
antypowtórki; po drodze naprawiony batching React przy multi-select).

**Faza 3 — Logika przejść poziomów**
Bramki junior → mid → senior, podpoziomy z 3 zadań, liczenie rangi kategorii i wyświetlanie wyniku.

**Faza 4 — Pozostałe kategorie**
Kontenery, następnie promptowanie AI (scenariusze z §4).

**Faza 5 — Wynik ogólny + dopracowanie**
Agregacja międzykategoryjna, dopracowanie UI, testy.

*(Później, opcjonalnie: sędzia LLM dla AI prompting — wymaga minimalnego backendu; poza MVP.)*

## 3. Generator zadań — notatki

- **Schemat:** szablon deklaruje pulę parametrów i reguły łączenia; treść w PL i EN.
- **Pule:** archetyp × domena × ograniczenie × poziom → duża przestrzeń kombinacji.
- **Seedowanie:** deterministyczne na sesję, żeby wynik był powtarzalny w obrębie jednej sesji.
- **Antypowtórze:** unikać powtórzeń tej samej kombinacji w sesji (historia / cooldown).
- **Pojemność:** zliczyć kombinacje; cel: liczność ≫ oczekiwana liczba kandydatów.
  Stan (Faza 2): 31 instance = 15 wariantów × ich przestrzenie parametrów (licznik:
  `combinationCount()` w `src/generator/index.ts`, display w stopce kategorii). Pula rośnie
  z każdą kategorią (Faza 4) i przy dopracowywaniu wariantów.
- **Działanie:** po stronie przeglądarki (bez Backendu), więc zgodne z „zero danych na serwerze".

## 4. Kategoria „Promptowanie AI" — notatki projektowe

Scenariusze oparte na **decyzjach kandydata przy pracy z AI**:

- **Sytuacja rozjazdowa:** AI generuje kod niezgodny ze strategią → wybór:
  repromptować / świeży kontekst / korekty inkrementalne (małe różnice) / poprawka ręczna (duże zmiany).
- **Próg decyzji:** czy kandydat czuje, kiedy korygować, a kiedy odtworzyć kontekst od nowa.
- **Meta-nawyk skilla:** pytanie podchwytliwe *„zrobiłbyś coś jeszcze po zakończonym zadaniu?"* → jeśli tak, to co → czy tworzy wielokrotnego użytku skill/szablon.
- Kategoria rozbudowywana przyrostowo; scenariusze dopracować w Fazie 4.

### Draft scenariuszy (12.12.2026)

1. **Rozjazd (decyzja):** AI generuje działający kod, który łamie ograniczenia zadania
   (np. pula wątków z busy-waitem i globalnym stanem, mimo zakazu w treści). Kandydat wybiera:
   reprompt inkrementalny / odtworzenie kontekstu od nowa / poprawka ręczna / akceptacja.
   Oceniana trafność wyboru względem skali rozjazdu: mała różnica → korekty inkrementalne;
   zła sama architektura → świeży kontekst.
2. **Próg (klasyfikacja):** dwa wygenerowane diffy — mały (nazewnictwo, jedna funkcja)
   i duży (zła architektura). Kandydat klasyfikuje każdy: „korekty inkrementalne"
   czy „świeży start". Ocena = zgodność klasyfikacji z rozmiarem różnicy.
3. **Meta-nawyk skilla (pytanie podchwytliwe):** po zakończeniu zadania:
   *„Zrobiłbyś coś jeszcze przed zamknięciem?"* → nic / testy / dokumentacja /
   wyciągnięcie wielokrotnego użytku szablonu-skilla. Najlepsza odpowiedź: szablon + dokumentacja.

Wszystkie trzy oceniają się kliencko (wybór opcji / dopasowanie do wzorca) — zgodne z zasadą
„zero backendu w MVP".

## 5. Pytania otwarte — status

1. **Mapowanie podpoziomów** — ✅ ZDECYDOWANE (12.12.2026): liniowo 1/2/3 → wczesny/normalny/zaawansowany (§0).
2. **Mechanika „zaliczenia"** — ✅ ZDECYDOWANE (12.12.2026): weryfikacja kliencka, sprawdzalne odpowiedzi (§0).
3. **Agregacja wyniku ogólnego** — ✅ ZDECYDOWANE (12.12.2026): per kategoria + najniższa wspólna ranga (§0).
4. **Scenariusze AI** — draft 3 scenariuszy w §4; dopracowanie sformułowań w Fazie 4 (otwarte).

## 6. Następny krok

1. ~~Decyzja Marka nad pytaniami 1–3 z §5~~ — ✅ zamknięte 12.12.2026.
2. ~~Faza 1 — szkielet SPA~~ — ✅ gotowe 12.12.2026.
3. ~~Faza 2 — generator zadań (wielowątkowość)~~ — ✅ gotowe 12.12.2026 (§2).
4. **Faza 3 — logika przejść poziomów:** bramki junior → mid → senior na 3 zadaniach
   per poziom (podpoziom: 1/3 wczesny, 2/3 normalny, 3/3 zaawansowany — decyzja §0),
   liczenie rangi kategorii, zapis progresu w sesji (ulotny), wyświetlanie wyniku
   kategorii + propagacja do wyniku ogólnego (najniższa wspólna ranga — decyzja §0).
   Uwaga projektowa: obecna karta zadania generuje pytania „na żądanie" — Faza 3 spinają
   to w sekwencję 3 zadań z bramką przejścia.