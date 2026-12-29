# Propozycja — pytanie 9 (wielowątkowość: deadlock jednym mutexem)

> Draft Hermesa (29.12.2026), na polecenie Marka — do jego oceny.

## Scenariusz

Serwer chroni współdzielone dane jednym mutexem. Fragment kodu:

```cpp
#include <mutex>

std::mutex m;

/// Aktualizuje statystyki — w środku blokuje m.
void updateStats();

void handleRequest() {
    std::lock_guard<std::mutex> lock(m);
    updateStats();
}
```

## Pytanie

Czy da się zrobić deadlock za pomocą jednego mutexu?

## Odpowiedzi

- **a)** Nie — do deadlocka potrzebne są co najmniej dwa mutexy blokowane w odwrotnej kolejności przez dwa wątki.
- **b)** Tak — zawsze, gdy jeden wątek trzyma mutex, a drugi na niego czeka.
- **c)** Tak — gdy ten sam wątek próbuje zablokować ten sam `std::mutex` po raz drugi bez zwolnienia w środku (`std::mutex` nie jest rekurencyjny).
- **d)** Tak — zawsze, gdy dwa wątki blokują jeden mutex w tym samym czasie.

**Poprawna odpowiedź: c).**

## Uzasadnienie dla kandydata

- **c) — poprawna odpowiedź.** `std::mutex` nie jest rekurencyjny: ponowne zablokowanie tego samego mutexu przez wątek, który go już trzyma, to według standardu niezdefiniowane zachowanie, a w praktyce zwykle deadlock — wątek czeka na zwolnienie mutexu, który sam trzyma. W kodzie: `handleRequest` blokuje `m`, a wołane w środku `updateStats` próbuje zablokować `m` ponownie.
- **a) — odpada.** Do deadlocka nie potrzebne są dwa mutexy — jeden wystarczy, jeśli ten sam wątek zablokuje go dwa razy. Dwa mutexy w odwrotnej kolejności to przypadek klasyczny, ale nie jedyny.
- **b) — odpada.** To normalne blokowanie, nie deadlock: drugi wątek czeka, ale pierwszy czy zwolni mutex, więc czeka tylko chwilę. Deadlock wymaga czekania w kole.
- **d) — odpada.** Wykluczanie wzajemne to właśnie zadanie mutexu — dwa wątki blokujące ten sam mutex po kolei działają normalnie.
