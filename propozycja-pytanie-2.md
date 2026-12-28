# Propozycja — pytanie 2 (kontenery)

## Scenariusz

Serwer telemetryczny odbiera od agentów porcje rekordów `InputSample` o zmiennej liczbie (od kilkunastu do kilkudziesięciu tysięcy). Liczba rekordów z nagłówka jest znana dopiero w czasie działania. Każdy rekord zawiera `sampleId`, unikalny w obrębie porcji, oraz pomiar `Sample` z polami `timestampNs` i `value`. Nikt nie wyszukuje po `sampleId` — wszystkie operacje idą po numerze rekordu w porcji. Po wczytaniu porcja jest niezmienna, a kolejność wejściowa ma znaczenie. Worker wykonuje 20 pełnych skanów oraz około 2 milionów odczytów po losowym indeksie. Po przetworzeniu cała porcja jest zwalniana.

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

Który kontener standardowej biblioteki C++ najlepiej dobrać do przechowywania rekordów porcji? Uzasadnij wybór, odnosząc się do odczytu po indeksie, pełnych skanów, narzutu pamięci i zmiennego rozmiaru porcji.

## Odpowiedzi

- **a)** `std::list<InputSample>`
- **b)** `std::map<std::uint64_t, InputSample>`
- **c)** `std::vector<InputSample>`
- **d)** `std::queue<InputSample>`
- **e)** `std::array<InputSample, 65536>`

**Poprawna odpowiedź: c) `std::vector<InputSample>`.**

## Uzasadnienie dla kandydata

- **`std::vector<InputSample>` — poprawna odpowiedź.** Dostęp po indeksie ma złożoność O(1). Ciągły układ elementów ogranicza narzut alokacji i poprawia lokalność pamięci przy wielokrotnych pełnych skanach. Znany przy wczytaniu rozmiar pozwala użyć `reserve(count)`. Rozmiar może różnić się między porcjami bez kodowania go w typie.
- **`std::list<InputSample>` — odpada.** Nie zapewnia dostępu po indeksie w O(1); dojście do losowego indeksu wymaga przejścia po elementach O(n). Węzły są osobno alokowane i rozproszone w pamięci, co zwiększa narzut oraz pogarsza lokalność podczas skanów.
- **`std::map<std::uint64_t, InputSample>` — odpada.** Nikt nie wyszukuje po `sampleId`; wszystkie operacje idą po numerze rekordu. Drzewo ma narzut węzłów i wskaźników, słabszą lokalność, a dostęp po pozycji nie jest stałoczasowy.
- **`std::queue<InputSample>` — odpada.** Nie zapewnia dostępu po indeksie ani wielokrotnych skanów przez publiczny interfejs.
- **`std::array<InputSample, 65536>` — odpada.** Ma rozmiar zapisany w typie, a liczba rekordów jest zmienna i znana dopiero w czasie działania.
