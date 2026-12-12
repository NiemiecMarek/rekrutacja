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

**Faza 1 — Szkielet SPA**
Struktura strony, zakładki, nawigacja, puste podstrony kategorii + strona wyniku ogólnego. Bez zadań.

**Faza 2 — Generator zadań (pierwsza kategoria)**
Schemat zadania + generator kombinatoryczny (PL/EN). Jedna kategoria end-to-end — rekomendacja: **wielowątkowość** (najczystsza do modelowania). Kilka szablonów + pulę.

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

## 5. Otwarte pytania (do decyzji)

> Stan: propozycje poniżej (12.12.2026) — czekają na decyzję Marka.

1. **Mapowanie podpoziomów** — ile z 3 zadań poziomu → wczesny / normalny / zaawansowany?
   - **Propozycja:** liniowo — 1/3 = wczesny, 2/3 = normalny, 3/3 = zaawansowany.
     Zaliczenie 0/3 = kandydat nie wchodzi na ten poziom (zostaje na poprzednim).
2. **Mechanika „zaliczenia"** — co znaczy zaliczyć zadanie na danym poziomie?
   - **Propozycja:** weryfikacja kliencka — każde zadanie ma konkretną, sprawdzalną
     odpowiedź (single/multi-select albo krótki tekst normalizowany: case/spacje/drop-znaki).
     Ocena natychmiast w przeglądarce, bez człowieka i bez serwera. Zaliczenie = poprawna
     odpowiedź (brak częściowego punktu w MVP).
3. **Agregacja wyniku ogólnego** — jak łączyć rangi z kategorii?
   - **Propozycja:** wynik per kategoria jest główny (ranga + podpoziom); jeden wynik
     syntetyczny = **najniższa wspólna ranga** po wszystkich kategoriach („najsłabsze
     ogniwo"). Bez uśredniania — uniemożliwia to nadrobienie słabej kategorii jedną mocną.
4. **Scenariusze AI** — draft 3 scenariuszy w §4 (rozjazd / próg / meta-nawyk skilla);
   dopracowanie sformułowań w Fazie 4.

## 6. Następny krok

1. Decyzja Marka nad pytaniami 1–3 z §5 (propozycje gotowe).
2. Po decyzjach → plan zamknięty → implementacja startuje od **Fazy 1** (szkielet SPA:
   zakładki, nawigacja, puste podstrony kategorii + strona wyniku ogólnego).