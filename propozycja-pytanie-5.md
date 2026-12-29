# Propozycja — pytanie 5 (kontenery: zbiór)

> Draft Hermesa (29.12.2026), napisany na polecenie Marka — do jego oceny.

## Scenariusz

Serwer przetwarza zdarzenia od agentów. To samo zdarzenie może dotrzeć wielokrotnie — sieć czasami dostarcza pakiet ponownie — a każda kopia niesie identyfikator zdarzenia (liczba 64-bitowa). Serwer prowadzi zbiór już przetworzonych identyfikatorów zdarzeń:

- przed przetworzeniem zdarzenia sprawdza, czy jego identyfikator jest już w zbiorze — jeśli tak, odrzuca kopię jako duplikat,
- co jakiś czas generuje raport przetworzonych identyfikatorów rosnąco,
- usuwa identyfikatory spoza okna czasowego.

```cpp
#include <cstdint>

/// Zdarzenie od agenta.
struct Event {
    /// Identyfikator zdarzenia — unikalny w strumieniu agenta.
    std::uint64_t eventId;

    /// Wskaźnik na dane zdarzenia.
    const std::uint8_t* payload;
};
```

## Pytanie

Który kontener najlepiej dobrać do przechowywania zbioru przetworzonych identyfikatorów zdarzeń?

## Odpowiedzi

- **a)** `std::vector<std::uint64_t>` — sprawdzanie duplikatu przed dopisaniem
- **b)** `std::map<std::uint64_t, std::uint64_t>` — identyfikator jako klucz i wartość
- **c)** `std::unordered_set<std::uint64_t>`
- **d)** `std::set<std::uint64_t>`

**Poprawna odpowiedź: d) `std::set<std::uint64_t>`.**

## Uzasadnienie dla kandydata

- **`std::set<std::uint64_t>` — poprawna odpowiedź.** Przechowuje wyłącznie klucze — bez narzutu na wartość. Unikalność gwarantuje sam kontener. Sprawdzenie obecności, wstawienie i usunięcie w O(log n). Iteracja idzie od razu rosnąco — raport nie wymaga sortowania.
- **`std::vector<std::uint64_t>` — odpada.** Sprawdzenie obecności to O(n) — liniowe szukanie po całej tablicy; przy wielu przetworzonych identyfikatorach i sprawdzeniu dla każdego zdarzenia koszt jest duży. Duplikaty mogą się wstąpić bez dyscypliny sprawdzania przed dopisaniem.
- **`std::map<std::uint64_t, std::uint64_t>` — odpada.** Działa, ale przechowuje identyfikator dwa razy (jako klucz i jako wartość) — zbędna pamięć i narzut węzłów w porównaniu z setem.
- **`std::unordered_set<std::uint64_t>` — odpada.** Średni czas sprawdzania O(1), ale brak porządku — raport rosnący musiałby być sortowany przy każdym generowaniu.