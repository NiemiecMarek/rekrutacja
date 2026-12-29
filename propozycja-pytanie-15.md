# Propozycja — pytanie 15 (wielowątkowość: żywotność wątku — join czy detach)

> Draft: Codex (kontener `codex`) — treść jego; kolejność opcji ułożył Hermes, żeby poprawne odpowiedzi nie zbiegały się w jednym miejscu (29.12.2026). Do oceny Marka.

## Scenariusz

Aplikacja serwera uruchamia wątek, który przetwarza kolejkę należącą do obiektu sesji. Właściciel sesji może zakończyć działanie, zanim wątek przetwarzający skończy.

## Kod

```cpp
#include <thread>
#include <vector>

/// Uruchamia pracę na kolejce należącej do sesji.
void uruchom() {
    std::vector<int> kolejka{1, 2, 3};
    std::thread roboczy([&kolejka] {
        for (int wartosc : kolejka) {
            (void)wartosc;
        }
    });
    roboczy.detach();
}

int main() {
    uruchom();
}
```

## Pytanie

Jakie zagrożenie powoduje tu `detach` i jak zmienić kod, by zapewnić poprawną żywotność danych oraz zakończenie pracy?

## Odpowiedzi

- **a)** `detach` kopiuje referencję do `kolejka`, więc dane pozostają żywe; wystarczy zwiększyć rozmiar wektora.
- **b)** Odłączony wątek może używać `kolejka` po wyjściu z `uruchom`; należy użyć `join` przed końcem zakresu, ewentualnie przekazać wątkowi dane o odpowiedniej własności.
- **c)** Wątek zawsze kończy się przed funkcją, która go uruchomiła; problemem jest wyłącznie brak `return 0`.
- **d)** Należy wywołać `join` po `detach`, co ponownie dołączy wątek.

**Poprawna odpowiedź: b).**

## Uzasadnienie dla kandydata

- **a)** Referencja nie kopiuje obiektu ani nie zarządza jego życiem; większy wektor nie rozwiązuje problemu.
- **b)** Referencja przechwycona przez `[&kolejka]` nie przedłuża życia wektora. `join` czeka na koniec wątku, więc lokalny wektor istnieje przez cały czas jego użycia; alternatywnie trzeba przekazać dane z właściwą własnością.
- **c)** Odłączony wątek działa niezależnie i może skończyć się później; zakończenie funkcji nie czeka na niego.
- **d)** Po `detach` obiekt `std::thread` nie jest już dołączalny; wywołanie `join` na nim jest niepoprawne.
