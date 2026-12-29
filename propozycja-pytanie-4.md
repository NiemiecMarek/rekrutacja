# Propozycja — pytanie 4 (kontenery: mapa)

> Draft Hermesa (29.12.2026), napisany na polecenie Marka — do jego oceny.

## Scenariusz

Serwer telemetrii prowadzi rejestr aktywnych urządzeń: dla identyfikatora urządzenia (liczba 64-bitowa) przechowywany jest jego ostatni pomiar. Serwer musi:

- odnajdywać urządzenie po identyfikatorze i aktualizować jego pomiar — nowe pomiary napływają ciągle,
- usuwać urządzenia, które przestały raportować,
- co jakiś czas generować raport wszystkich urządzeń posortowany po identyfikatorze.

```cpp
#include <cstdint>

/// Ostatni pomiar pojedynczego urządzenia.
struct DeviceRecord {
    /// Czas ostatniego pomiaru w nanosekundach.
    std::int64_t lastSeenNs;

    /// Wartość ostatniego pomiaru.
    double value;
};
```

## Pytanie

Który kontener najlepiej dobrać do prowadzenia rejestru urządzeń?

## Odpowiedzi

- **a)** `std::unordered_map<std::uint64_t, DeviceRecord>`
- **b)** `std::map<std::uint64_t, DeviceRecord>`
- **c)** `std::vector<std::pair<std::uint64_t, DeviceRecord>>` — utrzymywany posortowany po identyfikatorze
- **d)** `std::list<std::pair<std::uint64_t, DeviceRecord>>` — utrzymywany w kolejności wstawiania

**Poprawna odpowiedź: b) `std::map<std::uint64_t, DeviceRecord>`.**

## Uzasadnienie dla kandydata

- **`std::map<std::uint64_t, DeviceRecord>` — poprawna odpowiedź.** Drzewo o porządku: wyszukiwanie, aktualizacja i usuwanie po identyfikatorze w O(log n). Porządek jest wbudowany — iteracja po rejestrze daje identyfikatory rosnąco, więc raport nie wymaga dodatkowego sortowania. Wstawianie i kasowanie nie unieważniają iteratorów do pozostałych elementów.
- **`std::unordered_map<std::uint64_t, DeviceRecord>` — odpada.** Tablica haszująca daje średni czas O(1), ale nie ma porządku — raport posortowany po identyfikatorze musiałby być sortowany przy każdym generowaniu. Scenariusz wymaga porządku, a unordered_map go nie daje.
- **`std::vector<std::pair<std::uint64_t, DeviceRecord>>` — odpada.** Porządek da się utrzymać (tablica sortowana), ale wstawianie i kasowanie w środku to O(n) — przesuwanie elementów. Przy ciągłych aktualizacjach i kasowaniach wśród wielu urządzeń koszt przesuwania dominuje. Wyszukiwanie binarne jest możliwe, ale przesuwanie zostaje.
- **`std::list<std::pair<std::uint64_t, DeviceRecord>>` — odpada.** Wyszukiwanie po identyfikatorze to O(n) — liniowe przejście po całej liście. Kolejność wstawiania nie jest kolejnością identyfikatorów, więc raport i tak wymagałby sortowania.