# Propozycja — pytanie 6 (kontenery: kolejka)

> Draft Hermesa (29.12.2026), napisany na polecenie Marka — do jego oceny.

## Scenariusz

Serwer odbiera z sieci partie pomiarów. Komponent odbierający wrzuca każdą odebraną partię do kontenera, a komponent przetwarzający wyciąga partie z kontenera po jednej. Partie muszą być przetwarzane w kolejności nadejścia — pierwsza odebrana partia jest pierwsza przetwarzana.

```cpp
#include <cstdint>
#include <vector>

/// Partia pomiarów odebrana z sieci.
struct Batch {
    /// Liczba porządkowa partii w obrębie sesji.
    std::uint64_t seq;

    /// Dane partii.
    std::vector<std::uint8_t> data;
};
```

## Pytanie

Który kontener najlepiej dobrać do przechowywania partii?

## Odpowiedzi

- **a)** `std::vector<Batch>` — dopisywanie na końcu, pobieranie od początku
- **b)** `std::stack<Batch>`
- **c)** `std::queue<Batch>`
- **d)** `std::priority_queue<Batch>`

**Poprawna odpowiedź: c) `std::queue<Batch>`.**

## Uzasadnienie dla kandydata

- **`std::queue<Batch>` — poprawna odpowiedź.** Adapter FIFO (domyślnie na deque): wstawienie na końcu i pobranie z początku w O(1). Interfejs odpowiada dokładnie semantyce scenariusza: dodaj na końcu, weź z początku.
- **`std::vector<Batch>` — odpada.** Pobranie od początku to O(n) — wszystkie pozostałe elementy przesuwają się o jedno miejsce. Przy długiej kolejce i ciągłym przetwarzaniu koszt przesuwania jest duży.
- **`std::stack<Batch>` — odpada.** LIFO: ostatnia odebrana partia byłaby przetwarzana pierwsza — kolejność nadejścia jest utracona, a scenariusz jej wymaga.
- **`std::priority_queue<Batch>` — odpada.** Kontener ustawia elementy wg porównania; bez jawnego porównywacza kolejność nadejścia nie jest gwarantowana, a porównywacz po numerze partii to tylko nadprogramowy koszt obok zwykłego queue.