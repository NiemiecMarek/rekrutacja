# Rekrutacja — plan prac

> Status: **MVP domknięte — Fazy 1–5 gotowe (12.12.2026); trzy korekty
> kategorii „Wielowątkowość" 13.12.2026 (zadania praktyczne na kodzie C++ + drag & drop całej kategorii);
> 14.12.2026: losowanie na bieg (koniec identycznych restartów) + poszerzenie puli
> Wielowątkowość do 30 wariantów i Kontenery do 30 wariantów / 61 instance;
> deploy na GitHub Pages — strona LIVE.**
> Dokument roboczy, dopracowany po decyzjach z 12.12.2026 i 13.12.2026.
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

### Decyzje z 12.12.2026 (trzeci blok — Faza 3: mechanika przejść)

- **Bramka 3/3 (bardzo strict):** poziom zaliczony dopiero przy wszystkich 3
  poprawnych zadaniach; przy błędzie bieg kończy się na tym poziomie
  (README §4: „nie zaliczy juniora → intern").
- **One-shot:** błędna odpowiedź kończy zadanie — wyjaśnienie → następne zadanie
  z puli poziomu; 3 zadania = 3 próby, bez powtórek.
- **Ranga** = najwyższy zaliczony poziom (0 zaliczeń → **intern**);
  **podpoziom kategorii** = podpoziom najwyższego zaliczonego poziomu
  (1/3 wczesny, 2/3 normalny, 3/3 zaawansowany).
- Konsekwencja twardej bramki: zaliczony poziom zawsze daje „zaawansowany”;
  „wczesny”/„normalny” widoczne w rozbiciu poziomów nie zaliczonych.
- **Ranga ogólna** = najniższa wspólna ranga spośród kategorii z wynikiem
  (kategorie bez wyniku nie uczestniczą).
- **Restart** = nowy bieg kategorii; stary wynik znika z wyniku ogólnego,
  dopóki nowy bieg się nie skończy.

### Decyzje z 12.12.2026 (czwarty blok — Faza 5: dopracowanie)

- **Testy w repo:** `npm test` (`tests/logic.test.ts` + runner `tests/run.mjs`,
  bez nowych zależności — kompilacja TS→CJS przez tsc z repo i `node:assert`).
  Pokrycie: maszynka stanów biegu (wszystkie ścieżki bramek + pełne biegi
  wszystkich 3 kategorii), generator (determinizm, antypowtórki, pojemność,
  spójność 270 instance), sprawdzanie odpowiedzi (single/multi/text).
- **Restart w trakcie biegu** wymaga potwierdzenia (dwa kroki: „Restart" →
  „Potwierdź restart"/„Anuluj") — chroni przed przypadkową utratą postępu.
  Restart z ekranu wyniku (bieg zakończony) jest jednoklikowy.
- **Dark mode** wg preferencji systemowej (`prefers-color-scheme`), bez
  przełącznika w UI; kolory przez zmienne CSS (semantyczne stany + rangi).
- **Rangi kolorowane** konsekwentnie (wynik kategorii + tabela ogólna):
  intern (szary) → junior (niebieski) → mid (zielony) → senior (złoty).
- **Opisy kategorii** (PL/EN, pola `descPl`/`descEn` w rejestrze) na ekranie
  startu — kandydat widzi, co sprawdza kategoria, zanim ruszy.
- **Stepper poziomów** biegu (junior → mid → senior: ✓ zaliczony, bieżący
  podświetlony) zamiast pojedynczej plakietki poziomu.
- **Stopka i placeholdery w i18n** — zero zaszytych tekstów PL w komponentach.

### Decyzje z 12.12.2026 (piąty blok — korekta kategorii „Kontenery”)

- **Kategoria znaczy struktury danych, NIE Dockera** (korekta Marka 12.12):
  „kontenery” = vector, list, deque, map, unordered_map, set, unordered_set,
  multiset, priority_queue. Zadania Dockerowe z Fazy 4 usunięte (historia w git).
- **Wzorzec zadania (przykład Marka):** scenariusz z obiektem klasy (np. `Connection`
  z `getStatus()`/`getLastActivity()`) i operacjami z jawną częstotliwością
  (dodawanie / usuwanie / wyszukiwanie / sweep) — kandydat wskazuje rodzaj
  kontenera i uzasadnia wybór kosztem operacji: jak szybko dodać, jak szybko
  usunąć, czy wyszukiwanie jest w ogóle potrzebne i jak często wypada w stosunku
  do pozostałych operacji.
- **Generowanie proceduralne — DRUGA KOREKTA tego samego dnia (po przeglądzie
  Marka):** wszystkie zadania kategorii to WYŁĄCZNIE dobór kontenera do
  sytuacji. Quizy złożoności („czas dostępu w `std::map`”) i pułapki kodowe
  (erase w pętli, realokacja, rehash) WYPADAJĄ z kategorii — wiedza
  o złożoności żyje w wyjaśnieniach po odpowiedzi. Archetypy (5 wariantów
  na poziom = 15): scenario-choice (menedżer połączeń ×3 domeny, koszyk
  z wartościami, scheduler deadline'ów, sztywna granica czasu rzeczywistego,
  kolejka priorytetowa bez anulowań), sequence-choice (undo/LIFO, kolejka
  FIFO z dostępem po pozycji, scalanie ze `splice`, bufor z usuwaniem
  w dowolnym miejscu), membership-choice (deduplikacja, firewall/allowlist,
  unikalne + posortowane, duplikaty + porządek → multiset, obecność
  z częstymi zmianami, zapytania zakresowe). Parametry = domeny i liczby.
  Pojemność: **31 instance** (łącznie 31 + 31 + 13 = 75).
- **Ocena:** single-select; wyjaśnienie po odpowiedzi porównuje koszty operacji
  (O(1)/O(log n)/O(n) plus mnożnik częstotliwości) — celowo pod kryterium Marka:
  „jak szybko reaguje algorytm i jak często poszczególne operacje się wykonują”.

### Decyzje z 13.12.2026 (szósty blok — korekta kategorii „Wielowątkowość")

- **Kategoria to zadania PRAKTYCZNE na kodzie (C++), nie quizy teoretyczne**
  (korekta Marka 13.12: poprzednia pula — race-outcome, trace-order, DCL —
  „nie jest tym, czego się spodziewałem"; zastąpiona, historia w git).
- **Wzorzec zadania (przykład Marka):** fragment kodu, gdzie dwa wątki chcą
  dostęp do różnych zasobów w różnych kolejnościach — zadaniem jest
  poukładanie blokad (gdzie `a.lock()`/`a.unlock()`, gdzie `b.lock()`/
  `b.unlock()`), żeby nie było deadlocka. Inny wzorzec: dobór sposobu
  przekazywania obiektów — `shared_ptr` / `unique_ptr` / `weak_ptr` /
  zwykła referencja — zależnie od tego, co się dzieje z obiektem.
- **Reguły poziomów (decyzja Marka):**
  - **junior:** osobno mutexy, osobno pamięć (atomic / smart pointery
    BEZ weak_ptr) — jeden temat na zadanie, bez miksowania;
  - **mid:** wszystkie smart pointery (z weak_ptr), mutexy/lock_guard/
    atomic/semafory + zadanie mieszane (smart pointer + mutex);
  - **senior:** wszystko wymieszane na raz — kilka tematów w jednym
    fragmencie kodu, całość musi być poprawna.
- **Pułapki:** pytania, które wyglądają jak współbieżność, a nią nie są
  („nie trzeba się martwić, bo nie występuje — ale może się tak wydawać")
  — na juniorze i midzie w stronę „bezpieczna"; na seniorze odwrotnie
  (wygląda na bezpieczne, a stan jest współdzielony).
- **Sterowanie mutexami vs `lock_guard`:** osobne zadanie na midzie
  (RAII + wczesny return + spójny porządek blokowania).
- **„Celem jest zły przykład":** zadanie, w którym kandydat ma wskazać,
  jaka zmiana rozmieszczenia blokad WPROWADZA deadlock (rozpoznawanie
  złego wzorca, nie tylko budowanie dobrego).
- **Atomics i semafory w kodzie** — dobór prymitywu (atomic do licznika
  bez niezmiennika; counting_semaphore do limitu N równoległych operacji).
- **Pula:** 15 wariantów (po 5 na poziom; 6 archetypów łącznie):
  lock-placement, critical-section, sync-primitive, ownership, trap, mix.
  Pojemność:
  **28 instance** (junior 11 + mid 10 + senior 7); łącznie 28 + 31 + 13
  = 72. Odpowiedzi single-select (schematy rozmieszczenia bloków jako
  zwięzłe opcje — jedna linia, render w `<span>`).
  *(Korekta tego samego dnia: układanie blokad przerobione na drag & drop
  zamiast wyboru ze schematów — patrz siódmy blok decyzji §0.)*

### Decyzje z 13.12.2026 (siódmy blok — drag & drop: układanie blokad)

- **Druga korekta Marka tego samego dnia:** zadania układania blokad to nie
  test ABCD — kandydat wstawia operacje (drag & drop albo klik: token → pole)
  we właściwe miejsca kodu; cel: „sprawdzić, czy ktoś w poprawne miejsca
  wstawi drag and drop mutex lock".
- **Schemat — czwarta gałąź `AnswerSpec` (`slots`):** `tokens` (pulka
  operacji PL/EN, te same typy co `AnswerOption`) + `slots` (pola o id,
  każde z `correctTokenId`); pola markowane `@@id@@` we fragmencie kodu
  zadania. `AnswerSelection` rozszerzone o mapę slotId → tokenId;
  `checkAnswer` wymaga wypełnienia WSZYSTKICH pól (inaczej `null` — jak
  przy odpowiedzi tekstowej).
- **Karta zadania:** pulka tokenów nad kodem; przeciąganie (HTML5 DnD)
  oraz ścieżka klik-token → klik-pole (fallback dla dotyku); klik w
  wypełnione pole je czyści; „Sprawdź" zablokowane, dopóki nie wypełniono
  wszystkich pól.
- **Ocena każdego pola:** po sprawdzeniu pola poprawne dostają stan
  zielony, błędne czerwony + dopisek „powinno być: X" — kandydat widzi,
  co i gdzie przepadło; wyjaśnienie zadania pokazuje się zawsze.
- **Wzorzec „wątek 1 dany":** wątek pierwszy jest gotowy (jego porządek
  blokowania wymusza rozwiązanie), kandydat uzupełnia wątek drugi. Gdyby
  oba wątki były do uzupełnienia, istniałyby dwa spójne globalne porządki
  (a→b lub b→a) i poprawne rozmieszczenie byłoby niejednoznaczne.
- **Przerobione warianty (3 z puli lock-placement):**
  J1 `threads.lock.transfer.junior` — przelew towaru X↔Y, 4 pola
  (dwie blokady + dwa zwolnienia, zwolnienia w kolejności LIFO);
  pułapka: lustrzany porządek wątku 2 = deadlock.
  S2 `threads.deadlock.craft.senior` — uzupełnij blokady tak, żeby deadlock
  POWSTAŁ (celowo zły przykład jako rozmieszczenie, nie jako wybór).
  S5 `threads.lock.three.senior` — trzy zasoby, wątek 1 dany (a → b → c),
  kandydat wstawia trzy blokady wątku 2; jedyna bezpieczna kolejność to
  ta sama co wątku 1.
- **Reszta puli zostaje przy wyborze** (single/multi/text) — drag & drop
  dotyczy zadań układania blokad, nie całej kategorii (dobory własności,
  pułapki i prymitywy synchronizacji dalej jako opcje).
  *(Trzecia korekta tego samego dnia: zastąpione — cała kategoria przerobiona
  na drag & drop; patrz ósmy blok decyzji §0.)*
- **Testy:** `assertValidAnswer` obsługuje gałąź `slots` (≥2 tokeny, ≥1
  pole, unikalne id pól, `correctTokenId` należy do puli tokenów); testy
  jednostkowe `checkAnswer` dla slots (poprawne / pomylone / częściowe /
  null / zły kształt); test spójności puli — każdy marker `@@id@@` musi
  być obecny w kodzie zadania. Stan: 30/30.
- **Weryfikacja w przeglądarce:** ścieżka poprawna — 4 pola, „Sprawdź"
  zablokowany do wypełnienia, po sprawdzeniu „Poprawnie!" i wszystkie pola
  w stanie poprawnym; ścieżka błędna — lustrzany porządek → „Niepoprawnie!"
  i czerwone pola z „powinno być:".

### Decyzje z 13.12.2026 (ósmy blok — cała kategoria „Wielowątkowość" jako drag & drop)

- **Trzecia korekta Marka tego samego dnia:** cała kategoria ma być drag &
  drop — nie tylko układanie blokad. Przerobiono wszystkie pozostałe 12
  wariantów na gałąź `slots`; razem 15/15 zadań kategorii działa mechaniką
  przeciągania i upuszczania (ta sama karta, pulka tokenów, ocena per pole —
  schemat z siódmego bloku).
- **Wzorce konwersji:**
  - dobory własności (J4, M2, S3) — kandydat przeciąga typ wskaźnika
    (`unique_ptr` / `shared_ptr` / `weak_ptr` / referencja / surowy wskaźnik);
  - pułapki (J5, M5 — poprawnie `// bez blokady`; S4 — poprawnie `lock_guard`,
    bo stan jest współdzielony) — werdykt stał się umieszczeniem decyzji:
    kandydat przeciąga właściwy token w pola kodu;
  - prymitywy (J3 atomic, M3 semafor) — poprawna deklaracja / operacja
    (`fetch_add` zamiast `++`, `acquire`/`release` zamiast lock/unlock);
  - miksy (M1, M4, S1) — `lock_guard` / atomika we właściwe miejsca.
- **Pojemność bez zmian:** 28 instance (`paramSpace` nietknięte — konwersja
  zmienia kształt odpowiedzi, nie liczbę kombinacji).
- **Spójność:** chip `constraint` w J1/S2/S5 zmieniony z `drag & drop` na
  `lock order` (tematyczny jak pozostałe 12 — mechanika DnD powszechna, więc
  chip opisuje temat, nie mechanikę); pytanie M2 `wpisać` → `wstawić`.
- **Weryfikacja:** typecheck czysty; 30/30 testów (spójność puli 270 instance,
  gałąź `slots` w `checkAnswer` i `assertValidAnswer`); zrzut treści wszystkich
  15 wariantów — każdy zbudowany jako `slots`, polski tekst bez zanieczyszczeń;
  skan znaków czysty; `vite build` przechodzi.

### Decyzje z 14.12.2026 (dziewiąty blok — losowanie na bieg, tasowanie puli, poszerzenie puli)

- **Obserwacja Marka:** dwa odpalenia = identyczne zadania w identycznej
  kolejności (za każdym razem ta sama układanka blokad). Przyczyna: jedno
  ziarno generatora pseudolosowego na załadowanie strony (`getSession`) + pusta historia anty-powtórek
  na każdego runnera → każdy restart odtwarzał DOKŁADNIE ten sam ciąg.
  To nie pech, tylko determinizm.
- **Ziarno na bieg:** `createRun` tworzy runnera z nowym, losowym ziarnem
  (`freshSeed()`); kolejne biegi losują inne zadania w innej kolejności.
  Determinizm zostaje dla testów (`createRunner` z jawnym ziarnem — testy
  determinizmu nadal wiążą). Sesja na załadowanie strony (`getSession`)
  usunięta; stopka biegu pokazuje ziarno BIEGU („bieg #N").
- **Tasowanie puli tokenów:** każda instancja `slots` tasuje kolejność puli
  tokenów (Fisher–Yates, deterministycznie względem ziarna) — różnorodność
  prezentacji; ocena idzie po id tokena, więc kolejność nie wpływa na wynik.
- **Karta zadania a restart:** klucz karty = `ziarno biegu:id zadania` —
  restart zawsze montuje kartę na nowo (stany selection/placements/checked
  nie przeżywają restartu nawet przy zbiegu id zadania i cyklu).
- **Poszerzenie puli Wielowątkowość:** 5 → 10 wariantów na poziom (30 łącznie),
  po 5 nowych na poziom, każdy `paramSpace: 2`:
  - junior: wyłączność licznika (mutex counter), flaga atomowa (`atomic<bool>`),
    własność w rejestrze (unique_ptr), pułapka „różne obiekty", wprowadzenie
    do RAII (lock_guard);
  - mid: przenoszenie własności między wątkami (unique_ptr + move), miks
    mutex + atomic (mapa + licznik globalny), pułapka shared_ptr (chroni życie,
    nie dane), dobór prymitywu (semafor vs mutex vs atomik), scoped_lock;
  - senior: miks weak + mutex + atomic (cache), pułapka const/mutable,
    kolejka prac z condition_variable, przekazanie własności (move + weak),
    kolejność pamięci (release/acquire).
  Pojemność: **58 instance** (junior 21 + mid 20 + senior 17); łącznie
  58 + 31 + 13 = **102**.
- **Weryfikacja:** `tsc -b` czysty; 30/30 testów (m.in. nowe: każdy bieg ma
  własne ziarno; antypowtórki 10/10 rozłącznych wariantów junior i senior;
  spójność 270 instance buduje wszystkie 30 wariantów); skan znaków czysty
  (zero nie-lacińskich); smoke test w przeglądarce: dwa biegi juniora pod
  rząd → inne warianty, inne pytania, inna kolejność tokenów, inne ziarna
  w stopce.

### Decyzje z 14.12.2026 (dziesiąty blok — deploy na GitHub Pages)

- **Hosting:** GitHub Pages na repozytorium `NiemiecMarek/rekrutacja`
  (darmowy, repo publiczne — zgodne z decyzją „deploy statyczny, zero backendu").
  **URL produkcyjny: https://niemiecmarek.github.io/rekrutacja/ — strona LIVE.**
- **Mechanika:** source „GitHub Actions" — workflow
  `.github/workflows/deploy.yml` buduje (`npm ci` + `npm run build`) i wdraża
  `dist/` przy każdym pushu na `main` (plus ręczne `workflow_dispatch`).
  Każdy push na main = automatyczny deploy.
- **Ścieżka bazowa:** `base: './'` w `vite.config.ts` — względne ścieżki
  zasobów działają lokalnie (`vite preview`) i na podścieżce `/rekrutacja/`
  GitHub Pages (domyślne `base: '/'` kończyło się 404 na assetach).
- **Weryfikacja:** workflow `Deploy to GitHub Pages` — success (pierwszy bieg
  z pusha padł, bo Pages nie było jeszcze włączone; po włączeniu source
  workflow_dispatch przeszedł czysto); `dist/index.html` wskazuje `./assets/…`;
  HTML/CSS/JS na URL produkcyjnym — HTTP 200; smoke test w przeglądarce:
  zakładki, start biegu, karta zadania z 3 tokenami drag & drop i polami
  „upuść tutaj", ziarno biegu w stopce, czysty tekst PL.

### Decyzje z 14.12.2026 (jedenasty blok — poszerzenie puli Kontenery)

- **Prośba Marka:** Kontenery mają zbliżyć liczbę wariantów do Wielowątkowości
  (30). Dodano 15 nowych wariantów (po 5 na poziom), każdy `paramSpace: 2`
  → **30 wariantów / 61 instance** (junior 21 + mid 20 + senior 20);
  łącznie 58 + 61 + 13 = **132**.
- **Wzorzec bez zmian** (kryteria Marka z piątego bloku): każdy wariant to
  dobór kontenera do sytuacji — scenariusz + operacje z częstotliwościami →
  pytanie single-select; wyjaśnienie porównuje koszty (O(1)/O(log n)/O(n)
  × częstotliwość). Quizy złożoności i pułapki kodowe dalej poza kategorią.
- **Nowe junior:** cache odpowiedzi (unordered_map), rejestrator telemetrii
  (vector — dopisuj i raz na minutę przejście), rejestr faktur (map —
  unikalne klucze + wartości + porządek), jednorazowe tokeny (unordered_set —
  find-and-erase), bufor FIFO (deque — obie końce + zwarta pamięć).
- **Nowe mid:** ewidencja magazynowa (map — wyszukiwanie + raport
  porządkowy), okno ruchome (deque — dwie końcówki + pozycja), liczniki
  przy kluczu (unordered_map), oceny i czasy odpowiedzi (multiset —
  duplikaty + statystyki porządkowe), zmiana kolejności playlisty/albumu
  (list — splice w znane miejsce).
- **Nowe senior:** tabela routingu (map — najdłuższy prefiks = zapytanie
  zakresowe), store dużej przepustowości (unordered_map — lustrzane
  odbicie zadania realtime: brak twardej gwarancji), pula encji (vector —
  dostęp po indeksie + swap-and-pop), tłumaczenie w obie strony (dwie
  tablice haszujące — jeden kontener nie wystarcza), kwantyle (multiset —
  lower_bound + erase pojedynczego wystąpienia).
- **Testy:** asercje pojemności zaktualizowane (58 + 61 + 13 = 132);
  antypowtórki: 10 rozłącznych wariantów juniora i seniora Kontenery;
  spójność puli buduje wszystkie 30 wariantów. Stan: 30/30.
- **Weryfikacja:** `tsc -b` czysty; skan znaków czysty (naprawiony wyciek
  homoglifów cyrylickich w opcji mapy — „którego” pisane znakami
  cyrylickimi zamiast łacińskimi); `vite build` czysty; smoke test w
  przeglądarce: stopka „Przestrzeń zadań: 61 wariantów”, nowe warianty
  wypadają w biegach (token, cache), restarty z potwierdzeniem działają.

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
*(Korekta 13.12: pula zastąpiona zadaniami praktycznymi na kodzie C++ — patrz szósty blok decyzji §0;
nowa pojemność: 28 instance.)*
*(Korekta 14.12: ziarno jest teraz na bieg, nie na sesję — dziewiąty blok decyzji §0.)*

**Faza 3 — Logika przejść poziomów** ✅ (12.12.2026)
Bramki junior → mid → senior, podpoziomy z 3 zadań, liczenie rangi kategorii i wyświetlanie wyniku.
Wykonane: maszynka stanów biegu (`src/run.ts`: fazy running/gate/finished, bramka 3/3, one-shot,
`computeResult`/`overallRank` — czyste funkcje), kontrolowana karta zadania (`src/components/TaskCard.tsx`),
widok biegu z ekranami start/bramka/wynik (`src/components/CategoryRun.tsx`), progres wyciągnięty
do `App` (ulotny, przeżywa zmianę zakładki), wynik ogólny z realnymi danymi (ranga per kategoria +
najniższa wspólna ranga + rozbicie per poziom). Weryfikacja: build + lint czysto, 12 testów logiki
wszystkich ścieżek bramek (node), smoke test w przeglądarce (PL/EN: start → zadania → bramka →
wynik → ogólne → restart).

**Faza 4 — Pozostałe kategorie** ✅ (12.12.2026)
Kontenery, następnie promptowanie AI (scenariusze z §4).
Wykonane: **Kontenery** — 15 wariantów (archetypy: layer-cache, image-size,
runtime-lifecycle, security-hardening, bug-fix), pojemność 27 instance;
**Promptowanie AI** — 9 wariantów wg scenariuszy §4 (divergence-strategy,
diff-triage, skill-meta), pojemność 13 instance. Wspólny kontrakt
`TaskVariant` (`src/generator/variant.ts`) — rejestr kategorii polymorficzny,
jedna kategoria = jeden wpis. Build + lint czysto; testy logiki w node
(spójność 2400 instancji, antypowtórki, cykl, determinizm, regresja puli
threads); smoke test w przeglądarce: pełny bieg Kontenery junior→senior
(w tym multi-select w jednym ticku), bieg Promptowanie AI junior 3/3 + bramka,
przełącznik PL/EN w trakcie biegu, wynik ogólny z realnymi danymi.
*(Korekta 12.12: archetypy Dockerowe kategorii Kontenery zastąpiono strukturami
danych — patrz piąty blok decyzji §0 z drugą korektą; pojemność puli Kontenery: 31 instance.)*

**Faza 5 — Wynik ogólny + dopracowanie** ✅ (12.12.2026)
Agregacja międzykategoryjna, dopracowanie UI, testy.
Wykonane: **Testy w repo** — `npm test` (29 testów: maszynka stanów z wszystkimi
ścieżkami bramek + pełne biegi wszystkich 3 kategorii do seniora, determinizm
i antypowtórki generatora, spójność 270 instance, sprawdzanie single/multi/text;
runner bez nowych zależności). **Dopracowanie UI** — stepper poziomów biegu,
potwierdzenie restartu w trakcie biegu (dwa kroki), kolorowane rangi (wynik
kategorii + ogólne), dark mode wg preferencji systemowej, opisy kategorii na
ekranie startu (PL/EN), i18n stopki, focus-visible (a11y), poprawki mobile.
**Naprawa treści** — wyciek obcego słowa („tamamen") w opcji zadania
threads.trace.print.junior → „całkowicie". Weryfikacja: build + lint + 29/29
testów czysto; smoke test w przeglądarce: pełny bieg Wielowątkowość
junior→senior przez UI (w tym multi-select w jednym ticku), ekrany bramek
zdobytej i utraconej, restart z potwierdzeniem, PL/EN w trakcie biegu,
wynik ogólny z realnymi danymi, dark mode (emulacja CDP).

*(Później, opcjonalnie: sędzia LLM dla AI prompting — wymaga minimalnego backendu; poza MVP.)*

## 3. Generator zadań — notatki

- **Schemat:** szablon deklaruje pulę parametrów i reguły łączenia; treść w PL i EN.
- **Pule:** archetyp × domena × ograniczenie × poziom → duża przestrzeń kombinacji.
- **Seedowanie:** deterministyczne względem ziarna BIEGU (od 14.12.2026: nowe
  ziarno na każdy bieg — powtarzalność w obrębie biegu, różnorodność między
  biegami; determinizm z jawnym ziarnem dla testów).
- **Antypowtórze:** unikać powtórzeń tej samej kombinacji w sesji (historia / cooldown).
- **Pojemność:** zliczyć kombinacje; cel: liczność ≫ oczekiwana liczba kandydatów.
  Stan (po poszerzeniach 14.12): threads 58 + containers 61 + ai-prompting 13 = 132 instance
  (licznik: `combinationCount()` w `src/generator/index.ts`, display w stopce
  kategorii). Pula rośnie przy dopracowywaniu wariantów.
- **Działanie:** po stronie przeglądarki (bez Backendu), więc zgodne z „zero danych na serwerze".

## 4. Kategoria „Promptowanie AI" — notatki projektowe

Scenariusze oparte na **decyzjach kandydata przy pracy z AI**:

- **Sytuacja rozjazdowa:** AI generuje kod niezgodny ze strategią → wybór:
  repromptować / świeży kontekst / korekty inkrementalne (małe różnice) / poprawka ręczna (duże zmiany).
- **Próg decyzji:** czy kandydat czuje, kiedy korygować, a kiedy odtworzyć kontekst od nowa.
- **Meta-nawyk skilla:** pytanie podchwytliwe *„zrobiłbyś coś jeszcze po zakończonym zadaniu?"* → jeśli tak, to co → czy tworzy wielokrotnego użytku skill/szablon.
- Kategoria rozbudowywana przyrostowo; scenariusze dopracowane i zaimplementowane
  w Fazie 4 (✅ 12.12.2026: 3 archetypy × 3 poziomy = 9 wariantów; scenariusz 1 →
  divergence-strategy, 2 → diff-triage, 3 → skill-meta).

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
4. **Scenariusze AI** — ✅ ZAIMPLEMENTOWANE (12.12.2026, Faza 4): 3 scenariusze
   z §4 rozszerzone na 3 poziomy (9 wariantów), sformułowania domknięte w treści zadań.

## 6. Następny krok

1. ~~Decyzja Marka nad pytaniami 1–3 z §5~~ — ✅ zamknięte 12.12.2026.
2. ~~Faza 1 — szkielet SPA~~ — ✅ gotowe 12.12.2026.
3. ~~Faza 2 — generator zadań (wielowątkowość)~~ — ✅ gotowe 12.12.2026 (§2).
4. ~~Faza 3 — logika przejść poziomów~~ — ✅ gotowa 12.12.2026 (§2; bramka 3/3 i one-shot
   z trzeciego bloku decyzji §0).
5. ~~Faza 4 — pozostałe kategorie~~ — ✅ gotowa 12.12.2026 (§2: Kontenery 15
   wariantów / 27 instance, Promptowanie AI 9 wariantów / 13 instance wg §4).
6. ~~Faza 5 — dopracowanie~~ — ✅ gotowa 12.12.2026 (§2: testy `npm test`,
   dopracowanie UI, pełne biegi end-to-end zweryfikowane w node i w przeglądarce).
7. ~~Korekta kategorii Kontenery~~ — ✅ 12.12.2026: struktury danych zamiast
   Dockera; po drugiej korekcie: wyłącznie dobór kontenera do sytuacji
   (15 wariantów / 31 instance; piąty blok decyzji §0).
8. ~~Korekta kategorii Wielowątkowość~~ — ✅ 13.12.2026: zadania praktyczne
   na kodzie C++ zamiast quizów teoretycznych (15 wariantów / 28 instance;
   szósty blok decyzji §0).
9. ~~Korekta mechaniki układania blokad~~ — ✅ 13.12.2026: drag & drop
   (tokeny w pola `@@id@@` w kodzie) zamiast wyboru ze schematów;
   3 warianty przerobione na `slots` (siódmy blok decyzji §0).
10. ~~Cała kategoria Wielowątkowość jako drag & drop~~ — ✅ 13.12.2026:
   wszystkie 15 wariantów w `slots` (ósmy blok decyzji §0); pojemność bez
   zmian (28 instance).
11. ~~Losowanie na bieg, tasowanie puli, poszerzenie puli~~ — ✅ 14.12.2026:
   nowe ziarno na każdy bieg (koniec identycznych restartów), tasowanie puli
   tokenów, Wielowątkowość 30 wariantów / 58 instance (dziewiąty blok
   decyzji §0).
12. ~~Poszerzenie puli Kontenery~~ — ✅ 14.12.2026: 30 wariantów / 61 instance,
   po 5 nowych na poziom (jedenasty blok decyzji §0).

**MVP jest domknięte.** Kolejne kroki (opcjonalne, do decyzji Marka):

- ~~pokrycie drag & drop w biegu juniora~~ — ✅ rozwiązane 13.12 (trzecia
  korekta): cała kategoria przerobiona na drag & drop (15/15 wariantów w
  `slots`), więc każdy bieg testuje przeciąganie — spostrzeżenie o ~40%
  biegów bez DnD nieaktualne (ósmy blok decyzji §0).
- ~~powiększanie puli zadań~~ — ✅ 14.12: Wielowątkowość 30 wariantów / 58
  instance (dziewiąty blok decyzji §0) ORAZ Kontenery 30 wariantów / 61
  instance (jedenasty blok §0); Promptowanie AI (13) bez zmian — do
  poszerzenia, gdy zajdzie potrzeba.
- ~~deploy na hosting statyczny~~ — ✅ 14.12.2026: GitHub Pages + GitHub
  Actions (dziesiąty blok decyzji §0); URL: https://niemiecmarek.github.io/rekrutacja/;
- nowe kategorie (rejestr: jeden wpis + tablica wariantów),
- sędzia LLM dla Promptowanie AI (poza MVP, wymaga minimalnego backendu).