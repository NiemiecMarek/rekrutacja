# Propozycja — pytanie 16 (wielowątkowość: std::async / std::future — propagacja wyjątku)

> Draft: Codex (kontener `codex`) — treść jego; kolejność opcji ułożył Hermes, żeby poprawne odpowiedzi nie zbiegały się w jednym miejscu (29.12.2026). Do oceny Marka.

## Scenariusz

Moduł serwera uruchamia zadanie, które może zgłosić wyjątek podczas przetwarzania żądania. Kod wywołujący ma zdecydować, jak odebrać wynik zadania i obsłużyć błąd.

## Kod

```cpp
#include <future>
#include <stdexcept>

/// Zadanie zgłasza błąd przetwarzania.
int przetworz() {
    throw std::runtime_error("blad");
}

int main() {
    std::future<int> wynik = std::async(std::launch::async, przetworz);
    try {
        return wynik.get();
    } catch (const std::exception&) {
        return 1;
    }
}
```

## Pytanie

Co dzieje się z wyjątkiem w tym kodzie i czym różni się to od nieobsłużonego wyjątku zgłoszonego bezpośrednio w funkcji wątku `std::thread`?

## Odpowiedzi

- **a)** `future::get` zawsze zwraca wartość domyślną po wyjątku; wątek `std::thread` przechowuje wyjątek do następnego `join`.
- **b)** `future::get` zwraca wyjątek jako wartość, więc `catch` nie jest potrzebny; `std::thread` ignoruje wyjątki.
- **c)** `future::get` ponownie zgłasza wyjątek zapisany przez zadanie, więc może go przechwycić blok `catch`; nieprzechwycony wyjątek z funkcji wątku `std::thread` wywołuje `std::terminate`.
- **d)** Wyjątek z `std::async` natychmiast wywołuje `std::terminate`; wyjątek z `std::thread` jest automatycznie przekazywany przez `join`.

**Poprawna odpowiedź: c).**

## Uzasadnienie dla kandydata

- **a)** `get` nie zamienia wyjątku na wartość domyślną, a `join` sam nie przekazuje wyjątków.
- **b)** `get` zgłasza wyjątek, zamiast zwracać go jako wartość, a wyjątku z funkcji wątku nie można bezpośrednio zignorować bez skutku.
- **c)** Stan współdzielony `future` przechowuje wyjątek zadania, a `get` go ponownie zgłasza w wątku wywołującym. Nieprzechwycony wyjątek wychodzący z funkcji wątku `std::thread` kończy program przez `std::terminate`.
- **d)** `std::async` przechowuje wyjątek w stanie współdzielonym; to nie `join` przenosi wyjątki z `std::thread`.
