# Propozycja — pytanie 2 (kontenery)

## Scenariusz

Serwer telemetryczny odbiera od agentów porcje pomiarów. Nagłówek każdej porcji zawiera liczbę rekordów, która jest znana dopiero w czasie działania; różne porcje mogą zawierać różną liczbę rekordów, zwykle od kilkunastu do kilkudziesięciu tysięcy. Po wczytaniu porcja jest niezmienna: dekodowanie ani walidacja nie usuwają rekordów, a kolejność wejściowa ma znaczenie. Wartość `sampleId` jest unikalna w obrębie porcji, ale zapytania nie wyszukują po niej — wszystkie operacje korzystają z numeru rekordu w porcji.

Worker przetwarza porcję w pętli: 20 razy wykonuje pełny skan wszystkich rekordów, a między skanami wykonuje około 2 milionów odczytów pojedynczego rekordu pod losowo wybranym indeksem. Rekord jest mały i przechowywany bezpośrednio w kontenerze. Porcje są krótkotrwałe; po zakończeniu przetwarzania cała porcja jest zwalniana. Liczbę rekordów można wykorzystać do zarezerwowania miejsca przed wczytaniem.

```cpp
#include <cstddef>
#include <cstdint>

/// Jeden pomiar odebrany od agenta.
struct Sample {
    std::uint64_t sampleId;
    std::int64_t timestampNs;
    double value;
};

/// Kontener rekordów jest parametrem projektu — jego typ należy dobrać.
/// Poniżej Container oznacza wybrany typ kontenera, np. std::vector<Sample>.
template <typename Container>
class MeasurementBatch {
public:
    /// Zastępuje zawartość porcją count rekordów z data.
    void Load(const Sample* data, std::size_t count) {
        samples_.assign(data, data + count);
    }

    /// Zwraca liczbę rekordów w porcji.
    std::size_t Count() const {
        return samples_.size();
    }

    /// Zwraca rekord pod wskazanym indeksem.
    const Sample& At(std::size_t index) const {
        return samples_[index];
    }

    /// Wywołuje visitor kolejno dla każdego rekordu.
    template <typename Visitor>
    void Scan(Visitor visitor) const {
        for (const Sample& sample : samples_) {
            visitor(sample);
        }
    }

private:
    /// Typ kontenera pozostaje do wyboru; interfejs klasy pokazuje wzorzec użycia.
    Container samples_;
};
```

Pokazane operacje określają potrzeby klasy, a nie gotową deklarację konkretnego kontenera. `assign` i indeksowanie są tu skrótem interfejsu oczekiwanego od wybranego rozwiązania; kandydat powinien ocenić, które kontenery zapewniają wymagane zachowanie i koszt operacji. Implementacja dla kontenera bez operatora `[]` wymagałaby innej implementacji `At`, lecz nie zmieniłoby to złożoności dostępu po indeksie.

## Pytanie

Który kontener standardowej biblioteki C++ najlepiej dobrać jako `Container` do przechowywania rekordów porcji? Uzasadnij wybór, odnosząc się do odczytu po indeksie, pełnych skanów, narzutu pamięci, zmiennej liczby rekordów znanej dopiero w czasie działania oraz zachowania danych podczas przetwarzania.

## Odpowiedzi

- **a)** `std::list<Sample>`
- **b)** `std::map<std::uint64_t, Sample>`
- **c)** `std::vector<Sample>`
- **d)** `std::queue<Sample>`
- **e)** `std::array<Sample, 65536>`

**Poprawna odpowiedź: c) `std::vector<Sample>`.**

## Uzasadnienie dla kandydata

- **`std::vector` — poprawna odpowiedź.** Rekordy są kompletne przed fazą odczytu, nie ma w niej wstawek ani kasowań, a dostęp po indeksie jest wymagany i ma złożoność O(1). Ciągły układ elementów ogranicza narzut alokacji i poprawia lokalność pamięci przy wielokrotnych pełnych skanach. Liczba rekordów jest znana przed wczytaniem porcji, więc `reserve(count)` pozwala uniknąć realokacji podczas jej ładowania. Rozmiar może różnić się między porcjami bez kodowania go w typie.
- **`std::list` — odpada.** Nie zapewnia dostępu po indeksie w O(1); dojście do losowego indeksu wymaga przejścia po elementach O(n). Węzły są osobno alokowane i rozproszone w pamięci, co zwiększa narzut oraz pogarsza lokalność podczas skanów. Jej zaleta przy wstawianiu i usuwaniu elementów nie ma tu zastosowania.
- **`std::map` — odpada.** Rekordy nie wymagają wyszukiwania po kluczu ani sortowania po `sampleId`. Drzewo ma narzut węzłów i wskaźników, słabszą lokalność, a dostęp po pozycji nie jest stałoczasowy. `std::unordered_map` również nie rozwiązuje wymaganego dostępu po indeksie i wnosi narzut tablicy kubełków oraz węzłów.
- **`std::queue` — odpada.** Udostępnia dostęp do elementu z przodu i z tyłu, ale nie odczyt po arbitralnym indeksie ani iterację przez publiczny interfejs. Model FIFO nie odpowiada wielokrotnym skanom i losowym odczytom porcji.
- **`std::array<Sample, 65536>` — odpada.** `std::array` ma rozmiar zapisany w typie i nie może dopasować rozmiaru do nagłówka porcji. Tutaj liczba rekordów jest zmienna i znana dopiero w czasie działania; stała pojemność 65 536 nie jest wymaganiem ani gwarantowaną liczbą rekordów. `vector` zachowuje wymagany dostęp po indeksie i ciągły układ, a jednocześnie pozwala dobrać rozmiar do każdej porcji.

## Notatka o rozstrzygnięciu `std::array`

Wybrano drogę (a): scenariusz zmienia się ze stałych 65 536 rekordów na rozmiar podany w nagłówku i zmienny między porcjami. Dzięki temu `std::array<Sample, 65536>` nie jest równorzędną alternatywą, a pozostaje sensowną opcją dystraktora z uzasadnionym powodem odrzucenia. Pytanie wskazuje `vector` jednoznacznie ze względu na wymagany dostęp po indeksie i zmienny rozmiar znany w czasie działania.
