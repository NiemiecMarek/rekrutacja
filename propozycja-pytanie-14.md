# Propozycja — pytanie 14 (wielowątkowość: deadlock dwóch mutexów)

> Draft: Codex (kontener `codex`) — treść jego; kolejność opcji ułożył Hermes, żeby poprawne odpowiedzi nie zbiegały się w jednym miejscu (29.12.2026). Do oceny Marka.

## Scenariusz

Serwer aktualizuje dwa współdzielone rejestry chronione osobnymi mutexami. Dwie ścieżki wykonania blokują oba mutexy, ale każda zaczyna od innego.

## Kod

```cpp
#include <mutex>

std::mutex m1;
std::mutex m2;

/// Jedna ścieżka blokuje najpierw pierwszy mutex.
void aktualizuj_a() {
    std::lock_guard<std::mutex> blokada1(m1);
    std::lock_guard<std::mutex> blokada2(m2);
}

/// Druga ścieżka blokuje mutexy w odwrotnej kolejności.
void aktualizuj_b() {
    std::lock_guard<std::mutex> blokada2(m2);
    std::lock_guard<std::mutex> blokada1(m1);
}
```

## Pytanie

Jaki problem może wystąpić przy równoczesnym wykonaniu obu funkcji i jak najprościej bezpiecznie zablokować oba mutexy?

## Odpowiedzi

- **a)** Może wystąpić wyścig danych; należy zamienić mutexy na `std::atomic<std::mutex>`.
- **b)** Może wystąpić zagłodzenie; należy dodać `sleep_for` między pobraniem blokad.
- **c)** Nie ma problemu, bo `lock_guard` sam wykrywa cykl i zwalnia wcześniej pobraną blokadę.
- **d)** Może wystąpić deadlock; należy objąć oba mutexy jednym `std::scoped_lock`.

**Poprawna odpowiedź: d).**

## Uzasadnienie dla kandydata

- **a)** Mutexy są narzędziem synchronizacji i nie są opakowywane jako `atomic`; problemem jest kolejność pobrania blokad.
- **b)** Opóźnienia nie gwarantują zmiany kolejności i nie usuwają cyklu oczekiwania.
- **c)** `lock_guard` zwalnia blokadę przy wyjściu z zakresu, ale nie wykrywa deadlocku i nie zwalnia jej podczas czekania na drugi mutex.
- **d)** Każdy wątek może trzymać jeden mutex i czekać na drugi, tworząc deadlock. `std::scoped_lock(m1, m2)` blokuje oba mutexy w sposób unikający takiego zakleszczenia.
