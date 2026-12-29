# Rekrutacja — draft narzędzia wspomagającego rekrutację

Wstępny opis projektu (28.12.2026). Stary projekt został porzucony — cała jego historia zostaje w gicie.
Na wyraźne życzenie Marka: ten plik to jedyny dokument projektu. Nie ma PLAN.md ani żadnego planu prac — projekt będziemy rozwijać powoli, krok po kroku.

## Cel

Narzędzie wspomagające proces rekrutacji, które nadąża za najnowszymi trendami spowodowanymi przez sztuczną inteligencją.

## Kontekst — szersza rola programisty

Obserwacja na koniec 2026: kompetencje programisty muszą być znacznie szersze niż kiedykolwiek.

- Programista nie pisze już tylko kodu i nie jest związany wyłącznie architekturą — na obecnym etapie zajmuje się jednocześnie wymaganiami, architekturą i oprogramowaniem.
- Wszystko robi to ze wsparciem sztucznej inteligencji, więc musi bardzo dobrze umieć z niej korzystać i mieć świadomość problemów z tym związanych:
  - utrata informacji przy kompresji kontekstu,
  - każdy token kosztuje pieniądze i czas — czasem lepiej zrobić coś ręcznie,
  - część zadań nie jest warta tego, żeby się nad nią pochylać — są na tyle proste, że sztuczna inteligencja robi je tak samo dobrze.
- Poza samym programowaniem liczą się też wymagania i architektura.

## Pierwsza strona narzędzia

Pytania brzmią: czym kandydat zajmuje się obecnie w firmie, w której pracuje (decyzja Marka 28.12.2026 — pytanie o etap rozwoju firmy i etap kariery odpada jako złe rozwiązanie):

1. Kod — pozycja na szaro, niezaznaczalna. Rekrutacja i tak idzie pod kątem C++, więc nie ma tu nic do wybierania.
2. Czy zajmujesz się wymaganiami systemowymi? — checkbox do zaznaczenia.
3. Czy zajmujesz się architekturą? — checkbox do zaznaczenia.
4. Czy wykorzystujesz sztuczną inteligencję? — checkbox do zaznaczenia.

Od zaznaczonych checkboxów zależy, jaka pula pytań zostanie kandydatowi zaproponowana.

## Pula pytań (założenia wstępne)

- Docelowo od 100 do 200 pytań.
- Wstępny rozkład (liczby z dyktady Marka):
  - C++ — co najmniej 50 pytań,
  - wymagania — około 20 pytań,
  - architektura — około 30–40 pytań,
  - pozostałe zagadnienia, m.in. sztuczna inteligencja — około 20 pytań.
- Część pytań napisze sam Marek, część wygeneruje sztuczna inteligencja.
- Pytanie 1 (kontenery): klasę `Connection` pokazuje się jako kod — fragment pliku nagłówkowego `.h` z doxygenem — zamiast opisu słownego (decyzja Marka 28.12.2026: czytelniejsze). Dwie metody publiczne (`LastActivity()`, `GetStatus()`), sekcja private ze zmiennymi `lastTime_`, `status_` i prywatną `SetStatus()` aktualizującą czas do bieżącego i status.
- Pytanie 1 jest interaktywne: kolorowanie składni C++ (highlight.js, motif jasny i ciemny), odpowiedzi a/b/c/d jako wybór pojedynczy (radio), przycisk „Sprawdź odpowiedź" (pokazuje, czy odpowiedź jest poprawna, i podświetla poprawną opcję) oraz przycisk „Dalej" (aktywny po dodaniu pytania 2).

## Aktualizacja pytań o kontenery (28.12.2026)

- Każde pytanie ma osobną stronę: `pytania.html` zawiera pytanie 1, a `pytania2.html` pytanie 2; strony mają nawigację między sobą.
- Blok kodu pytania 2 pokazuje `InputSample` z zagnieżdżonym `Sample` (oraz `#include <cstdint>`). Kontener przechowuje wyłącznie pomiary `Sample`; `sampleId` pozostaje we wniosku wejściowym `InputSample` i nie jest używany w operacjach na porcji. Opcje używają `Sample`, a poprawną odpowiedzią pozostaje `std::vector<Sample>`.
- Opcje pytania 1 wskazują przechowywany typ, m.in. `std::list<Connection>`; poprawną odpowiedzią pozostaje b.

## Aktualizacja pytania 2 — opis z sieci (29.12.2026)

- Scenariusz (decyzja Marka 29.12.2026): pierwsza wiadomość z sieci to nagłówek z informacją o liczbie nadchodzących rekordów (`sampleCount`) — pewność, że porcja jest dynamiczna i przychodzi z sieci; dopiero potem przychodzą dane, rekord po rekordzie. Na stronie dodany rysunek orderu pakietów: nagłówek `sampleCount` → `input sample 1`, `input sample 2`, `input sample 3`.
- Skasane z opisu: zdania o treści każdego rekordu (`sampleId` + pomiar `Sample` z polami), o tym, że do kontenera trafiają wyłącznie pomiary `Sample`, oraz o tym, że `sampleId` nie jest używany w operacjach na porcji. Struct w bloku kodu bez zmian.

## Pytanie 3 — stały chunk 16 KB (29.12.2026)

- Scenariusz — podany przez Marka dosłownie (29.12.2026): „Komponent nadawczy czyta plik źródłowy w stałych chunkach i wysyła dane po sieci. Rozmiar chunka jest stały i znany w czasie kompilacji. Serwer jest aplikacją jednowątkową i obsługuje tylko 1 chunk na raz. Każdy chunk jest wczytywany do bufora, wysyłany, a ten sam bufor jest używany ponownie przy kolejnym chunku." Kod pokazuje `kChunkSize = 16 * 1024`.
- Zasada (29.12.2026, po pytaniu 3): treść scenariuszy pisze Marek — Hermes wstawia ją dosłownie i nie dopisuje do opisów własnych argumentów.
- Poprawna odpowiedź: `std::array<std::uint8_t, 16 * 1024>` (opcja b). Opcje: a) zwykła tablica C, c) `std::vector`, d) `std::unique_ptr<std::uint8_t[]>` — opcja d to dodatek od Hermesa (dystraktor: alokacja na stercie, rozmiar w czasie działania).
- Przycisk „Dalej" na `pytania2.html` prowadzi teraz do pytania 3.

## Pytania 4–7 — mapa, set, kolejka, tablica haszująca (29.12.2026)

- Polecenie Marka (29.12.2026): napisać pozostałe przykłady — mapa, set, kolejka, unordered („zrób z tego coś swojego, ja wtedy ocenię"). „anorder" zinterpretowane jako unordered_map/unordered_set. Cztery scenariusze to drafty Hermesa na tej delegacji — czekają na ocenę Marka.
- Pytanie 4 (`pytania4.html`, mapa): rejestr urządzeń (id → ostatni pomiar); wymagana aktualizacja i usuwanie w O(log n) i raport posortowany po id. Poprawna: `std::map<std::uint64_t, DeviceRecord>` (b).
- Pytanie 5 (`pytania5.html`, set): zbiór przetworzonych id zdarzeń (deduplikacja); wymagana unikalność, sprawdzanie obecności, raport rosnący i kasowanie. Poprawna: `std::set<std::uint64_t>` (d).
- Pytanie 6 (`pytania6.html`, kolejka): partie pomiarów w kolejności nadejścia (FIFO). Poprawna: `std::queue<Batch>` (c).
- Pytanie 7 (`pytania7.html`, tablica haszująca): tabela sesji po tokenie; liczy się wyłącznie średni czas wyszukiwania, porządek niepotrzebny. Poprawna: `std::unordered_map<SessionToken, SessionData>` (a).
- Nawigacja spięta: „Dalej" przy pytaniach 3–6 prowadzi do kolejnej strony; przy pytaniu 7 nieaktywne („Kolejne pytanie wkrótce").

## Pytanie 8 — stos; uwaga Marka do pytania 6 (29.12.2026)

- Uwaga Marka do pytania 6 (jego słowa): scenariusz podpowiadał odpowiedź — „wkłada każdą odebraną partię do kolejki” podmienione na „wrzuca każdą odebraną partię do kontenera, a komponent przetwarzający wyciąga partie z kontenera”. Pytanie zmienione też z „do kolejki partii” na „do przechowywania partii” (ta sama podpowiedź) — zakomunikowane Markowi do potwierdzenia.
- Pytanie 8 (`pytania8.html`, stos): operacje oczekujące na wycofanie — wstawianie na wierzch i zdejmowanie z wierzcha (LIFO), bez przeglądania całości. Poprawna: `std::stack<Operation>` (d). Opcje: a) `std::queue`, b) `std::vector` (koniec jako wierzch), c) `std::priority_queue`. Draft Hermesa — do oceny Marka.
- Nawigacja: „Dalej” przy pytaniu 7 prowadzi teraz do pytania 8; przy pytaniu 8 nieaktywne.

## Kategoria: wielowątkowość — pytania 9–10 (29.12.2026)

- Polecenie Marka (29.12.2026): nowa kategoria — wielowątkowość.
- Pytanie 9 (`pytania9.html`, proste — pytanie Marka): czy da się zrobić deadlock za pomocą jednego mutexu? Poprawna: tak — ponowne zablokowanie tego samego `std::mutex` przez ten sam wątek (c). Dystraktory: mit „potrzeba dwóch mutexów”, normalne blokowanie, wykluczanie wzajemne.
- Pytanie 10 (`pytania10.html`, podchwytliwe — projekt Marka): atomic czy mutex — jedno pytanie z dwiema grupami po cztery stwierdzenia (checkboxy, zaznaczanie wielokrotne). Kandydat zaznacza prawdziwe stwierdzenia dla atomic (poprawne: b, d) i dla mutexu (poprawne: a, c); sprawdzenie weryfikuje każdą grupę osobno (zbędne/pominięte). Nowe UI na stronie: checkboxy (zaznaczanie wielokrotne) zamiast przycisków radio.
- Nawigacja: „Dalej" przy pytaniu 8 prowadzi do pytania 9. Na granicy kategorii nawigacja wymienia „pierwsza strona" + poprzednie pytanie (nie wszystkie poprzednie strony) — odnotowane dla Marka.
- Drafty Hermesa — do oceny Marka.

## Pytania 11–16 — lock_guard oraz pięć od Codexa (29.12.2026)

- Polecenie Marka (29.12.2026): pytanie 11 — lock_guard czy ręczne `lock()`/`unlock()` (dwie grupy stwierdzeń z fragmentami kodu, format jak pytanie 10) oraz „zdam się na twoją kreatywność i kodeksa — zróbcie razem pięć kolejnych przykładów związanych z wielowątkowością".
- Pytanie 11 (`pytania11.html`, Hermes): `std::lock_guard` czy blokada ręczna — dwie grupy po cztery stwierdzenia (checkboxy). Poprawne: lock_guard — a, c; ręcznie — b, d.
- Pytania 12–16 (`pytania12.html`–`pytania16.html`, treść: Codex z kontenera `codex`, format i weryfikacja: Hermes): 12 — wyścig danych (poprawna b), 13 — `condition_variable` / utrata obudzenia (c), 14 — deadlock dwóch mutexów i `std::scoped_lock` (d), 15 — żywotność wątku, `join` czy `detach` (b), 16 — `std::async`/`std::future` i propagacja wyjątku (c). Poprawne u Codexa zbiegały się prawie wszystkie na „a" — Hermes przestawił opcje tak, żeby się rozeszły; notatka w każdej propozycji.
- Nawigacja: „Dalej" przy pytaniu 11 prowadzi do 12, łańcuch do 16; przy 16 nieaktywne.
- Drafty do oceny Marka; uzasadnienia w `propozycja-pytanie-11.md`–`propozycja-pytanie-16.md`.

## Rozwój projektu — krok po kroku (ustalenia z 28.12.2026)

1. Draft README — gotowy.
2. Prosta strona internetowa, na której można wyklikać rzeczy z pierwszej strony — pierwsza wersja gotowa: `index.html` (statyczny HTML: kod/C++ na szaro + 3 checkboxy, podsumowanie zaznaczeń; przetestowane w przeglądarce 28.12.2026).
3. Później: Marek zaczyna robić pojedyncze przykłady zadań i je opisywać.
4. Powolutku, krok po kroku, projekt będzie się rozwijał w tym kierunku.

## Deploy — strona na GitHub Pages

Strona jest wdrożona na GitHub Pages i działa pod adresem: **https://niemiecmarek.github.io/rekrutacja/**

- Repo: `NiemiecMarek/rekrutacja` (publiczne), gałąź `main`.
- Deploy: `.github/workflows/deploy.yml` — przy każdym pushu na `main` GitHub Actions kopiuje pliki `*.html` do `_site/` i wdraża je na Pages (strona statyczna, bez budowania).
- Strona główna: `index.html` (pierwsza strona — checkboxy). Pytania: `pytania.html` (pytanie 1), `pytania2.html`–`pytania3.html` (pytania 2–3, kategoria: kontenery), `pytania4.html`–`pytania8.html` (pytania 4–8: mapa, set, kolejka, tablica haszująca, stos — drafty Hermesa, 29.12.2026), `pytania9.html`–`pytania10.html` (pytania 9–10: kategoria wielowątkowość — drafty Hermesa, 29.12.2026), `pytania11.html`–`pytania16.html` (pytania 11–16: 11 — Hermes, 12–16 — Codex, 29.12.2026).
- UWAGA: przy restrukturyzacji (28.12.2026) stary workflow zniknął, więc Pages serwował jeszcze stary build poprzedniego projektu — naprawione 28.12.2026 (nowy workflow `deploy.yml`).

## Pytania otwarte

(brak — oba punkty z 28.12.2026 rozstrzygnięte: pytanie o etap rozwoju firmy i kariery odpada na rzecz pytań o to, czym kandydat zajmuje się teraz; kod jest na szaro, bo rekrutacja i tak idzie pod kątem C++)
