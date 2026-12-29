# Propozycja — pytanie 12 (wielowątkowość: wyścig danych)

> Draft: Codex (kontener `codex`) — treść jego; kolejność opcji ułożył Hermes, żeby poprawne odpowiedzi nie zbiegały się w jednym miejscu (29.12.2026). Do oceny Marka.

## Scenariusz

Serwer zlicza równolegle obsłużone żądania w dwóch wątkach. Oba wątki wykonują operację inkrementacji na tym samym zwykłym liczniku, a na końcu główny wątek odczytuje wynik.

## Kod

```cpp
#include <iostream>
#include <thread>

int licznik = 0;

/// Każdy wątek zwiększa wspólny licznik.
void obsluz() {
    for (int i = 0; i < 100000; ++i) {
        ++licznik;
    }
}

int main() {
    std::thread a(obsluz);
    std::thread b(obsluz);
    a.join();
    b.join();
    std::cout << licznik << '\n';
}
```

## Pytanie

Na czym polega błąd w tym kodzie i która zmiana poprawnie go naprawi?

## Odpowiedzi

- **a)** Inkrementacja jest operacją niepodzielną, więc błąd wynika wyłącznie z nieokreślonej kolejności; wystarczy odwrócić kolejność wywołań `join`.
- **b)** Występuje wyścig danych, bo oba wątki modyfikują zwykły licznik bez synchronizacji; należy użyć `std::atomic<int>` albo chronić inkrementację mutexem.
- **c)** Błąd wynika z braku `detach`; należy odłączyć oba wątki, aby uniknąć równoczesnej modyfikacji.
- **d)** Jedynym problemem jest zbyt mały typ licznika; należy zmienić go na `long long`.

**Poprawna odpowiedź: b).**

## Uzasadnienie dla kandydata

- **a)** `++licznik` nie jest bezpieczną atomową operacją; zmiana kolejności `join` nie usuwa równoczesnego dostępu.
- **b)** Niesynchronizowane równoczesne odczyty i zapisy tego samego obiektu powodują wyścig danych i niezdefiniowane zachowanie; atomic albo mutex zapewnia synchronizację.
- **c)** `detach` nie synchronizuje dostępu do licznika, a ponadto utrudnia bezpieczne ustalenie, kiedy wątki skończą.
- **d)** Większy typ nie usuwa wyścigu danych ani niezdefiniowanego zachowania.
