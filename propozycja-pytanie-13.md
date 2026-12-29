# Propozycja — pytanie 13 (wielowątkowość: condition_variable — utrata obudzenia)

> Draft: Codex (kontener `codex`) — treść jego; kolejność opcji ułożył Hermes, żeby poprawne odpowiedzi nie zbiegały się w jednym miejscu (29.12.2026). Do oceny Marka.

## Scenariusz

Wątek serwera czeka, aż moduł inicjalizacji ustawi flagę gotowości. Powiadomienie może nadejść, zanim wątek oczekujący rozpocznie oczekiwanie.

## Kod

```cpp
#include <atomic>
#include <condition_variable>
#include <mutex>

std::mutex m;
std::condition_variable cv;
std::atomic<bool> gotowy{false};

/// Wątek serwera czeka na sygnał gotowości.
void czekaj() {
    if (!gotowy.load()) {
        std::unique_lock<std::mutex> blokada(m);
        cv.wait(blokada);
    }
}

/// Moduł inicjalizacji zgłasza gotowość.
void ustaw_gotowosc() {
    gotowy.store(true);
    cv.notify_one();
}
```

## Pytanie

Dlaczego oczekiwanie może nie zakończyć się mimo ustawienia flagi i jak należy zapisać poprawne oczekiwanie?

## Odpowiedzi

- **a)** `condition_variable` zapamiętuje każde powiadomienie, więc problemem jest wyłącznie brak `notify_all`; należy zastąpić nim `notify_one`.
- **b)** `wait` zwalnia mutex, ale nie może go ponownie zablokować; wystarczy wywołać `lock()` po `wait`.
- **c)** `notify_one` może obudzić wątek tylko wtedy, gdy jest już w stanie oczekiwania; należy chronić flagę tym samym mutexem i użyć `while (!gotowy) cv.wait(blokada)`.
- **d)** Flaga powinna być zmienną lokalną w funkcji `czekaj`, aby wątek oczekujący miał własną kopię.

**Poprawna odpowiedź: c).**

## Uzasadnienie dla kandydata

- **a)** `condition_variable` nie przechowuje powiadomień dla przyszłego oczekującego; `notify_all` nie naprawia wyścigu między sprawdzeniem flagi a oczekiwaniem.
- **b)** `wait` ponownie przejmuje mutex przed powrotem; nie jest tu potrzebne ręczne blokowanie.
- **c)** Test flagi poza blokadą i pojedyncze `wait` pozwalają na utratę powiadomienia, a brak pętli nie obsługuje też pozornych przebudzeń. Sam `atomic` usuwa wyścig danych na fladze, ale nie rozwiązuje koordynacji z `condition_variable`; flagę należy chronić tym samym mutexem, a predykat sprawdzać w pętli, np. `cv.wait(blokada, [] { return gotowy; })`.
- **d)** Lokalna flaga nie byłaby wspólnym stanem ustawianym przez moduł inicjalizacji.
