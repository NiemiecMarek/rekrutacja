# Propozycja — pytanie 7 (kontenery: tablica haszująca)

> Draft Hermesa (29.12.2026), napisany na polecenie Marka — do jego oceny.

## Scenariusz

Serwer prowadzi tabelę aktywnych sesji: dla tokenu sesji (ciąg znaków) przechowywane są dane sesji. Każde żądanie klienta wymaga odnalezienia sesji po tokenie. Sesje tworzą się i zamykają w ciągły sposób. Serwer nigdy nie potrzebuje porządku w tabeli — nie generuje raportów ani nie przegląda jej w żadnej kolejności; jedyny wymóg to najkrótszy możliwy średni czas wyszukiwania oraz tanie wstawianie i usuwanie.

```cpp
#include <cstdint>
#include <string>

/// Token sesji — klucz w tabeli sesji.
using SessionToken = std::string;

/// Dane pojedynczej aktywnej sesji.
struct SessionData {
    /// Czas nawiązania sesji w nanosekundach.
    std::int64_t startedNs;

    /// Liczba żądań w obrębie sesji.
    std::uint64_t requestCount;
};
```

## Pytanie

Który kontener najlepiej dobrać do tabeli sesji?

## Odpowiedzi

- **a)** `std::unordered_map<SessionToken, SessionData>`
- **b)** `std::map<SessionToken, SessionData>`
- **c)** `std::unordered_set<SessionToken>`
- **d)** `std::vector<std::pair<SessionToken, SessionData>>`

**Poprawna odpowiedź: a) `std::unordered_map<SessionToken, SessionData>`.**

## Uzasadnienie dla kandydata

- **`std::unordered_map<SessionToken, SessionData>` — poprawna odpowiedź.** Tablica haszująca: wyszukiwanie, wstawianie i usuwanie po tokenie w średnim czasie O(1). Brak porządku to tu zaleta, nie wada — scenariusz go nie wymaga, więc nikt nie płaci za niepotrzebne utrzymywanie sortowania.
- **`std::map<SessionToken, SessionData>` — odpada.** Uporządkowane drzewo: wyszukiwanie w O(log n) plus koszt utrzymywania porządku, z którego nikt nie korzysta. Scenariusz wymaga tylko średniego czasu wyszukiwania, a nie sortowania.
- **`std::unordered_set<SessionToken>` — odpada.** Przechowuje wyłącznie tokeny — dane sesji (SessionData) nie miałyby gdzie trafić.
- **`std::vector<std::pair<SessionToken, SessionData>>` — odpada.** Wyszukiwanie po tokenie to O(n) — liniowe przejście przy każdym żądaniu; wstawianie i usuwanie przesuwają elementy.
