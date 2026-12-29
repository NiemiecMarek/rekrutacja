# Propozycja — pytanie 3 (kontenery: bufor o stałym rozmiarze)

## Scenariusz

Component nadawczy czyta plik źródłowy w stałych chunkach i wysyła dane po sieci z prędkością pakietów zdefiniowaną w projekcie jako optymalna. Rozmiar chunka jest stały i znany w czasie kompilacji — projekt definiuje go raz, a w czasie działania się nie zmienia. Każdy chunk jest wczytywany do bufora, wysyłany, a ten sam bufor jest używany ponownie przy kolejnym chunku. Prędkość wysyłania jest stała i wyznaczona przez projekt, więc bufor nie powinien zaskakiwać alokacją ani realokacją na gorącej ścieżce wysyłki.

```cpp
#include <cstddef>

/// Stały rozmiar chunka pliku w bajtach, zdefiniowany przez projekt.
inline constexpr std::size_t kChunkSize = 16 * 1024;
```

## Pytanie

Który kontener najlepiej dobrać do przechowywania pojedynczego, stałowiekiego (16 KB) chunka pliku?

## Odpowiedzi

- **a)** zwykła tablica C: `std::uint8_t buffer[16 * 1024];`
- **b)** `std::array<std::uint8_t, 16 * 1024>`
- **c)** `std::vector<std::uint8_t>`
- **d)** `std::unique_ptr<std::uint8_t[]>` — tablica przydzielana w czasie działania

**Poprawna odpowiedź: b) `std::array<std::uint8_t, 16 * 1024>`.**

## Uzasadnienie dla kandydata

- **`std::array<std::uint8_t, 16 * 1024>` — poprawna odpowiedź.** Rozmiar jest znany w czasie kompilacji, więc kontener o stałym rozmiarze pasuje idealnie. Układ w pamięci jest identyczny jak zwykłej tablicy C (zerowy narzut — to agregat), ale typ niesie swój rozmiar (`size()`, `begin()`/`end()`), integruje się z biblioteką standardową (algorytmy, `range-for`, konwersja na `std::span`) i opcjonalnie oferuje `at()` z kontrolą granic. Brak alokacji na stercie — bufor może leżeć na stosie, w strukturze lub w pamięci statycznej, przewidywalny na gorącej ścieżce wysyłki.
- **zwykła tablica C — odpada.** Wydajnościowo równoważna, ale typ nie niesie informacji o rozmiarze (rozpada się na wskaźnik przy przekazaniu), nie ma `size()` ani `begin()`/`end()`, nie integruje się z algorytmami i kontenerami biblioteki standardowej, a kontrolę granic trzeba pisać ręcznie. We współczesnym C++ `std::array` jest kontenerowym odpowiednikiem tej tablicy.
- **`std::vector<std::uint8_t>` — odpada.** To kontener dla rozmiaru zmiennego w czasie działania. Tutaj rozmiar jest stałą kompilacji, więc płacimy niepotrzebnie za alokację na stercie, maszynerię pojemności i możliwość realokacji — przy każdym chunku, na gorącej ścieżce wysyłki. `reserve()` nie zmienia faktu, że płacimy za rozmiar dynamiczny, którego nie potrzebujemy.
- **`std::unique_ptr<std::uint8_t[]>` — odpada.** Tablica na stercie z rozmiarem znanym dopiero w czasie działania — te same problemy co `vector`, plus ręczne podanie rozmiaru przy alokacji. Bufor jest używany ponownie, więc alokacja na stercie nic nie zyskuje.