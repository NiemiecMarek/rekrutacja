# Propozycja — pytanie 11 (wielowątkowość: lock_guard czy ręczne lock/unlock)

> Draft Hermesa (29.12.2026), na polecenie Marka — do jego oceny. Jedno pytanie z dwiema grupami stwierdzeń (checkboxy, zaznaczanie wielokrotne), stwierdzenia z fragmentami kodu.

## Scenariusz

Serwer chroni współdzielone dane mutexem `m` i licznikiem `licznik`. Dwa wzorce użycia:

```cpp
#include <mutex>

std::mutex m;
int licznik = 0;

void przezLockGuard() {
    std::lock_guard<std::mutex> g(m);
    ++licznik;            // mutex zwolni się przy wyjściu z zakresu
}

void recznie() {
    m.lock();
    ++licznik;
    m.unlock();           // ręczne zwolnienie na końcu
}
```

## Grupa 1: Używam `std::lock_guard`, gdy:

- **a)** Mutex ma się zwolnić automatycznie z każdej ścieżki wyjścia — np. przy wczesnym `return` w środku funkcji. ← PRAWDZIWE
- **b)** Funkcja ma zwolnić mutex po połowie działania, wykonać długą operację bez blokady i zablokować go ponownie.
- **c)** Między blokowaniem a zwolnieniem może pojawić się wyjątek, a mutex musi zwolnić się sam. ← PRAWDZIWE
- **d)** Chcesz złapać mutex ręcznie i zwolnić go tylko przy określonym warunku.

## Grupa 2: Blokuję ręcznie (`m.lock()` / `m.unlock()`), gdy:

- **a)** Między `m.lock()` a `m.unlock()` może pojawić się wczesny `return` albo wyjątek.
- **b)** Funkcja zwalnia mutex po połowie, robi długą operację bez blokady i blokuje go ponownie. ← PRAWDZIWE
- **c)** Zwolnienie ma nastąpić automatycznie przy wyjściu z funkcji z dowolnej ścieżki.
- **d)** Masz pewność, że między blokowaniem a zwolnieniem nie ma wczesnego wyjścia ani wyjątku — `m.unlock()` stoi na końcu ciała funkcji. ← PRAWDZIWE

## Poprawne odpowiedzi

`std::lock_guard`: **a** i **c**. Blokowanie ręczne: **b** i **d**.

## Uzasadnienie dla kandydata

- **Grupa 1 a i c — prawdziwe.** `std::lock_guard` zwalnia mutex w destruktorze, czyli przy wyjściu z zakresu z dowolnej ścieżki: wczesny `return`, wyjątek, zwykły koniec funkcji. To domyślny wybór, gdy blokada obejmuje całą operację.
- **Grupa 1 b i d — fałszywe.** Zwolnienie w połowie funkcji i ponowne zablokowanie, albo zwolnienie tylko przy warunku, tego nie da się zrobić guardem — jego destruktor zadziała zawsze przy wyjściu z zakresu. To przypadek ręcznego `lock()`/`unlock()`.
- **Grupa 2 b i d — prawdziwe.** Ręczne sterowanie ma sens, gdy funkcja świadomie zwalnia mutex na połowie (długa operacja bez blokady) i blokuje ponownie, albo gdy kandydat ma pewność, że między `m.lock()` a `m.unlock()` nie ma wczesnego wyjścia ani wyjątku.
- **Grupa 2 a i c — fałszywe.** Wczesny `return`, wyjątek albo oczekwanie na automatyczne zwolnienie z każdej ścieżki to dokładnie przypadek `std::lock_guard` — przy ręcznym `unlock()` na końcu wyjątek lub `return` minie by po zwolnieniu mutexu albo zostawi go zablokowanym.
- **Mechanika sprawdzania:** jak przy pytaniu 10 — każda grupa osobno, komunikat o zaznaczonych zbędnych i pominiętych prawdziwych.
