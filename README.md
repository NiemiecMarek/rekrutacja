# Rekrutacja

*Strona do weryfikacji podstawowych umiejętności programisty przez zadania praktyczne — w formie przejścia poziomów, nie oceniania kodu.*

> Status dokumentu: **założenia projektowe (opis).** Etap: **MVP zaimplementowane
> (Fazy 1–5, 12.12.2026)** — pełna aplikacja SPA działa end-to-end.
> Plan prac, decyzje i historia faz: [`PLAN.md`](./PLAN.md)

---

## 1. Cel projektu

Sprawdzić **realne podstawowe umiejętności programisty** — nie slogan-y z CV, a to, co kandydat faktycznie potrafi. Platforma nie ocenia "ładnego kodu"; prowadzi kandydata przez **poziomy trudności** i na tej podstawie ustalaja jego rangę (intern / junior / mid / senior) wraz z podpoziomem.

Założenia przewodnie:

- **Przejście poziomów zamiast oceniania** — kandydat "wchodzi" z poziomu na poziom; ranga wynika z tego, ile poziomów zaliczy.
- **Brak danych na serwerze** — kandydat nie zakłada konta; klika link i na końcu dostaje rezultat.
- **Zadania generowane dynamicznie** — z puli kombinacji, więc te same nie powtarzają się i kulenie jest trudne.
- **Skalowalność** — dodanie kategorii ma być trywialne.

## 2. Kategorie umiejętności (zakładki na stronie głównej)

MVP = trzy kategorie + podsumowanie:

1. **Wielowątkowość** — zadania praktyczne na kodzie (C++), każde jako drag & drop (kandydat wstawia tokeny — operacje lub typy — w pola kodu): układanie blokad bez deadlocka, dobór przekazywania obiektów (unique_ptr / shared_ptr / weak_ptr / referencja), atomics i semafory, pułapki współbieżności.
2. **Kontenery** — struktury danych: dobór vectora, listy, mapy, setu (i ich wariantów) do scenariusza; uzasadnienie kosztem i częstotliwością operacji (dodawanie / usuwanie / wyszukiwanie).
3. **Promptowanie AI** — ocena **pracy z AI** (zob. §6), nie "napisz jeden prompt".

Do tego zakładka:

- **Wynik ogólny** — podsumowanie rang osiągniętych w każdej kategorii.

> Lista nie jest zamknięta — architektura pozwala dokładać kategorie (algorytmy, bazy danych, API, bezpieczeństwo) bez przeróbek.

## 3. Struktura strony

```
Strona główna
├── Zakładka: Wielowątkowość     → podstrona: zadania + poziom
├── Zakładka: Kontenery          → podstrona: zadania + poziom
├── Zakładka: Promptowanie AI    → podstrona: zadania + poziom
├── Zakładka: (kolejne kategorie…)
└── Zakładka: Wynik ogólny       → podsumowanie wszystkich kategorii
```

Każda kategoria to osobna podstrona; **wynik ogólny** to ostatnia zakładka spinająca wszystkie.

## 4. Model przejść poziomów (zamiast oceniania kodu)

To serce projektu. Zadania istnieją na poziomach **junior → mid → senior**. Ranga kandydata wynika z bramek:

- **Nie zaliczy juniora** → kategoria = **intern**.
- **Zaliczy juniora** → odblokowują się zadania **mid**; kandydat może być oceniony jako **junior**.
- **Zaliczy mid** → może być oceniony jako **mid**.
- **Zaliczy senior** → może być oceniony jako **senior**.

### Bramka i podpoziomy (3 zadania na poziom)

Każdy poziom ma **3 zadania**. Mechanika (decyzje 12.12.2026):

- **Bramka 3/3** — poziom zaliczony dopiero przy wszystkich 3 poprawnych zadaniach.
- **One-shot** — błędna odpowiedź kończy zadanie: kandydat widzi wyjaśnienie i przechodzi
  do następnego zadania z puli poziomu. 3 zadania = 3 próby, bez powtórek.
- **Nie zaliczy poziomu** — bieg kończy się na tym poziomie i kandydat dostaje wynik
  (ranga = najwyższy zaliczony poziom).

Liczba poprawnych z 3 definiuje podpoziom:

| poprawne z 3 | podpoziom |
|---|---|
| 1 | wczesny |
| 2 | normalny |
| 3 | zaawansowany |

> Konsekwencja twardej bramki: zaliczony poziom zawsze daje podpoziom „zaawansowany”;
> „wczesny” i „normalny” pojawiają się w rozbiciu poziomów, których kandydat nie zaliczył.

## 5. Dynamiczna generacja zadań

Zadania **nie są zestawem stałym** — są **generowane z puli kombinacji**, żeby pula była w praktyce niekończąca i żeby kandydaci nie kulili tych samych przykładów.

**Mechanizm: szablon + parametry.** Zadanie to szablon wypełniany parametrami losowanymi z puli; liczba kombinacji = iloczyn rozmiarów puli.

Przykład — **wielowątkowość** (stan po korekcie 13.12.):

- *Archetyp*: układanie blokad (lock placement), dobór własności (ownership: unique/shared/weak/referencja), prymityw synchronizacji (atomic / semafor), sekcja krytyczna (check-then-act), pułapka (trap: wygląda na współbieżność, nią nie jest — i odwrotnie na seniorze), zadanie mieszane (kilka tematów w jednym fragmencie).
- *Domena danych*: konta, półki magazynu, rejestr sesji/połączeń/plików, licznik, graf…
- *Parametry*: liczby wątków/zezwoleń, kwoty, scenariusze — rozłączne instance w puli.
- *Poziom*: junior (jeden temat na zadanie, bez weak_ptr) / mid (pełne smart pointery + lock_guard + semafory + pierwszy miks) / senior (wszystko wymieszane na raz).

`archetyp × domena × ograniczenie × poziom` → setki/tysiące unikalnych zadań z niewielkiej liczby szablonów. Generacja może działać **po stronie przeglądarki** (zob. §9), więc nie wymaga zapisu danych.

## 6. Kategoria "Promptowanie AI" — zakres

Ta kategoria sprawdza **jak kandydat pracuje z AI**, nie ability napisania jednego promptu. Kluczowe wątki:

- **Rozstrzyganie przy rozjeździe kodu:** AI wygenerowało kod niezgodny ze strategią → kandydat decyduje:
  - repromptować?
  - zacząć **świeży kontekst / świeży prompt**?
  - nanosić **korekty inkrementalne** (gdy różnice są małe)?
  - poprawić **ręcznie** (gdy zmiany są duże)?
- **Wyczucie progu:** intuicja, kiedy korygować inkrementalnie, a kiedy odtworzyć kontekst od nowa (małe różnice → korekty; duże → świeży start).
- **Meta-nawyk "skilla":** czy kandydat ma nawyk zostawiania po sobie gotowca na przyszłość. Pytanie podchwytliwe: *„Zrobiłbyś coś jeszcze po zakończonym zadaniu?"* → jeśli tak, to co → czy zamieni to w **wielokrotnego użytku skill/szablon** na powtarzalne zadania.

> To na razie szybkie pomysły — kategoria będzie rozbudowywana. Scenariusze dopracujemy osobno (zob. `PLAN.md`).

## 7. Wynik

- **Wynik kategorii** = osiągnięty poziom (intern / junior / mid / senior) + podpoziom (wczesny / normalny / zaawansowany).
- **Wynik ogólny** = podsumowanie rang ze wszystkich kategorii.
- Rezultat **wyświetlany na końcu**; niczego nie zapisujemy.

## 8. Tożsamość i dane

- **Brak kont, brak logowania.**
- Marek wysyła **link**; kandydat klika i na końcu dostaje rezultat.
- **Zero zapisu danych kandydata na serwerze.** Cała logika może działać po stronie przeglądarki.

## 9. Stos technologiczny (rekomendacja)

Biorąc pod uwagę „zero danych na serwerze" i model „wyklika i dostanie rezultat":

- **MVP: w pełni kliencka aplikacja SPA** (react + TypeScript + Vite, lub Svelte). Generacja zadań, logika przejść poziomów i liczenie wyniku — **wszystko w przeglądarce**. Deploy jako **strona statyczna** → żaden serwer nie trzyma danych kandydata.
- **Później (opcjonalnie):** minimalna, bezstanowa funkcja backendu — tylko jeśli kategoria *Promptowanie AI* będzie wymagała sędziego LLM. Poza MVP.

## 10. Język

Zadania **dwujęzyczne: PL + EN**.

## 11. Poza zakresem MVP

- Konta, historia, anty-plagiat, proctoring / monitoring.
- Zaawansowana ocena LLM (dopiero później, ewentualnie z backendem).
- Więcej niż trzy kategorie.

## 12. Pytania otwarte — wszystkie zamknięte (12.12.2026)

Decyzje zapisane w `PLAN.md` §0; podsumowanie:

1. **Mapowanie podpoziomów** — liniowo: 1/3 = wczesny, 2/3 = normalny, 3/3 = zaawansowany.
2. **Mechanika „zaliczenia"** — weryfikacja kliencka (single/multi-select lub krótki
   tekst normalizowany), twarda bramka 3/3, one-shot; ocena natychmiast w przeglądarce.
3. **Agregacja wyniku ogólnego** — per kategoria (ranga + podpoziom) + najniższa
   wspólna ranga („najsłabsze ogniwo"); bez uśredniania.
4. **Scenariusze AI** — 3 scenariusze (rozjazd, próg korekt, meta-nawyk skilla)
   × 3 poziomy = 9 wariantów, ocena kliencka.