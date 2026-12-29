# Propozycja — pytanie 2 (kontenery)

## Scenariusz

Serwer telemetryczny odbiera przez sieć od agentów porcje rekordów `InputSample` o zmiennej liczbie (od kilkunastu do kilkudziesięciu tysięcy). Jako pierwsza przez sieć przychodzi wiadomość nagłówkowa z informacją, ile rekordów `InputSample` jeszcze nadejdzie (`sampleCount`) — dzięki temu jest pewność, że porcja jest dynamiczna i przychodzi z sieci, a jej liczebność jest znana w czasie działania. Dopiero potem przychodzą właściwe dane, rekord po rekordzie (order pakietów z sieci: nagłówek `sampleCount`, potem `input sample 1`, `input sample 2`, `input sample 3`, …aż do `sampleCount` rekordów). Po wczytaniu porcja jest niezmienna, a kolejność wejściowa ma znaczenie. Worker wykonuje 20 pełnych skanów oraz około 2 milionów odczytów pojedynczego pomiaru po losowym indeksie. Po przetworzeniu cała porcja jest zwalniana.

```cpp
#include <cstdint>

/// Rekord wejściowy z identyfikatorem i pomiarem.
struct InputSample {
    /// Identyfikator unikalny w obrębie porcji.
    std::uint64_t sampleId;

    /// Pomiar odebrany od agenta.
    struct Sample {
        /// Czas pomiaru w nanosekundach.
        std::int64_t timestampNs;

        /// Wartość pomiaru.
        double value;
    };
};
```

## Pytanie

Który kontener standardowej biblioteki C++ najlepiej dobrać do przechowywania pomiarów `Sample` w porcji?

## Odpowiedzi

- **a)** `std::list<Sample>`
- **b)** `std::map<std::uint64_t, Sample>`
- **c)** `std::vector<Sample>`
- **d)** `std::queue<Sample>`
- **e)** `std::array<Sample, 65536>`

**Poprawna odpowiedź: c) `std::vector<Sample>`.**

## Uzasadnienie dla kandydata

- **`std::vector<Sample>` — poprawna odpowiedź.** Dostęp po indeksie ma złożoność O(1). Ciągły układ elementów ogranicza narzut alokacji i poprawia lokalność pamięci przy wielokrotnych pełnych skanach. Znany przy wczytaniu rozmiar pozwala użyć `reserve(count)`. Rozmiar może różnić się między porcjami bez kodowania go w typie.
- **`std::list<Sample>` — odpada.** Nie zapewnia dostępu po indeksie w O(1); dojście do losowego indeksu wymaga przejścia po elementach O(n). Węzły są osobno alokowane i rozproszone w pamięci, co zwiększa narzut oraz pogarsza lokalność podczas skanów.
- **`std::map<std::uint64_t, Sample>` — odpada.** W przechowywanym elemencie `Sample` nie ma pola kluczowego, a nikt nie wyszukuje po identyfikatorze; wszystkie operacje idą po numerze rekordu. Drzewo ma narzut węzłów i wskaźników, słabszą lokalność, a dostęp po pozycji nie jest stałoczasowy.
- **`std::queue<Sample>` — odpada.** Nie zapewnia dostępu po arbitralnym indeksie ani wielokrotnych skanów przez publiczny interfejs.
- **`std::array<Sample, 65536>` — odpada.** Ma rozmiar zapisany w typie, a liczba rekordów jest zmienna i znana dopiero w czasie działania.
