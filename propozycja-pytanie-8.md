# Propozycja — pytanie 8 (kontenery: stos)

> Draft Hermesa (29.12.2026), napisany na polecenie Marka — do jego oceny.

## Scenariusz

Serwer prowadzi operacje oczekujące na wycofanie. Nowa operacja trafia na wierzch, a wycofanie zawsze zdejmuje operację z wierzcha — ostatnio dodana operacja jest wycofywana pierwsza. Nikt nie przegląda tych operacji w całości i nikt nie szuka pojedynczej operacji — liczy się wyłącznie wstawianie na wierzch i zdejmowanie z wierzcha.

```cpp
#include <cstdint>

/// Operacja oczekująca na wycofanie.
struct Operation {
    /// Liczba porządkowa operacji w obrębie sesji.
    std::uint64_t seq;

    /// Typ operacji.
    std::uint8_t kind;
};
```

## Pytanie

Który kontener najlepiej dobrać do przechowywania operacji oczekujących na wycofanie?

## Odpowiedzi

- **a)** `std::queue<Operation>` — pobieranie od najstarszej (FIFO)
- **b)** `std::vector<Operation>` — koniec traktowany jako wierzch
- **c)** `std::priority_queue<Operation>` — kolejność ustawiana wg porównania
- **d)** `std::stack<Operation>`

**Poprawna odpowiedź: d) `std::stack<Operation>`.**

## Uzasadnienie dla kandydata

- **`std::stack<Operation>` — poprawna odpowiedź.** Adapter LIFO (domyślnie na deque): wstawienie na wierzch i zdejmowanie z wierzcha w O(1). Interfejs (push, pop, top) wyraża dokładnie semantykę scenariusza — nie ma dostępu do środka ani do najstarszego elementu.
- **`std::queue<Operation>` — odpada.** FIFO: wycofana zostałaby operacja najstarsza, a scenariusz wymaga odwrotnej kolejności — ostatnio dodana pierwsza.
- **`std::vector<Operation>` — odpada.** Technicznie da się użyć końca jako wierzcha, ale interfejs wektora zaprasza do przeglądania i dostępu losowego, których nikt nie używa; stos wymusza poprawne użycie i czytelniej wyraża intencję.
- **`std::priority_queue<Operation>` — odpada.** Ustawia elementy wg porównania; bez jawnego porównywacza kolejność nie jest gwarantowana, a z porównywaczem po numerze porządkowym dostajemy „największy pierwszy”, a nie „najnowszy pierwszy” — to nadal nie LIFO.
