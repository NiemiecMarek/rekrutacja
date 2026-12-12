/**
 * Kategoria „Kontenery” — struktury danych (rewizja 12.12.2026).
 *
 * UWAGA: to NIE są kontenery Dockera. Kategoria sprawdza dobór struktury
 * danych (vector, list, deque, map, unordered_map, set, unordered_set,
 * priority_queue…) do scenariusza — i uzasadnienie wyboru kosztem operacji:
 * jak szybko dodawać, jak szybko usuwać, czy i jak często wyszukiwać.
 * Wzorzec zadania (przykład Marka): serwer monitoruje połączenia sieciowe;
 * obiekty klasy `Connection` (getStatus, getLastActivity) dodajemy do
 * kontenera, zamykamy po 30 s bezczynności lub przy statusie ERROR —
 * kandydat wskazuje rodzaj kontenera i tłumaczy dlaczego (mapa? set? lista?
 * wektor?), opierając się na koszcie i częstotliwości każdej operacji.
 *
 * Archetypy: scenario-choice, sequence-choice, membership-choice,
 * complexity, pitfall-fix — 5 archetypów × 3 poziomy = 15 wariantów.
 * Treść ręcznie pisana per wariant (jak w threads.ts); generator losuje
 * wariant i parametry (domena, liczby). Odpowiedzi single — sprawdzalne
 * kliencko, zero backendu.
 */

import { pick } from "./rng";
import type { TaskVariant } from "./variant";
import { opt } from "./variant";

// ---------------------------------------------------------------------------
// Archetype: scenario-choice — „wybierz kontener dla scenariusza”
// ---------------------------------------------------------------------------

/** Flavour domeny dla zadania o menedżerze połączeń (wzorzec Marka). */
const CONN_DOMAINS = [
  {
    thingPl: "aktywne połączenia klientów",
    thingEn: "active client connections",
    cls: "Connection",
    idPl: "id klienta",
    idEn: "client id",
    perPl: "przy każdym pakiecie",
    perEn: "for every incoming packet",
  },
  {
    thingPl: "aktywnych klientów WebSocket",
    thingEn: "active WebSocket clients",
    cls: "WsClient",
    idPl: "id połączenia",
    idEn: "connection id",
    perPl: "przy każdej wiadomości",
    perEn: "for every message",
  },
  {
    thingPl: "aktywne sesje graczy",
    thingEn: "active player sessions",
    cls: "GameSession",
    idPl: "id gracza",
    idEn: "player id",
    perPl: "przy każdym ruchu gracza",
    perEn: "for every player move",
  },
] as const;

const connectionsJunior: TaskVariant = {
  id: "containers.scenario.connections.junior",
  archetype: "scenario-choice",
  domain: "connections",
  level: "junior",
  constraint: "lookup-dominant",
  paramSpace: 3, // domena ∈ {TCP, WebSocket, gry}
  build: (rng) => {
    const d = pick(rng, CONN_DOMAINS);
    return {
      archetype: "scenario-choice",
      domain: "connections",
      level: "junior",
      constraint: "lookup-dominant",
      question: {
        pl:
          "Serwer utrzymuje " + d.thingPl + ". Każdy obiekt to instancja klasy `" + d.cls + "`\n" +
          "z metodami `getStatus()` i `getLastActivity()`. Serwer wykonuje na kontenerze:\n\n" +
          "- `add(id, obj)` — dodanie nowego obiektu: ok. 100 razy na sekundę,\n" +
          "- `find(id)` — wyszukiwanie po " + d.idPl + ": ok. 5000 razy na sekundę, " + d.perPl + ",\n" +
          "- `close(id)` — zamknięcie obiektu: rzadko (status ERROR albo 30 s bez aktywności),\n" +
          "- `sweep()` — raz na sekundę pełne przejście kontenera i zamknięcie bezczynnych.\n\n" +
          "Identyfikatory są unikalne, kolejność przechowywania nie ma znaczenia.\n" +
          "Który kontener jest najlepszy?",
        en:
          "A server keeps " + d.thingEn + ". Each object is an instance of class `" + d.cls + "`\n" +
          "with methods `getStatus()` and `getLastActivity()`. The server performs these operations on the container:\n\n" +
          "- `add(id, obj)` — adding a new object: about 100 times per second,\n" +
          "- `find(id)` — lookup by " + d.idEn + ": about 5000 times per second, " + d.perEn + ",\n" +
          "- `close(id)` — closing an object: rarely (ERROR status or 30 s of inactivity),\n" +
          "- `sweep()` — once per second, a full pass over the container closing idle objects.\n\n" +
          "Identifiers are unique and storage order does not matter.\n" +
          "Which container is the best choice?",
      },
      code: [
        "class " + d.cls + " {",
        "public:",
        "  Status    getStatus();",
        "  Timestamp getLastActivity();",
        "};",
        "",
        "// operations on the container:",
        "//   add(id, obj)   find(id)   close(id)   sweep()",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica dynamiczna: szybkie dodawanie na koniec i dostęp po indeksie, ale `find(id)` i `close(id)` muszą przejrzeć cały kontener (O(n))",
            "`vector` — dynamic array: fast append and indexed access, but `find(id)` and `close(id)` must scan the whole container (O(n))",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: O(1) usunięcie mając iterator, ale wyszukiwanie po id nadal jest przeglądaniem (O(n))",
            "`list` — doubly-linked list: O(1) removal given an iterator, but lookup by id is still a scan (O(n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość z porządkiem: O(log n) wyszukiwanie, wstawienie i usunięcie po kluczu, plus iterator posortowany, którego tu nie potrzebujemy",
            "`map` — ordered key→value tree: O(log n) lookup, insert and erase by key, plus a sorted iterator we do not need here",
          ),
          opt(
            "umap",
            "`unordered_map` — tablica haszująca: O(1) średnio wyszukiwanie, wstawienie i usunięcie po kluczu; brak porządku",
            "`unordered_map` — hash table: O(1) on average for lookup, insert and erase by key; no order",
          ),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Gotową operacją jest `find(id)` — 5000 razy na sekundę — plus częste dodawanie i rzadkie usuwanie po kluczu. " +
          "Tablica haszująca robi wszystkie trzy operacje w O(1) średnio. W `vector` i `list` każde wyszukiwanie to pełny przegląd " +
          "(5000 × n operacji na sekundę). `map` jest poprawny, ale O(log n) — płaci się za utrzymanie porządku, " +
          "którego nikt nie używa. `sweep()` raz na sekundę i tak odwiedza wszystkie elementy, więc porządek nie przyspiesza tej operacji. " +
          "(Gdyby zamiast pełnego przejścia trzeba było wydajnie znajdować NAJSTARSZY obiekt, odpowiedź zmieniłaby się — " +
          "o znaczeniu porządku w zadaniach pośrednich.)",
        en:
          "The hot operation is `find(id)` — 5000 times per second — plus frequent adds and rare keyed erases. " +
          "A hash table does all three operations in O(1) on average. In `vector` and `list` every lookup is a full scan " +
          "(5000 × n operations per second). `map` is correct but O(log n) — you pay for maintaining an order nobody uses. " +
          "`sweep()` visits every element once per second anyway, so order does not speed that up. " +
          "(If instead of a full pass you had to efficiently find the OLDEST object, the answer would change — " +
          "order matters in the mid-level tasks.)",
      },
    };
  },
};

const schedulerMid: TaskVariant = {
  id: "containers.scenario.scheduler.mid",
  archetype: "scenario-choice",
  domain: "scheduler",
  level: "mid",
  constraint: "min-plus-key-lookup",
  paramSpace: 2, // domena ∈ {sesje sieciowe, zadania druku}
  build: (rng) => {
    const net = rng() < 0.5;
    const thingPl = net ? "zaplanowane rozłączenie sesji" : "zaplanowane zadanie druku";
    const thingEn = net ? "a scheduled session disconnect" : "a scheduled print job";
    const idPl = net ? "id sesji" : "id zadania";
    const idEn = net ? "session id" : "job id";
    return {
      archetype: "scenario-choice",
      domain: "scheduler",
      level: "mid",
      constraint: "min-plus-key-lookup",
      question: {
        pl:
          "Scheduler rozłączeń: każdy obiekt to " + thingPl + " z `id` i `deadlinem`. " +
          "Kontener przechowuje te obiekty, a scheduler wykonuje:\n\n" +
          "- `schedule(id, deadline)` — zaplanowanie nowego: często,\n" +
          "- `next()` — sprawdzenie, które zadanie ma najbliższy deadline: 100 razy na sekundę,\n" +
          "- `cancel(id)` — anulowanie po " + idPl + " (klient/proces wrócił): często.\n\n" +
          "Który kontener jest najlepszy?",
        en:
          "A disconnect scheduler: each object is " + thingEn + " with an `id` and a `deadline`. " +
          "The container holds these objects and the scheduler performs:\n\n" +
          "- `schedule(id, deadline)` — planning a new one: often,\n" +
          "- `next()` — checking which task has the nearest deadline: 100 times per second,\n" +
          "- `cancel(id)` — cancelling by " + idEn + " (client/process came back): often.\n\n" +
          "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: `next()` wymaga przeglądu wszystkich deadline'ów (O(n)), 100 razy na sekundę",
            "`vector` — array: `next()` requires scanning all deadlines (O(n)), 100 times per second",
          ),
          opt(
            "map",
            "`map` — drzewo uporządkowane po deadline: najbliższy to `begin()` (O(1)), `cancel(id)` to O(log n)",
            "`map` — tree ordered by deadline: the nearest is `begin()` (O(1)), `cancel(id)` is O(log n)",
          ),
          opt(
            "umap",
            "`unordered_map` — tablica haszująca: O(1) po kluczu, ale brak porządku — `next()` degraduje się do przeglądu",
            "`unordered_map` — hash table: O(1) by key, but no order — `next()` degenerates to a scan",
          ),
          opt(
            "pq",
            "`priority_queue` — kopiec: O(log n) wstawianie i minimum „za darmo”, ale brak wyszukiwania po id — `cancel(id)` stałby się przeglądaniem",
            "`priority_queue` — heap: O(log n) insert and the minimum for free, but no lookup by id — `cancel(id)` would become a scan",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "Dwie gorące operacje ciągną w różne strony: „najbliższy deadline” potrzebuje PORZĄDKU — w `map` to `begin()`, O(1); " +
          "„anuluj po id” potrzebuje wyszukiwania po kluczu — w `map` to O(log n). Tylko `map` daje obie naraz. " +
          "`priority_queue` radzi sobie z minimum, ale nie ma wyszukiwania po id; `vector` przegląda wszystko setki razy na sekundę; " +
          "`unordered_map` nie ma porządku w ogóle. (Wariant z kopcem i „leniwym” usuwaniem istnieje, ale przy częstych anulowaniach " +
          "uporządkowana mapa jest odpowiedzią czystszą i przewidywalną.)",
        en:
          "Two hot operations pull in different directions: “nearest deadline” needs ORDER — in `map` that is `begin()`, O(1); " +
          "“cancel by id” needs a keyed lookup — O(log n) in `map`. Only `map` gives both. " +
          "`priority_queue` handles the minimum but has no lookup by id; `vector` scans everything hundreds of times per second; " +
          "`unordered_map` has no order at all. (A heap with lazy deletion exists as a variant, but with frequent cancels " +
          "the ordered map is the cleaner and more predictable answer.)",
      },
    };
  },
};

const realtimeSenior: TaskVariant = {
  id: "containers.scenario.realtime.senior",
  archetype: "scenario-choice",
  domain: "realtime",
  level: "senior",
  constraint: "worst-case-bound",
  paramSpace: 2, // domena ∈ {system tradingowy, sterownik przemysłowy}
  build: (rng) => {
    const trading = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "realtime",
      level: "senior",
      constraint: "worst-case-bound",
      question: {
        pl: trading
          ? "System tradingowy przechowuje zlecenia po `id klienta`; `find(id)` i `cancel(id)` wykonują się tysiące razy na sekundę. " +
            "Wymóg twardy: KAŻDA operacja musi zmieścić się w gwarantowanym czasie — jeden 10-milisekundowy skok opóźnienia kosztuje zlecenia. " +
            "Przypadek średni nie wystarcza; analizuje się i gwarantuje PRZYPADEK NAJGORSZY. Porządek zapisu nie ma znaczenia. " +
            "Który kontener spełnia wymóg?"
          : "Sterownik przemysłowy przechowuje stany czujników po `id`; odczyty i usuwanie wykonują się tysiące razy na sekundę. " +
            "Wymóg twardy: KAŻDA operacja musi zmieścić się w gwarantowanym czasie — jeden 10-milisekundowy skok opóźnienia psuje próbkowanie. " +
            "Przypadek średni nie wystarcza; analizuje się i gwarantuje PRZYPADEK NAJGORSZY. Porządek zapisu nie ma znaczenia. " +
            "Który kontener spełnia wymóg?",
        en: trading
          ? "A trading system stores orders by `client id`; `find(id)` and `cancel(id)` run thousands of times per second. " +
            "Hard requirement: EVERY operation must fit a guaranteed time — a single 10-millisecond spike costs orders. " +
            "The average case is not enough; the WORST CASE is analyzed and guaranteed. Storage order does not matter. " +
            "Which container meets the requirement?"
          : "An industrial controller stores sensor states by `id`; reads and erases run thousands of times per second. " +
            "Hard requirement: EVERY operation must fit a guaranteed time — a single 10-millisecond spike breaks sampling. " +
            "The average case is not enough; the WORST CASE is analyzed and guaranteed. Storage order does not matter. " +
            "Which container meets the requirement?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — O(1) średnio, ale przy kolizjach i degeneracji wyszukiwanie to O(n): brak gwarancji przypadku najgorszego",
            "`unordered_map` — O(1) on average, but with collisions and degeneration a lookup is O(n): no worst-case guarantee",
          ),
          opt(
            "map",
            "`map` — drzewo zrównoważone: każda operacja to O(log n) w NAJGORSZYM przypadku — twarda, analizowalna granica",
            "`map` — balanced tree: every operation is O(log n) in the WORST case — a hard, analyzable bound",
          ),
          opt(
            "vector",
            "`vector` — dostęp po indeksie O(1), ale wyszukiwanie po id to przeglądanie O(n)",
            "`vector` — indexed access O(1), but lookup by id is a scan O(n)",
          ),
          opt(
            "list",
            "`list` — O(1) usunięcie mając iterator, ale wyszukiwanie po id to przeglądanie O(n)",
            "`list` — O(1) removal given an iterator, but lookup by id is a scan O(n)",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "Wymagana jest GWARANTOWANA granica przypadku najgorszego, nie średnia. `unordered_map` bywa szybszy średnio (O(1)), " +
          "ale zła funkcja haszująca lub burza kolizji degraduje wyszukiwanie do O(n) — skok niedopuszczalny w systemach twardych. " +
          "`map` (drzewo zrównoważone) daje O(log n) dla KAŻDEJ operacji, zawsze — taka granica trafia do analizy w systemach czasu rzeczywistego. " +
          "(Gdyby ważła tylko średnia, przy kontrolowanych kluczach i `reserve()` `unordered_map` często wygrywa — " +
          "ale nie daje gwarancji, a o gwarancję tu właśnie chodzi.)",
        en:
          "The requirement is a guaranteed worst-case bound, not an average. `unordered_map` can be faster on average (O(1)), " +
          "but a bad hash function or a collision storm degrades lookups to O(n) — a spike unacceptable in hard real-time systems. " +
          "`map` (balanced tree) gives O(log n) for EVERY operation, always — that is the bound that goes into real-time analysis. " +
          "(If only the average mattered, a reserved `unordered_map` with controlled keys often wins — " +
          "but it gives no guarantee, and a guarantee is exactly what is asked here.)",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Archetype: sequence-choice — kontenery sekwencyjne (vector, deque, list)
// ---------------------------------------------------------------------------

const undoJunior: TaskVariant = {
  id: "containers.seq.undo.junior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "junior",
  constraint: "lifo-one-end",
  paramSpace: 2, // domena ∈ {editor tekstu, historia przeglądarki}
  build: (rng) => {
    const editor = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "junior",
      constraint: "lifo-one-end",
      question: {
        pl: editor
          ? "Edytor tekstu trzyma historię cofania: każda akcja dokłada stan na KONIEC, `Ctrl+Z` zabiera ostatni. " +
            "Operacje wykonują się tylko na jednym końcu; sporadycznie program odczytuje stan numer k od końca (podgląd); " +
            "liczy się zwarta pamięć (setki tysięcy stanów). Który kontener?"
          : "Przeglądarka trzyma historię nawigacji: każda strona dokłada się na KONIEC, przycisk „wstecz” zabiera ostatnią. " +
            "Operacje wykonują się tylko na jednym końcu; sporadycznie program odczytuje wpis numer k od końca (podgląd); " +
            "liczy się zwarta pamięć (setki tysięcy wpisów). Który kontener?",
        en: editor
          ? "A text editor keeps undo history: every action appends a state at the END, `Ctrl+Z` pops the last one. " +
            "Operations happen at one end only; occasionally the program reads state number k from the end (a preview); " +
            "compact memory matters (hundreds of thousands of states). Which container?"
          : "A browser keeps navigation history: every page appends at the END, the back button pops the last one. " +
            "Operations happen at one end only; occasionally the program reads entry number k from the end (a preview); " +
            "compact memory matters (hundreds of thousands of entries). Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica dynamiczna: O(1) push/pop na końcu, O(1) dostęp po indeksie, zwarta pamięć",
            "`vector` — dynamic array: O(1) push/pop at the end, O(1) indexed access, compact memory",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: O(1) push/pop na końcu, ale każdy element płaci dwa wskaźniki i nie ma dostępu po indeksie",
            "`list` — doubly-linked list: O(1) push/pop at the end, but every element pays two pointers and there is no indexed access",
          ),
          opt(
            "deque",
            "`deque` — kolejka dwustronna: O(1) na obu końcach, ale bez taniego dostępu po indeksie",
            "`deque` — double-ended queue: O(1) at both ends, but no cheap indexed access",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: nadmiarowe — nie ma tu żadnych kluczy",
            "`map` — key→value tree: overkill — there are no keys here",
          ),
        ],
        correctId: "vector",
      },
      explanation: {
        pl:
          "LIFO na jednym końcu + sporadyczny dostęp po indeksie + zwarta pamięć → `vector`. " +
          "`list` też robi O(1) push/pop, ale każdy element niesie wskaźniki (pamięć), a podgląd po numerze byłby O(n). " +
          "`deque` służy, gdy potrzebne są OBIE końce; `map` rozwiązuje problem (klucze), którego tu nie ma.",
        en:
          "LIFO at one end + occasional indexed access + compact memory → `vector`. " +
          "`list` also does O(1) push/pop, but every element carries pointers (memory) and a preview by number would be O(n). " +
          "`deque` serves when BOTH ends are needed; `map` solves a problem (keys) that does not exist here.",
      },
    };
  },
};

const taskQueueMid: TaskVariant = {
  id: "containers.seq.queue.mid",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "mid",
  constraint: "both-ends-plus-index",
  paramSpace: 2, // domena ∈ {kolejka druku, farma renderująca}
  build: (rng) => {
    const print = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "mid",
      constraint: "both-ends-plus-index",
      question: {
        pl: print
          ? "Kolejka druku: zadania dopisywane są na KONIEC, pobierane z POCZĄTKU (ściśle FIFO); " +
            "sporadycznie pilne zadanie wstawia się na sam POCZĄTEK; interfejs pokazuje postęp zadania, " +
            "więc czasu w czasie odczytuje zadanie numer k — dostęp po pozycji jest przydatny. Który kontener?"
          : "Farma renderująca: ujęcia dopisywane są na KONIEC, pobierane z POCZĄTKU (ściśle FIFO); " +
            "sporadycznie pilne ujęcie wstawia się na sam POCZĄTEK; dashboard pokazuje postęp, " +
            "więc czasu w czasie odczytuje ujęcie numer k — dostęp po pozycji jest przydatny. Który kontener?",
        en: print
          ? "A print queue: jobs are appended at the END and taken from the FRONT (strictly FIFO); " +
            "occasionally an urgent job is inserted at the very FRONT; the UI shows job progress, " +
            "so from time to time it reads job number k — indexed access is useful. Which container?"
          : "A render farm: shots are appended at the END and taken from the FRONT (strictly FIFO); " +
            "occasionally an urgent shot is inserted at the very FRONT; a dashboard shows progress, " +
            "so from time to time it reads shot number k — indexed access is useful. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: operacje na POCZĄTKU przesuwają całą tablicę (O(n))",
            "`vector` — array: operations at the FRONT shift the whole array (O(n))",
          ),
          opt(
            "deque",
            "`deque` — kolejka dwustronna: O(1) na obu końcach ORAZ dostęp po pozycji",
            "`deque` — double-ended queue: O(1) at both ends AND indexed access",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: O(1) na obu końcach, ale bez dostępu po pozycji",
            "`list` — doubly-linked list: O(1) at both ends, but no positional access",
          ),
          opt(
            "pq",
            "`priority_queue` — kopiec: przestawia zadania wg priorytetu, a tu kolejność to ścisłe FIFO",
            "`priority_queue` — heap: reorders jobs by priority, but here the order is strict FIFO",
          ),
        ],
        correctId: "deque",
      },
      explanation: {
        pl:
          "Oba końce gorące + czasowy dostęp po pozycji → `deque`: O(1) `push_back`/`push_front`/`pop_front` i indeksowanie. " +
          "`vector` przesuwa wszystko przy operacjach na początku; `list` nie ma dostępu po pozycji (pasek postępu degradowałby się do O(n)); " +
          "`priority_queue` przestawia zadania — to inna semantyka niż „pilne = wstaw ręcznie na początek”.",
        en:
          "Both ends hot + occasional positional access → `deque`: O(1) `push_back`/`push_front`/`pop_front` and indexing. " +
          "`vector` shifts everything on front operations; `list` has no positional access (a progress bar would degrade to O(n)); " +
          "`priority_queue` reorders — different semantics than “urgent = insert at the front manually”.",
      },
    };
  },
};

const mergeSenior: TaskVariant = {
  id: "containers.seq.merge.senior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "senior",
  constraint: "splice-and-stable-pointers",
  paramSpace: 2, // domena ∈ {logi zmian, playlisty}
  build: (rng) => {
    const logs = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "senior",
      constraint: "splice-and-stable-pointers",
      question: {
        pl: logs
          ? "Dwa duże kontenery trzymają logi zmian, każdy posortowany w czasie. Co release trzeba je scalić W JEDEN kontener z zachowaniem kolejności; " +
            "często wstawia się też poprawki w ŚRODEK wyniku (mamy iteratory do miejsc wstawienia); " +
            "brak dostępu po indeksie; inne wątki trzymają WSKAŹNIKI do elementów podczas scalania — nie mogą zwisnąć. Który kontener?"
          : "Dwa duże kontenery trzymają playlisty, każda posortowana wg kolejności utworów. Co wieczór trzeba je scalić W JEDEN kontener z zachowaniem kolejności; " +
            "często wstawia się też utwory w ŚRODEK wyniku (mamy iteratory do miejsc wstawienia); " +
            "brak dostępu po indeksie; inne wątki trzymają WSKAŹNIKI do elementów podczas scalania — nie mogą zwisnąć. Który kontener?",
        en: logs
          ? "Two large containers hold changelogs, each sorted by time. Every release they must be merged INTO ONE container preserving order; " +
            "fixes are also frequently inserted in the MIDDLE of the result (we hold iterators to the insertion points); " +
            "no indexed access; other threads hold POINTERS into the container during the merge — they must not dangle. Which container?"
          : "Two large containers hold playlists, each sorted by track order. Every evening they must be merged INTO ONE container preserving order; " +
            "tracks are also frequently inserted in the MIDDLE of the result (we hold iterators to the insertion points); " +
            "no indexed access; other threads hold POINTERS into the container during the merge — they must not dangle. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: scalanie = kopiowanie wszystkich elementów, wstawienie w środek O(n), realokacja unieważnia wszystkie wskaźniki",
            "`vector` — array: merging = copying every element, middle insert O(n), reallocation invalidates all pointers",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: `splice` przenosi całe fragmenty węzłów bez kopiowania, wstawienie w środek mając iterator O(1), iteratory i wskaźniki zostają ważne",
            "`list` — doubly-linked list: `splice` moves whole node ranges without copying, middle insert with an iterator O(1), iterators and pointers stay valid",
          ),
          opt(
            "deque",
            "`deque` — kontenery blokowe: wstawienie w środek O(n), brak trwałych wskaźników do elementów",
            "`deque` — chunked containers: middle insert O(n), no stable pointers to elements",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: narzuca porządek kluczowy, którego nie potrzebujemy, i odrzuca duplikaty",
            "`map` — key→value tree: imposes a key order we do not need and rejects duplicates",
          ),
        ],
        correctId: "list",
      },
      explanation: {
        pl:
          "Klasyczny przypadek `list`: przechowywanie węzłowe oznacza, że wstawienie w znane miejsce to O(1), " +
          "`splice` PRZENOSI węzły zamiast kopiować elementów, a iteratory i wskaźniki zostają ważne podczas scalania " +
          "(inne wątki mogą pracować dalej). `vector` przy scalaniu kopiuje wszystko, a realokacja urywa wskaźniki; " +
          "`deque` ma ten sam problem ze wstawianiem w środek; `map` wprowadza ograniczenie (unikalne klucze), którego dane nie mają.",
        en:
          "The classic `list` use case: node-based storage means inserting at a known position is O(1), " +
          "`splice` MOVES nodes instead of copying elements, and iterators/pointers stay valid during the merge " +
          "(other threads can keep working). `vector` copies everything when merging and reallocation breaks pointers; " +
          "`deque` has the same middle-insert problem; `map` introduces a constraint (unique keys) the data does not have.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Archetype: membership-choice — set / unordered_set / multiset
// ---------------------------------------------------------------------------

const seenIdsJunior: TaskVariant = {
  id: "containers.set.seen.junior",
  archetype: "membership-choice",
  domain: "membership",
  level: "junior",
  constraint: "membership-only",
  paramSpace: 2, // domena ∈ {unikalni odwiedzający, deduplikacja logów}
  build: (rng) => {
    const visitors = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "junior",
      constraint: "membership-only",
      question: {
        pl: visitors
          ? "Serwis analityczny przetwarza miliony zdarzeń dziennie. Dla każdego zdarzenia trzeba odpowiedzieć: " +
            "„czy widzieliśmy już ten `id` odwiedzającego?” — jeśli tak, zdarzenie pada jako duplikat. " +
            "Sprawdzenie przynależności to JEDYNA gorąca operacja (miliony razy dziennie); porządek nie ma znaczenia; " +
            "nie przechowujemy żadnych wartości — tylko same id. Który kontener?"
          : "System logów filtruje miliony zdarzeń dziennie. Dla każdego trzeba odpowiedzieć: " +
            "„czy ten `id` zdarzenia był już widziany?” — jeśli tak, duplikat pada. " +
            "Sprawdzenie przynależności to JEDYNA gorąca operacja (miliony razy dziennie); porządek nie ma znaczenia; " +
            "nie przechowujemy żadnych wartości — tylko same id. Który kontener?",
        en: visitors
          ? "An analytics service processes millions of events per day. For each event it must answer: " +
            "“have we already seen this visitor `id`?” — if yes, the event is dropped as a duplicate. " +
            "The membership test is the ONLY hot operation (millions of times per day); order does not matter; " +
            "no values are stored — only the ids themselves. Which container?"
          : "A log system filters millions of events per day. For each one it must answer: " +
            "“has this event `id` been seen before?” — if yes, the duplicate is dropped. " +
            "The membership test is the ONLY hot operation (millions of times per day); order does not matter; " +
            "no values are stored — only the ids themselves. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — drzewo uporządkowane: O(log n) przynależność, iterator posortowany, którego tu nie potrzebujemy",
            "`set` — ordered tree: O(log n) membership, a sorted iterator we do not need here",
          ),
          opt(
            "uset",
            "`unordered_set` — zbiór haszujący: O(1) średnio sprawdzenie przynależności",
            "`unordered_set` — hash set: O(1) on average for membership",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde sprawdzenie to przeglądanie O(n)",
            "`vector` — array: every check is a scan O(n)",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: trzyma wartość, której nikt nie czyta, i działa O(log n) zamiast O(1)",
            "`map` — key→value tree: stores a value nobody reads and runs O(log n) instead of O(1)",
          ),
        ],
        correctId: "uset",
      },
      explanation: {
        pl:
          "Jedyna gorąca operacja to „czy element jest?” — bez porządku i bez wartości → zbiór haszujący, O(1) średnio. " +
          "`set` jest poprawny, ale O(log n) na sprawdzenie; `vector` degraduje się do pełnego przeglądu; " +
          "`map` płaci za wartość, której nikt nie odczyta.",
        en:
          "The only hot operation is “is the element here?” — no order, no values → hash set, O(1) on average. " +
          "`set` is correct but O(log n) per check; `vector` degrades to a full scan; " +
          "`map` pays for a value nobody reads.",
      },
    };
  },
};

const sortedTagsMid: TaskVariant = {
  id: "containers.set.tags.mid",
  archetype: "membership-choice",
  domain: "membership",
  level: "mid",
  constraint: "unique-plus-sorted",
  paramSpace: 2, // domena ∈ {tagi artykułów, gatunki playlist}
  build: (rng) => {
    const tags = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "mid",
      constraint: "unique-plus-sorted",
      question: {
        pl: tags
          ? "System publikacji przechowuje tagi artykułów: UNIKALNE, dodawane często, sprawdzane pod kątem przynależności często " +
            "(„czy ten artykuł ma już ten tag?”) i wyświetlane na stronie POSORTOWANE alfabetycznie. " +
            "Kilkaset tagów na artykuł; duplikaty niedopuszczalne. Który kontener?"
          : "Odtwarzacz przechowuje gatunki playlist: UNIKALNE, dodawane często, sprawdzane pod kątem przynależności często " +
            "(„czy ta playlista ma już ten gatunek?”) i wyświetlane w menu POSORTOWANE alfabetycznie. " +
            "Kilkaset gatunków; duplikaty niedopuszczalne. Który kontener?",
        en: tags
          ? "A publishing system stores article tags: UNIQUE, added often, checked for membership often " +
            "(“does this article already have this tag?”) and rendered on the page SORTED alphabetically. " +
            "A few hundred tags per article; duplicates not allowed. Which container?"
          : "A music player stores playlist genres: UNIQUE, added often, checked for membership often " +
            "(“does this playlist already have this genre?”) and rendered in a menu SORTED alphabetically. " +
            "A few hundred genres; duplicates not allowed. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — drzewo unikalnych wartości: O(log n) wstawienie i przynależność, iterator już posortowany",
            "`set` — ordered tree of unique values: O(log n) insert and membership, iterator already sorted",
          ),
          opt(
            "uset",
            "`unordered_set` — hasz: O(1) przynależność, ale brak porządku — sortowanie przy każdym wyświetleniu",
            "`unordered_set` — hash set: O(1) membership, but no order — sorting on every display",
          ),
          opt(
            "vector",
            "`vector` — tablica: duplikaty przedostają się do środka, a każde wyświetlanie wymaga sortowania O(n log n)",
            "`vector` — array: duplicates slip in, and every display requires an O(n log n) sort",
          ),
          opt(
            "mset",
            "`multiset` — drzewo z duplikatami: pozwala na stany, których chcemy uniknąć (ten sam tag dwa razy)",
            "`multiset` — ordered multiset: allows the states we want to avoid (the same tag twice)",
          ),
        ],
        correctId: "set",
      },
      explanation: {
        pl:
          "Trzy wymagania naraz: UNIKALNOŚĆ, szybka przynależność i posortowane WYŚWIETLANIE — `set` daje wszystkie trzy w jednej strukturze. " +
          "`unordered_set` jest szybszy w przynależności, ale wyrzuca porządek, więc każde wyświetlanie płaci za sort; " +
          "`vector` nie pilnuje unikalności; `multiset` wręcz dopuszcza duplikaty.",
        en:
          "Three requirements at once: UNIQUENESS, fast membership and SORTED display — `set` gives all three in one structure. " +
          "`unordered_set` is faster at membership but throws away order, so every display pays for a sort; " +
          "`vector` does not enforce uniqueness; `multiset` explicitly allows duplicates.",
      },
    };
  },
};

const rangesSenior: TaskVariant = {
  id: "containers.map.ranges.senior",
  archetype: "membership-choice",
  domain: "membership",
  level: "senior",
  constraint: "range-queries",
  paramSpace: 2, // domena ∈ {szereg czasowy temperatur, notowania}
  build: (rng) => {
    const temps = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "senior",
      constraint: "range-queries",
      question: {
        pl: temps
          ? "Baza metryk trzyma pomiary (znacznik czasu, wartość) napływające nie w kolejności czasowej. " +
            "Gorące operacje: wstawienie (często), dokładne wyszukiwanie po znaczniku czasu (często) oraz — z raportów — " +
            "zapytania zakresowe „wszystkie pomiary między t1 i t2” (często). Miliony rekordów. Który kontener?"
          : "System notowań trzyma notowania (znacznik czasu, cena) napływające nie w kolejności czasowej. " +
            "Gorące operacje: wstawienie (często), dokładne wyszukiwanie po znaczniku czasu (często) oraz — z raportów — " +
            "zapytania zakresowe „wszystkie notowania między t1 i t2” (często). Miliony rekordów. Który kontener?",
        en: temps
          ? "A metrics database stores measurements (timestamp, value) arriving out of time order. " +
            "Hot operations: insert (often), exact timestamp lookup (often) and — from reports — " +
            "range queries “all measurements between t1 and t2” (often). Millions of records. Which container?"
          : "A quotes database stores market quotes (timestamp, price) arriving out of time order. " +
            "Hot operations: insert (often), exact timestamp lookup (often) and — from reports — " +
            "range queries “all quotes between t1 and t2” (often). Millions of records. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "map",
            "`map` — drzewo uporządkowane: dokładne wyszukiwanie O(log n) ORAZ zakresy przez `lower_bound`/`upper_bound` w O(log n + k)",
            "`map` — ordered tree: exact lookup O(log n) AND ranges via `lower_bound`/`upper_bound` in O(log n + k)",
          ),
          opt(
            "umap",
            "`unordered_map` — hasz: O(1) dokładne wyszukiwanie, ale brak porządku — zapytanie zakresowe staje się pełnym przeglądem",
            "`unordered_map` — hash table: O(1) exact lookup, but no order — a range query becomes a full scan",
          ),
          opt(
            "vector",
            "`vector` — tablica: dane napływają nie w kolejności czasowej, więc każde wstawienie z zachowaniem porządku to przesunięcie elementów O(n)",
            "`vector` — array: data arrives out of order, so every order-preserving insert is an O(n) shift",
          ),
          opt(
            "s",
            "`set` — uporządkowane unikalne klucze: zakresy by działały, ale nie ma gdzie trzymać wartości",
            "`set` — ordered unique keys: ranges would work, but there is nowhere to store the value",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "Zapytania zakresowe wymagają PORZĄDKU: w `map` `lower_bound(t1)`..`upper_bound(t2)` przechodzi dokładnie po pasującym fragmencie — O(log n + k). " +
          "`unordered_map` nie ma porządku, więc zakres to przegląd wszystkiego. `vector` utrzymałby porządek czasowy tylko przy danych napływających posortowanych — " +
          "tu napływają spoza kolejności, więc wstawienie staje się O(n). `set` ma porządek, ale nie ma wartości.",
        en:
          "Range queries require ORDER: in `map`, `lower_bound(t1)`..`upper_bound(t2)` walks exactly the matching range — O(log n + k). " +
          "`unordered_map` has no order, so a range is a scan of everything. `vector` would keep time order only if data arrived sorted — " +
          "here it arrives out of order, so inserts become O(n). `set` has order but no value.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Archetype: complexity — złożoność operacji i sumowanie kosztów
// ---------------------------------------------------------------------------

interface CxPair {
  opPl: string;
  opEn: string;
  correct: string;
  whyPl: string;
  whyEn: string;
}

const CX_PAIRS: readonly CxPair[] = [
  {
    opPl: "wyszukiwanie klucza w `std::map`",
    opEn: "looking up a key in `std::map`",
    correct: "logn",
    whyPl:
      "`map` to drzewo zrównoważone (czerwono-czarne): wyszukiwanie schodzi od korzenia do liścia, a droga ma długość log n. " +
      "O(1) średnio ma tablica haszująca — ale to `unordered_map`, nie `map`.",
    whyEn:
      "`map` is a balanced (red-black) tree: a lookup walks from the root to a leaf, a path of length log n. " +
      "O(1) on average belongs to the hash table — that is `unordered_map`, not `map`.",
  },
  {
    opPl: "przeciętna złożoność wyszukiwania klucza w `std::unordered_map`",
    opEn: "average-case lookup of a key in `std::unordered_map`",
    correct: "const",
    whyPl:
      "Tablica haszująca liczy bucket od razu: O(1) średnio. Przypadek najgorszy to O(n) (wszystkie klucze w jednym bucketcie) — stąd zastrzeżenie „średnio”.",
    whyEn:
      "A hash table computes the bucket directly: O(1) on average. The worst case is O(n) (all keys in one bucket) — hence the “average” caveat.",
  },
  {
    opPl: "wstawienie elementu w ŚRODEK `std::vector`",
    opEn: "inserting an element in the MIDDLE of a `std::vector`",
    correct: "linear",
    whyPl:
      "Elementy po miejscu wstawienia muszą przesunąć się o jedno — średnio pół kontenera, asymptotycznie O(n). Do tego możliwa realokacja.",
    whyEn:
      "Elements after the insertion point must shift by one — on average half the container, asymptotically O(n). Plus a possible reallocation.",
  },
  {
    opPl: "dostęp do elementu numer i w `std::vector` (`operator[]`)",
    opEn: "accessing element number i in a `std::vector` (`operator[]`)",
    correct: "const",
    whyPl:
      "Vector to tablica o ciągłej pamięci: adres = baza + i × rozmiar elementu — czas stały, niezależnie od rozmiaru.",
    whyEn:
      "A vector is a contiguous array: address = base + i × element size — constant time, independent of size.",
  },
  {
    opPl: "znalezienie pierwszego elementu równego x w `std::list` (bez gotowego iteratora)",
    opEn: "finding the first element equal to x in a `std::list` (without a ready iterator)",
    correct: "linear",
    whyPl:
      "Lista wiązana nie ma dostępu losowego — jedyną drogą jest przejście węzeł po węźle: O(n).",
    whyEn:
      "A linked list has no random access — the only way is node by node: O(n).",
  },
  {
    opPl: "wstawienie elementu do `std::set`",
    opEn: "inserting an element into a `std::set`",
    correct: "logn",
    whyPl:
      "Jak w `map`: drzewo zrównoważone — wstawienie schodzi do liścia i rebalansuje, O(log n).",
    whyEn:
      "Same as `map`: a balanced tree — the insert walks to a leaf and rebalances, O(log n).",
  },
] as const;

const complexityBasicJunior: TaskVariant = {
  id: "containers.cx.basic.junior",
  archetype: "complexity",
  domain: "complexity",
  level: "junior",
  constraint: "operation-complexity",
  paramSpace: 6, // para (kontener, operacja) ∈ CX_PAIRS
  build: (rng) => {
    const p = pick(rng, CX_PAIRS);
    return {
      archetype: "complexity",
      domain: "complexity",
      level: "junior",
      constraint: "operation-complexity",
      question: {
        pl: "Jaka jest złożoność operacji: " + p.opPl + "?",
        en: "What is the complexity of: " + p.opEn + "?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt("const", "O(1) — czas stały", "O(1) — constant time"),
          opt("logn", "O(log n) — czas logarytmiczny", "O(log n) — logarithmic time"),
          opt("linear", "O(n) — czas liniowy", "O(n) — linear time"),
          opt("nlogn", "O(n log n) — czas liniarytmiczny", "O(n log n) — linearithmic time"),
        ],
        correctId: p.correct,
      },
      explanation: { pl: p.whyPl, en: p.whyEn },
    };
  },
};

interface CxCombo {
  n: string;
  ins: string;
  find: string;
  erase: string;
  logN: number;
  mapTotal: string;
  scanTotal: string;
  hashTotal: string;
}

const CX_COMBOS: readonly CxCombo[] = [
  {
    n: "1 000 000",
    ins: "100 000",
    find: "100 000",
    erase: "100 000",
    logN: 20,
    mapTotal: "6 000 000",
    scanTotal: "10^11",
    hashTotal: "300 000",
  },
  {
    n: "10 000",
    ins: "10 000",
    find: "10 000",
    erase: "10 000",
    logN: 14,
    mapTotal: "420 000",
    scanTotal: "10^8",
    hashTotal: "30 000",
  },
  {
    n: "1 000 000",
    ins: "100 000",
    find: "1 000 000",
    erase: "100 000",
    logN: 20,
    mapTotal: "24 000 000",
    scanTotal: "10^12",
    hashTotal: "1 200 000",
  },
] as const;

const complexityTotalsMid: TaskVariant = {
  id: "containers.cx.totals.mid",
  archetype: "complexity",
  domain: "complexity",
  level: "mid",
  constraint: "total-cost",
  paramSpace: 3, // kombinacja (n, liczby operacji) ∈ CX_COMBOS
  build: (rng) => {
    const c = pick(rng, CX_COMBOS);
    return {
      archetype: "complexity",
      domain: "complexity",
      level: "mid",
      constraint: "total-cost",
      question: {
        pl:
          "Program przechowuje " + c.n + " elementów klucz→wartość (porządek nie jest potrzebny, klucze dobrze rozłożone) " +
          "i wykonuje: " + c.ins + " wstawień, " + c.find + " wyszukiwań po kluczu i " + c.erase + " usunięć po kluczu. " +
          "Który kontener da NAJNIŻSZY łączny koszt?",
        en:
          "A program stores " + c.n + " key→value elements (order not needed, keys well distributed) " +
          "and performs: " + c.ins + " inserts, " + c.find + " keyed lookups and " + c.erase + " keyed erases. " +
          "Which container gives the LOWEST total cost?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt("vector", "`vector` — tablica", "`vector` — array"),
          opt("map", "`map` — drzewo zrównoważone", "`map` — balanced tree"),
          opt("umap", "`unordered_map` — tablica haszująca", "`unordered_map` — hash table"),
          opt("list", "`list` — lista wiązana", "`list` — linked list"),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Wszystkie trzy operacje idą PO KLUCZU. `unordered_map`: ≈ " + c.hashTotal + " operacji (po O(1) średnio). " +
          "`map`: ≈ " + c.mapTotal + " kroków drzewa (po O(log n), log2 n ≈ " + c.logN + ") — ten sam kształt, ale mnożnik log n robi różnicę. " +
          "`vector` i `list`: każde wyszukiwanie to przegląd — ≈ " + c.scanTotal + " operacji. " +
          "Zwycięzca: tablica haszująca — operacje kluczowe bez wymagania porządku.",
        en:
          "All three operations go BY KEY. `unordered_map`: ≈ " + c.hashTotal + " operations (O(1) on average each). " +
          "`map`: ≈ " + c.mapTotal + " tree steps (O(log n) each, log2 n ≈ " + c.logN + ") — same shape, but the log n multiplier makes the difference. " +
          "`vector` and `list`: every lookup is a scan — ≈ " + c.scanTotal + " operations. " +
          "Winner: the hash table — keyed operations with no order requirement.",
      },
    };
  },
};

const guaranteeSenior: TaskVariant = {
  id: "containers.cx.guarantee.senior",
  archetype: "complexity",
  domain: "complexity",
  level: "senior",
  constraint: "worst-case-o1",
  paramSpace: 2, // domena ∈ {bufor audio, sterownik czasu rzeczywistego}
  build: (rng) => {
    const audio = rng() < 0.5;
    return {
      archetype: "complexity",
      domain: "complexity",
      level: "senior",
      constraint: "worst-case-o1",
      question: {
        pl: audio
          ? "Bufor dźwięku na żywo: fragmenty (chunki) dodawane i usuwane w trakcie odtwarzania. " +
            "Wymóg: gwarantowane O(1) NAJGORSZE na wstawienie znanego elementu i jego usunięcie — " +
            "amortyzacja i średnia niedopuszczalne (skok = słyszalny trzask). " +
            "Wyszukiwanie po wartości może być O(n); porządek nie jest potrzebny. Który kontener?"
          : "Kolejka zdarzeń sterownika czasu rzeczywistego: czas najgorszy każdej operacji analizuje się statycznie. " +
            "Wymóg: gwarantowane O(1) NAJGORSZE na wstawienie znanego elementu i jego usunięcie — " +
            "amortyzacja i średnia niedopuszczalne w analizie. " +
            "Wyszukiwanie po wartości może być O(n); porządek nie jest potrzebny. Który kontener?",
        en: audio
          ? "A live audio buffer: chunks are added and removed during playback. " +
            "Requirement: guaranteed O(1) WORST CASE for inserting a known element and removing it — " +
            "amortization and averages are unacceptable (a spike = an audible click). " +
            "Lookup by value may be O(n); order is not needed. Which container?"
          : "An event queue of a real-time controller: the worst-case time of every operation is analyzed statically. " +
            "Guaranteed O(1) WORST CASE is required for inserting a known element and removing it — " +
            "amortization and averages are unacceptable in the analysis. " +
            "Lookup by value may be O(n); order is not needed. Which container?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — push_back to amortyzowane O(1), ale realokacja to skok O(n); wstawienie w środek/przód O(n)",
            "`vector` — push_back is amortized O(1), but reallocation is an O(n) spike; middle/front insert O(n)",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: wstawienie i usunięcie przy znanym iteratorze to O(1) NAJGORSZE",
            "`list` — doubly-linked list: insert and erase at a known iterator is O(1) WORST CASE",
          ),
          opt(
            "map",
            "`map` — drzewo: gwarantowane O(log n), ale nie O(1)",
            "`map` — tree: guaranteed O(log n), but not O(1)",
          ),
          opt(
            "umap",
            "`unordered_map` — O(1) średnio, ale rehash i kolizje dają O(n) w najgorszym przypadku",
            "`unordered_map` — O(1) on average, but rehash and collisions give O(n) worst case",
          ),
        ],
        correctId: "list",
      },
      explanation: {
        pl:
          "Twarda granica O(1) w NAJGORSZYM przypadku dla znanej pozycji ma tylko kontener węzłowy: `list`. " +
          "`vector` ucieka amortyzacją — push_back bywa O(1), ale realokacja kopiuje wszystko naraz (skok); " +
          "`map` daje O(log n) — solidnie, ale nie O(1); `unordered_map` ucieka średnią i rehashowi. " +
          "Cena: wyszukiwanie po wartości w locie listy to nadal O(n) — w tym scenariuszu dozwolone.",
        en:
          "A hard O(1) WORST-CASE bound at a known position exists only in node-based containers: `list`. " +
          "`vector` escapes via amortization — push_back is often O(1), but reallocation copies everything at once (a spike); " +
          "`map` gives O(log n) — solid, but not O(1); `unordered_map` escapes via averages and rehashing. " +
          "The price: searching a list by value is still O(n) — allowed in this scenario.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Archetype: pitfall-fix — klasyczne pułapki kontenerów
// ---------------------------------------------------------------------------

const eraseLoopJunior: TaskVariant = {
  id: "containers.pitfall.erase.junior",
  archetype: "pitfall-fix",
  domain: "pitfall",
  level: "junior",
  constraint: "erase-invalidation",
  paramSpace: 2, // kontener ∈ {vector, list}
  build: (rng) => {
    const vec = rng() < 0.5;
    const cont = vec ? "std::vector<int>" : "std::list<int>";
    return {
      archetype: "pitfall-fix",
      domain: "pitfall",
      level: "junior",
      constraint: "erase-invalidation",
      question: {
        pl:
          "Pętla usuwa z kontenera `" + cont + "` elementy spełniające warunek. Co jest nie tak i jaka jest poprawna poprawka?",
        en:
          "This loop removes elements satisfying a condition from a `" + cont + "` container. What is wrong, and what is the correct fix?",
      },
      code: [
        "for (auto it = c.begin(); it != c.end(); ++it) {",
        "  if (shouldRemove(*it)) {",
        "    c.erase(it);      // ← bug",
        "  }",
        "}",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "fix-erase",
            "`erase(it)` unieważnia iterator do usuniętego elementu, więc następne `++it` to undefined behavior. Poprawka: `it = c.erase(it)` (a `++it` tylko w gałęzi „nie usuwaj”)",
            "`erase(it)` invalidates the iterator to the erased element, so the following `++it` is undefined behavior. Fix: `it = c.erase(it)` (and `++it` only in the “do not erase” branch)",
          ),
          opt(
            "safe",
            "Nic — `erase(it)` automatycznie poprawia iterator, pętla jest bezpieczna",
            "Nothing — `erase(it)` fixes up the iterator automatically, the loop is safe",
          ),
          opt(
            "list-safe",
            "Problem dotyczy tylko `vector`; `list` radzi sobie z tym bezpiecznie",
            "The problem is `vector`-only; `list` handles this safely",
          ),
          opt(
            "reverse",
            "Poprawką jest iterowanie od tyłu (`rbegin`/`rend`) — wtedy erase jest zawsze bezpieczny",
            "The fix is iterating from the back (`rbegin`/`rend`) — then erase is always safe",
          ),
        ],
        correctId: "fix-erase",
      },
      explanation: {
        pl:
          "`erase` unieważnia iterator do usuniętego elementu — w obu kontenerach. Standard zwraca iterator do NASTĘPNEGO elementu, " +
          "więc idiom to `it = c.erase(it)` bez osobnego `++it` po usunięciu (alternatywy: `std::erase_if(c, pred)` od C++20 " +
          "albo idiom erase-remove dla `vector`). Odwrotna iteracja nie pomaga — problem leży w unieważnieniu, nie w kierunku.",
        en:
          "`erase` invalidates the iterator to the erased element — in both containers. The standard returns an iterator to the NEXT element, " +
          "so the idiom is `it = c.erase(it)` without a separate `++it` after erasing (alternatives: `std::erase_if(c, pred)` since C++20, " +
          "or the erase-remove idiom for `vector`). Reverse iteration does not help — the problem is invalidation, not direction.",
      },
    };
  },
};

const danglingRefsMid: TaskVariant = {
  id: "containers.pitfall.refs.mid",
  archetype: "pitfall-fix",
  domain: "pitfall",
  level: "mid",
  constraint: "reallocation-invalidation",
  paramSpace: 2, // wariant ∈ {capacity przekroczona, capacity wystarcza}
  build: (rng) => {
    const over = rng() < 0.5;
    return {
      archetype: "pitfall-fix",
      domain: "pitfall",
      level: "mid",
      constraint: "reallocation-invalidation",
      question: {
        pl: over
          ? "Vektor ma zarezerwowane miejsce na 4 elementy, a dostaje 5. Co się stanie przy użyciu wskaźników `watchers`?"
          : "Vektor ma zarezerwowane miejsce na 100 elementów i dostaje dokładnie 100. Co się stanie przy użyciu wskaźników `watchers`?",
        en: over
          ? "A vector reserved room for 4 elements and then gets 5. What happens when the `watchers` pointers are used?"
          : "A vector reserved room for 100 elements and gets exactly 100. What happens when the `watchers` pointers are used?",
      },
      code: over
        ? [
            "std::vector<Item> items;",
            "items.reserve(4);",
            "",
            "for (int i = 0; i < 4; i++) items.push_back(Item{i});",
            "",
            "std::vector<Item*> watchers;",
            "for (auto &item : items) watchers.push_back(&item); // pointers into the vector",
            "",
            "items.push_back(Item{4});   // 5th element > capacity 4",
            "",
            "for (auto *w : watchers) use(*w);   // ???",
          ].join("\n")
        : [
            "std::vector<Item> items;",
            "items.reserve(100);",
            "",
            "for (int i = 0; i < 100; i++) items.push_back(Item{i});",
            "",
            "std::vector<Item*> watchers;",
            "for (auto &item : items) watchers.push_back(&item); // pointers into the vector",
            "",
            "// brak push_back po zarezerwowaniu — capacity wystarcza",
            "",
            "for (auto *w : watchers) use(*w);   // ???",
          ].join("\n"),
      answer: {
        kind: "single",
        options: over
          ? [
              opt(
                "dangle",
                "Ostatni `push_back` przekroczył capacity — realokacja przeniosła elementy pod nowy adres; wskaźniki w `watchers` zwisły, a ich użycie to undefined behavior",
                "The last `push_back` exceeded capacity — reallocation moved the elements to a new address; the `watchers` pointers dangle and using them is undefined behavior",
              ),
              opt(
                "never-move",
                "Nic — elementy `vector` nigdy nie zmieniają adresu po stworzeniu",
                "Nothing — `vector` elements never change address after creation",
              ),
              opt(
                "old-valid",
                "Tylko nowy element jest problematyczny — stare wskaźniki pozostają ważne",
                "Only the new element is problematic — old pointers remain valid",
              ),
              opt(
                "crash",
                "Program awaruje deterministycznie w miejscu `push_back`",
                "The program crashes deterministically at the `push_back`",
              ),
            ]
          : [
              opt(
                "valid",
                "Nic — `reserve(100)` zagwarantowało miejsce na wszystkie 100 elementów; realokacji nie było, wskaźniki pozostają ważne",
                "Nothing — `reserve(100)` guaranteed room for all 100 elements; no reallocation happened, the pointers remain valid",
              ),
              opt(
                "dangle",
                "Wszystkie wskaźniki zwisły — każdy `push_back` przenosi elementy pod nowy adres",
                "All pointers dangle — every `push_back` moves the elements to a new address",
              ),
              opt(
                "last-only",
                "Ważny jest tylko ostatni wskaźnik — reszta jest bezpieczna",
                "Only the last pointer matters — the rest are safe",
              ),
              opt(
                "crash",
                "Program awaruje deterministycznie przy jednym z wywołań `push_back`",
                "The program crashes deterministically at one of the `push_back` calls",
              ),
            ],
        correctId: over ? "dangle" : "valid",
      },
      explanation: {
        pl: over
          ? "`reserve(4)` gwarantuje miejsce tylko na 4 elementy; piąty `push_back` zmusza vector do realokacji: " +
            "nowy, większy bufor, skopiowanie elementów i zwolnienie starego — wszystkie wskaźniki i referencje do starych elementów zwisły. " +
            "Reguła: po `reserve` można bezpiecznie trzymać wskaźniki DOKŁADNIE dopóki liczba elementów nie przekroczy capacity."
          : "`reserve(100)` gwarantuje, że żaden `push_back` do 100. elementu nie wymusi realokacji — adresy elementów są stabilne, " +
            "więc idiom „rezerwacja + wskaźniki” jest tu poprawny. Wystarczy JEDEN element więcej (101.) i realokacja urywa wszystkie wskaźniki. " +
            "Dla porównania: `list` i `map` mają wskaźniki stabilne z definicji, ale płaci się za to pamięcią i brakiem dostępu losowego.",
        en: over
          ? "`reserve(4)` guarantees room for only 4 elements; the fifth `push_back` forces reallocation: " +
            "a new, larger buffer, copied elements and the old buffer freed — every pointer and reference into the old elements dangles. " +
            "Rule: after `reserve` you may safely hold pointers EXACTLY until the element count exceeds capacity."
          : "`reserve(100)` guarantees that no `push_back` up to the 100th element forces reallocation — element addresses are stable, " +
            "so the “reserve + pointers” idiom is valid here. One more element (the 101st) and reallocation breaks every pointer. " +
            "For comparison: `list` and `map` have stable pointers by definition, but pay for it in memory and no random access.",
      },
    };
  },
};

const rehashSenior: TaskVariant = {
  id: "containers.pitfall.rehash.senior",
  archetype: "pitfall-fix",
  domain: "pitfall",
  level: "senior",
  constraint: "rehash-iterator-vs-reference",
  paramSpace: 2, // co trzymamy ∈ {iterator, referencja}
  build: (rng) => {
    const iter = rng() < 0.5;
    return {
      archetype: "pitfall-fix",
      domain: "pitfall",
      level: "senior",
      constraint: "rehash-iterator-vs-reference",
      question: {
        pl: iter
          ? "Po pętli z 1000 wstawiami (która wymusza rehash) co można powiedzieć o `held` — iteratorze do elementu 7?"
          : "Po pętli z 1000 wstawiami (która wymusza rehash) co można powiedzieć o `held` — referencji do elementu 7?",
        en: iter
          ? "After the loop of 1000 insertions (which forces a rehash), what can be said about `held` — an iterator to element 7?"
          : "After the loop of 1000 insertions (which forces a rehash), what can be said about `held` — a reference to element 7?",
      },
      code: [
        "std::unordered_map<int, Session> sessions;",
        "sessions.reserve(64);",
        "for (int i = 0; i < 64; i++) sessions.emplace(i, Session{i});",
        "",
        iter
          ? "auto held = sessions.find(7);          // iterator"
          : "Session &held = sessions.at(7);        // referencja",
        "",
        "for (int i = 1000; i < 2000; i++) {",
        "  sessions.emplace(i, Session{i});         // load factor > 1 → rehash",
        "}",
        "",
        "use(held);   // ???",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "dangles",
            "`held` już nie jest ważny — rehash unieważnił to, co trzymamy",
            "`held` is no longer valid — the rehash invalidated what we hold",
          ),
          opt(
            "valid",
            "`held` pozostaje ważny — rehash nie wpływa na to, co trzymamy",
            "`held` remains valid — the rehash does not affect what we hold",
          ),
          opt(
            "no-rehash",
            "Nie wystąpi rehash — `reserve(64)` wystarcza na wszystkie wstawienia",
            "No rehash happens — `reserve(64)` suffices for all insertions",
          ),
          opt(
            "crash",
            "Kontener awaruje przy pierwszym wstawieniu po `reserve`",
            "The container crashes at the first insertion after `reserve`",
          ),
        ],
        correctId: iter ? "dangles" : "valid",
      },
      explanation: {
        pl: iter
          ? "Rehash przepisuje elementy do nowych bucketów i UNIEWAŻNIA WSZYSTKIE iteratory — iterator do elementu 7 zwisa, " +
            "a jego użycie to undefined behavior. Gwarancje `unordered_map`: rehash psuje iteratory, ale NIE psuje referencji " +
            "i wskaźników do elementów (te żyją, dopóki dany element nie zostanie usunięty). " +
            "W kontenerach węzłowych (`list`, `map`, `set`) wstawienie nie unieważni nawet iteratorów."
          : "Referencje i wskaźniki do elementów `unordered_map` PRZETRWĄJĄ rehash — standard unieważni je wyłącznie " +
            "usunięciem danego elementu. To iteratory są psute przez rehash (elementy trafiają do nowych bucketów). " +
            "Reguła kciuka: po operacjach, które mogą zmodyfikować `unordered_map`, odświeżaj iteratory; referencje możesz trzymać, " +
            "dopóki element żyje. W `map` i `set` stabilne są obie — z wyjątkiem usunięcia danego elementu.",
        en: iter
          ? "A rehash re-hashes elements into new buckets and INVALIDATES ALL iterators — the iterator to element 7 dangles, " +
            "and using it is undefined behavior. `unordered_map` guarantees: a rehash breaks iterators but NOT references/pointers " +
            "to elements (those live until the element is erased). " +
            "In node containers (`list`, `map`, `set`) an insert does not even invalidate iterators."
          : "References and pointers to `unordered_map` elements SURVIVE a rehash — the standard invalidates them only by erasing " +
            "that element. It is iterators that the rehash breaks (elements move to new buckets). " +
            "Rule of thumb: after operations that may modify an `unordered_map`, refresh iterators; references you may keep while the element lives. " +
            "In `map` and `set` both are stable — except for the erased element itself.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const CONTAINERS_VARIANTS: TaskVariant[] = [
  connectionsJunior,
  schedulerMid,
  realtimeSenior,
  undoJunior,
  taskQueueMid,
  mergeSenior,
  seenIdsJunior,
  sortedTagsMid,
  rangesSenior,
  complexityBasicJunior,
  complexityTotalsMid,
  guaranteeSenior,
  eraseLoopJunior,
  danglingRefsMid,
  rehashSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function containersCombinationCount(): number {
  return CONTAINERS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}