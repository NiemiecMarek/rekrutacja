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
 * Archetypy (KAŻDY wariant = dobór kontenera do scenariusza):
 * scenario-choice, sequence-choice, membership-choice — 5 wariantów
 * na poziom = 15. Wzorzec: historia + obiekt z metodami + operacje
 * z częstotliwością → pytanie „jaki kontener i dlaczego”; wyjaśnienie
 * porównuje koszty operacji (O(1)/O(log n)/O(n) × częstotliwość).
 * Quizy złożoności i pułapki kodowe są poza kategorią (druga korekta
 * 12.12). Treść ręcznie pisana per wariant (jak w threads.ts); generator
 * losuje wariant i parametry (domena, liczby). Odpowiedzi single.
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
// Archetypy: scenario-choice / sequence-choice / membership-choice
// — KAŻDY wariant to dobór kontenera do scenariusza (wytyczne Marka):
// historia + obiekt z metodami + operacje z częstotliwością → pytanie
// „jaki kontener i dlaczego". Quizy złożoności i pułapki kodowe są poza
// kategorią (druga korekta 12.12) — wiedza o złożoności żyje w wyjaśnieniach.
// ---------------------------------------------------------------------------

// --- scenario-choice: koszyk (mapa vs zbiór: potrzebujemy wartości) --------

const cartJunior: TaskVariant = {
  id: "containers.scenario.cart.junior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "junior",
  constraint: "values-plus-hot-ops",
  paramSpace: 2, // domena ∈ {koszyk sklep, koszyk rezerwacji}
  build: (rng) => {
    const shop = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "junior",
      constraint: "values-plus-hot-ops",
      question: {
        pl: shop
          ? "Sklep z częściami motoryzacyjnymi: koszyk trzyma pozycje zamówienia. Każdy obiekt to `CartItem` z polami `productId` i `qty` (ilość).\n" +
            "Operacje serwera na kontenerze:\n\n" +
            "- `add(item)` — dodanie pozycji: często,\n" +
            "- `get(productId)` — odczytanie ilości przy edycji koszyka: często,\n" +
            "- `remove(productId)` — usunięcie pozycji: często,\n\n" +
            "`productId` unikalny w koszyku; kolejność nie ma znaczenia; trzymamy ILOŚĆ (wartość), nie sam klucz.\n" +
            "Który kontener jest najlepszy?"
          : "System rezerwacji hoteli: rezerwacja trzyma pozycje (pokoje). Każdy obiekt to `RoomHold` z polami `roomId` i `nights` (liczba nocy).\n" +
            "Operacje serwera na kontenerze:\n\n" +
            "- `add(hold)` — dodanie pozycji: często,\n" +
            "- `get(roomId)` — odczytanie liczby nocy przy edycji rezerwacji: często,\n" +
            "- `remove(roomId)` — usunięcie pozycji: często,\n\n" +
            "`roomId` unikalny; kolejność nie ma znaczenia; trzymamy liczbę nocy (wartość), nie sam klucz.\n" +
            "Który kontener jest najlepszy?",
        en: shop
          ? "An auto parts shop: the cart holds order items. Each object is a `CartItem` with `productId` and `qty` (quantity) fields.\n" +
            "Server operations on the container:\n\n" +
            "- `add(item)` — adding an item: often,\n" +
            "- `get(productId)` — reading the quantity when editing the cart: often,\n" +
            "- `remove(productId)` — removing an item: often,\n\n" +
            "`productId` is unique in the cart; order doesn't matter; we store the QUANTITY (value), not just the key.\n" +
            "Which container is the best choice?"
          : "A hotel reservation system: a reservation holds items (rooms). Each object is a `RoomHold` with `roomId` and `nights` (number of nights) fields.\n" +
            "Server operations on the container:\n\n" +
            "- `add(hold)` — adding an item: often,\n" +
            "- `get(roomId)` — reading the number of nights when editing the reservation: often,\n" +
            "- `remove(roomId)` — removing an item: often,\n\n" +
            "`roomId` is unique; order doesn't matter; we store the number of nights (value), not just the key.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: każde `get`/`remove` po id to przeglądanie (O(n))",
            "`vector` — array: every `get`/`remove` by id is a scan (O(n))",
          ),
          opt(
            "list",
            "`list` — lista: to samo — wyszukiwanie po id to przeglądanie (O(n))",
            "`list` — list: the same problem — lookup by id is a scan (O(n))",
          ),
          opt(
            "set",
            "`set` — drzewo unikalnych kluczy: trzyma tylko obecność, nie ma gdzie schować ilości — a potrzebujemy wartości",
            "`set` — tree of unique keys: holds presence only, nowhere to store the quantity — and we need the value",
          ),
          opt(
            "umap",
            "`unordered_map` — tablica haszująca klucz→wartość: O(1) średnio `add`, `get` i `remove` po kluczu",
            "`unordered_map` — hash key→value table: O(1) on average for `add`, `get` and `remove` by key",
          ),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Trzy gorące operacje po kluczu (dodaj, znajdź, usuń) plus każda pozycja niesie WARTOŚĆ (ilość / liczbę nocy) → " +
          "tablica haszująca klucz→wartość, O(1) średnio na operację. Gdyby wystarczyła sama obecność " +
          "(„czy produkt jest w koszyku?”) — wystarczyłby `set` (klucz bez wartości); `vector` i `list` płacą O(n) " +
          "za każde wyszukiwanie; `set` nie ma gdzie trzymać ilości.",
        en:
          "Three hot operations by key (add, find, remove) plus every item carries a VALUE (quantity / number of nights) → " +
          "a hash key→value table, O(1) on average per operation. If presence alone sufficed " +
          "(“is the product in the cart?”) — a `set` would be enough (key without value); `vector` and `list` pay O(n) " +
          "for every lookup; `set` has nowhere to store the quantity.",
      },
    };
  },
};

// --- membership-choice: firewall (czysta przynależność, rzadkie zmiany) ----

const firewallJunior: TaskVariant = {
  id: "containers.membership.firewall.junior",
  archetype: "membership-choice",
  domain: "membership",
  level: "junior",
  constraint: "membership-rare-mutation",
  paramSpace: 2, // domena ∈ {firewall IP, allowlist DNS}
  build: (rng) => {
    const ip = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "junior",
      constraint: "membership-rare-mutation",
      question: {
        pl: ip
          ? "Firewall filtruje pakiety przychodzące. Kontener trzyma dozwolone adresy IP — sam adres, bez wartości towarzyszących.\n" +
            "Operacje:\n\n" +
            "- `contains(ip)` — sprawdzenie przy KAŻDYM pakiecie: bardzo często (dziesiątki tysięcy na sekundę),\n" +
            "- `add(ip)` / `remove(ip)` — zmiany administratora: rzadko (kilka na minutę),\n\n" +
            "Adresy unikalne; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?"
          : "Serwer DNS filtruje zapytania. Kontener trzyma dozwolone domeny — samą domenę, bez wartości.\n" +
            "Operacje:\n\n" +
            "- `contains(domain)` — sprawdzenie przy KAŻDYM zapytaniu: bardzo często,\n" +
            "- `add(domain)` / `remove(domain)` — zmiany administratora: rzadko,\n\n" +
            "Domeny unikalne; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?",
        en: ip
          ? "A firewall filters incoming packets. The container holds allowed IP addresses — the address alone, no accompanying value.\n" +
            "Operations:\n\n" +
            "- `contains(ip)` — checked for EVERY packet: very often (tens of thousands per second),\n" +
            "- `add(ip)` / `remove(ip)` — admin changes: rare (a few per minute),\n\n" +
            "Addresses are unique; order doesn't matter.\n" +
            "Which container is the best choice?"
          : "A DNS server filters queries. The container holds allowed domains — the domain alone, no value.\n" +
            "Operations:\n\n" +
            "- `contains(domain)` — checked for EVERY query: very often,\n" +
            "- `add(domain)` / `remove(domain)` — admin changes: rare,\n\n" +
            "Domains are unique; order doesn't matter.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — drzewo: O(log n) na sprawdzenie — poprawne, ale wolniejsze przy dziesiątkach tysięcy sprawdzeń na sekundę",
            "`set` — tree: O(log n) per check — correct, but slower at tens of thousands of checks per second",
          ),
          opt(
            "uset",
            "`unordered_set` — zbiór haszujący: O(1) średnio sprawdzenie przynależności",
            "`unordered_set` — hash set: O(1) on average for the membership check",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde sprawdzenie to pełny przegląd (O(n))",
            "`vector` — array: every check is a full scan (O(n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: trzyma wartość, której nikt nie czyta",
            "`map` — key→value tree: stores a value nobody reads",
          ),
        ],
        correctId: "uset",
      },
      explanation: {
        pl:
          "Jedyna gorąca operacja to „czy element jest na liście?” — bez wartości i bez porządku → zbiór haszujący, " +
          "O(1) średnio. Rzadkie zmiany (add/remove) nie psują bilansu. `set` jest poprawny, ale O(log n) na pakiet; " +
          "`vector` degradowuje się do przeglądu; `map` płaci za wartość, której nikt nie odczyta. " +
          "Kontrast: gdyby przy każdym adresie trzeba było trzymać regułę albo opis — sięgaj po rodzinę map " +
          "(zadanie o koszyku pokazuje drugą stronę tego dylematu).",
        en:
          "The only hot operation is “is the element on the list?” — no values, no order → hash set, " +
          "O(1) on average. Rare mutations (add/remove) do not upset the balance. `set` is correct but O(log n) per packet; " +
          "`vector` degrades to a scan; `map` pays for a value nobody reads. " +
          "Contrast: if every address had to carry a rule or a description — reach for the map family " +
          "(the shopping-cart task shows the other side of this dilemma).",
      },
    };
  },
};

// --- membership-choice: duplikaty + porządek (multiset) ---------------------

const dupTrackerMid: TaskVariant = {
  id: "containers.membership.dups.mid",
  archetype: "membership-choice",
  domain: "membership",
  level: "mid",
  constraint: "duplicates-plus-order",
  paramSpace: 2, // domena ∈ {serwer logów, serwer incydentów}
  build: (rng) => {
    const logs = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "mid",
      constraint: "duplicates-plus-order",
      question: {
        pl: logs
          ? "Serwer logów zapisuje zdarzenia. Każdy obiekt to `Event(type, timestamp)` — ten sam typ może pojawić się " +
            "wielokrotnie i TO jest poprawne (każde zdarzenie to osobny wpis).\n" +
            "Operacje:\n\n" +
            "- `add(event)` — dopisanie zdarzenia: bardzo często (tysiące na sekundę),\n" +
            "- raport: posortowany wypis wszystkich zdarzeń wg typu — często (przy każdym żądaniu raportu),\n" +
            "- wyszukiwanie po id i usuwanie pojedynczego zdarzenia: nie są potrzebne.\n\n" +
            "Który kontener jest najlepszy?"
          : "Serwer incydentów zapisuje zgłoszenia. Każdy obiekt to `Incident(kind, timestamp)` — ten sam rodzaj może się " +
            "powtórzyć wielokrotnie i TO jest poprawne (każde zgłoszenie to osobny wpis).\n" +
            "Operacje:\n\n" +
            "- `add(incident)` — dopisanie zgłoszenia: bardzo często,\n" +
            "- raport: posortowany wypis wszystkich zgłoszeń wg rodzaju — często,\n" +
            "- wyszukiwanie po id i usuwanie pojedynczego zgłoszenia: nie są potrzebne.\n\n" +
            "Który kontener jest najlepszy?",
        en: logs
          ? "A log server records events. Each object is an `Event(type, timestamp)` — the same type may appear many times and THAT is correct (every event is a separate entry).\n" +
            "Operations:\n\n" +
            "- `add(event)` — appending an event: very often (thousands per second),\n" +
            "- report: a sorted listing of all events by type — often (on every report request),\n" +
            "- lookup by id and removing a single event: not needed.\n\n" +
            "Which container is the best choice?"
          : "An incident server records reports. Each object is an `Incident(kind, timestamp)` — the same kind may repeat many times and THAT is correct (every report is a separate entry).\n" +
            "Operations:\n\n" +
            "- `add(incident)` — appending a report: very often,\n" +
            "- report: a sorted listing of all reports by kind — often,\n" +
            "- lookup by id and removing a single report: not needed.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — odrzuca duplikaty: drugie i kolejne wystąpienia tego samego typu znikną, a raport ich potrzebuje",
            "`set` — rejects duplicates: the second and later occurrences of the same kind disappear, and the report needs them",
          ),
          opt(
            "mset",
            "`multiset` — drzewo z duplikatami: wstawienie O(log n) od razu utrzymuje porządek wg typu, a raport to zwykłe przejście",
            "`multiset` — tree with duplicates: an O(log n) insert keeps the order by kind immediately, and the report is a plain walk",
          ),
          opt(
            "vector",
            "`vector` — tablica: dodanie tanie, ale każdy raport wymaga sortowania O(n log n)",
            "`vector` — array: cheap inserts, but every report requires an O(n log n) sort",
          ),
          opt(
            "umap",
            "`unordered_map` — brak porządku: raport musiałby się sortować, a mapę płaci się za wartość, której nikt nie czyta",
            "`unordered_map` — no order: the report would have to be sorted, and a map is paid for a value nobody reads",
          ),
        ],
        correctId: "mset",
      },
      explanation: {
        pl:
          "Porządek + DUPLIKATY + brak wyszukiwania → `multiset`: wstawienie O(log n) od razu trzyma sort wg typu, " +
          "a raport to jedno przejście kontenera. `set` odrzuca duplikaty — to inna semantyka niż „każde zdarzenie osobno”; " +
          "`vector` oszczędza na wstawieniu, ale płaci sortowaniem przy każdym raporcie; `unordered_map` nie ma porządku " +
          "w ogóle. Gdyby typy miały być unikalne i tylko liczone — sięgnęlibyśmy po `map` z licznikiem.",
        en:
          "Order + DUPLICATES + no lookup → `multiset`: an O(log n) insert keeps the order by kind immediately, " +
          "and the report is a single walk over the container. `set` rejects duplicates — different semantics than “every event on its own”; " +
          "`vector` saves on inserts but pays with a sort on every report; `unordered_map` has no order " +
          "at all. If the kinds had to be unique and merely counted — we would reach for a `map` with counters.",
      },
    };
  },
};
// --- membership-choice: obecność z częstymi zmianami (zbiór haszujący) ------

const presenceMid: TaskVariant = {
  id: "containers.membership.presence.mid",
  archetype: "membership-choice",
  domain: "membership",
  level: "mid",
  constraint: "membership-frequent-mutation",
  paramSpace: 2, // domena ∈ {kanał czatu, lobby gry}
  build: (rng) => {
    const chat = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "mid",
      constraint: "membership-frequent-mutation",
      question: {
        pl: chat
          ? "Czat globalny: kontener trzyma obecnych użytkowników — sama obecność, bez wartości towarzyszących.\n" +
            "Operacje:\n\n" +
            "- `contains(user)` — sprawdzenie przy KAŻDEJ wiadomości, czy nadawca nadal jest na kanale: bardzo często,\n" +
            "- `join(user)` / `leave(user)` — dołączanie i wychodzenie: często (przy każdym połączeniu),\n\n" +
            "Użytkownicy unikalni; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?"
          : "Lobby gry: kontener trzyma graczy w lobby — sama obecność, bez wartości.\n" +
            "Operacje:\n\n" +
            "- `contains(player)` — sprawdzenie przy KAŻDEJ wiadomości czatu, czy gracz nadal jest w lobby: bardzo często,\n" +
            "- `join(player)` / `leave(player)` — dołączanie i wychodzenie: często,\n\n" +
            "Gracze unikalni; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?",
        en: chat
          ? "Global chat: the container holds the users currently present — presence alone, no accompanying value.\n" +
            "Operations:\n\n" +
            "- `contains(user)` — checked for EVERY message, whether the sender is still on the channel: very often,\n" +
            "- `join(user)` / `leave(user)` — joining and leaving: often (on every connection),\n\n" +
            "Users are unique; order doesn't matter.\n" +
            "Which container is the best choice?"
          : "A game lobby: the container holds the players in the lobby — presence alone, no value.\n" +
            "Operations:\n\n" +
            "- `contains(player)` — checked for EVERY chat message, whether the player is still in the lobby: very often,\n" +
            "- `join(player)` / `leave(player)` — joining and leaving: often,\n\n" +
            "Players are unique; order doesn't matter.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "uset",
            "`unordered_set` — zbiór haszujący: O(1) średnio `contains`, `join` i `leave` naraz",
            "`unordered_set` — hash set: O(1) on average for `contains`, `join` and `leave` at once",
          ),
          opt(
            "set",
            "`set` — drzewo: O(log n) na operację — poprawne, ale wolniejsze; porządek nie jest potrzebny",
            "`set` — tree: O(log n) per operation — correct but slower; the order is not needed",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde `contains` to przeglądanie (O(n)); przy tysiącach użytkowników wiadomości by się zacinały",
            "`vector` — array: every `contains` is a scan (O(n)); with thousands of users the chat would stutter",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: trzyma wartość (np. rolę), której w tym scenariuszu nie ma",
            "`map` — key→value tree: holds a value (e.g. a role) that this scenario does not have",
          ),
        ],
        correctId: "uset",
      },
      explanation: {
        pl:
          "Trzy gorące operacje na zbiorze (jest? dołącz? wyjdź?) bez wartości i bez porządku → zbiór haszujący: " +
          "wszystkie trzy w O(1) średnio. `set` jest poprawny, ale O(log n) na operację — wolniej, a porządek jest zbędny; " +
          "`vector` to przegląd przy każdej wiadomości; `map` byłby właściwy, gdyby przy użytkowniku trzeba było trzymać " +
          "dodatkowe dane (np. rolę lub status) — wtedy rodzina map (zadanie o koszyku).",
        en:
          "Three hot operations on a set (here? join? leave?) without values and without order → hash set: " +
          "all three in O(1) on average. `set` is correct but O(log n) per operation — slower, and the order is unnecessary; " +
          "`vector` means a scan on every message; `map` would be right if the user had to carry " +
          "extra data (e.g. a role or a status) — then the map family (the shopping-cart task).",
      },
    };
  },
};

// --- scenario-choice: kolejka priorytetowa bez anulowań (kopiec) ------------

const prioritySenior: TaskVariant = {
  id: "containers.scenario.priority.senior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "senior",
  constraint: "extreme-only",
  paramSpace: 2, // domena ∈ {powiadomienia push, alerty dyżurnego}
  build: (rng) => {
    const push = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "senior",
      constraint: "extreme-only",
      question: {
        pl: push
          ? "Serwer wysyła powiadomienia push. Każdy obiekt to `Notification(id, priority, payload)`; kolejka oczekujących " +
            "osiąga miliony elementów — liczy się zwarta pamięć (lokalność cache).\n" +
            "Operacje:\n\n" +
            "- `push(n)` — dodanie nowego powiadomienia: bardzo często (tysiące na sekundę),\n" +
            "- `takeTop()` — serwer wysyła ZAWSZE powiadomienie z najwyższym priorytetem i je usuwa: bardzo często " +
            "(każda iteracja pętli wysyłkowej),\n" +
            "- usuwanie konkretnego powiadomienia po id: NIE występuje (odbiorca nie anuluje),\n" +
            "- duplikaty priorytetów normalne; porządek elementów o tym samym priorytecie nieistotny; " +
            "nie iterujemy po kolejce i nie szukamy po id.\n\n" +
            "Który kontener jest najlepszy?"
          : "System alertów dyżurnego. Każdy obiekt to `Alert(id, severity, message)`; kolejka oczekujących " +
            "osiąga miliony elementów — liczy się zwarta pamięć (lokalność cache).\n" +
            "Operacje:\n\n" +
            "- `push(a)` — dodanie nowego alertu: bardzo często,\n" +
            "- `takeTop()` — dyżurny obsługuje ZAWSZE alert z najwyższym severity i go usuwa: bardzo często,\n" +
            "- usuwanie konkretnego alertu po id: NIE występuje (nikt nie anuluje pojedynczego alertu),\n" +
            "- duplikaty severity normalne; porządek elementów o tym samym severity nieistotny; " +
            "nie iterujemy po kolejce i nie szukamy po id.\n\n" +
            "Który kontener jest najlepszy?",
        en: push
          ? "The server sends push notifications. Each object is a `Notification(id, priority, payload)`; the pending queue reaches millions of elements — compact memory matters (cache locality).\n" +
            "Operations:\n\n" +
            "- `push(n)` — adding a new notification: very often (thousands per second),\n" +
            "- `takeTop()` — the server always sends the notification with the highest priority and removes it: very often (every iteration of the send loop),\n" +
            "- removing a specific notification by id: never happens (recipients don't cancel),\n" +
            "- duplicate priorities are normal; order among equal priorities is irrelevant; we don't iterate the queue or search by id.\n\n" +
            "Which container is the best choice?"
          : "The on-call alert system. Each object is an `Alert(id, severity, message)`; the pending queue reaches millions of elements — compact memory matters (cache locality).\n" +
            "Operations:\n\n" +
            "- `push(a)` — adding a new alert: very often,\n" +
            "- `takeTop()` — the on-call person always handles the alert with the highest severity and removes it: very often,\n" +
            "- removing a specific alert by id: never happens (nobody cancels a single alert),\n" +
            "- duplicate severities are normal; order among equal severities is irrelevant; we don't iterate the queue or search by id.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "map",
            "`map` — też daje minimum przez `begin()` w O(1), ale utrzymuje pełny porządek, wskaźniki i iterację, których scenariusz nie potrzebuje — struktura bez płatnika",
            "`map` — also gives the minimum via `begin()` in O(1), but maintains a full order, pointers and iteration the scenario does not need — structure without a beneficiary",
          ),
          opt(
            "pq",
            "`priority_queue` — kopiec: O(log n) `push`, O(1) `takeTop` (najwyższy priorytet), zwarta pamięć — zaprojektowany dokładnie po to, żeby zawsze brać ekstremum",
            "`priority_queue` — heap: O(log n) `push`, O(1) `takeTop` (highest priority), compact memory — designed exactly to always take the extreme",
          ),
          opt(
            "vector",
            "`vector` — tablica trzymana posortowana: wstawienie w środek to przesunięcie elementów (O(n)) przy każdym pushu",
            "`vector` — array kept sorted: inserting in the middle shifts elements (O(n)) on every push",
          ),
          opt(
            "umap",
            "`unordered_map` — brak porządku priorytetowego: `takeTop` stałby się przeglądaniem w poszukiwaniu maksymalnego priorytetu",
            "`unordered_map` — no priority order: `takeTop` would become a scan for the maximum priority",
          ),
        ],
        correctId: "pq",
      },
      explanation: {
        pl:
          "Operacje zredukowane do „dodaj” + „weź ekstremum”: kopiec robi push w O(log n) i top w O(1), na zwartej pamięci — " +
          "przy milionach elementów to właśnie lokalność cache decyduje. `map` również daje minimum przez `begin()`, " +
          "ale płaci wskaźnikami, pełnym porządkiem i iteracją, z których nikt nie korzysta. `vector` wstawia w O(n); " +
          "`unordered_map` nie ma porządku, więc `takeTop` degradowałoby się do przeglądu. " +
          "WAŻNE: gdyby anulowania po id były częste, kopiec odpada — nie ma wyszukiwania po kluczu; wtedy wygrywa mapa " +
          "(zadanie o schedulerze deadline'ów pokazuje dokładnie ten dylemat).",
        en:
          "Operations reduced to “add” + “take the extreme”: the heap does push in O(log n) and top in O(1), on compact memory — " +
          "with millions of elements it is exactly cache locality that decides. `map` also gives the minimum via `begin()`, " +
          "but pays with pointers, a full order and iteration nobody uses. `vector` inserts in O(n); " +
          "`unordered_map` has no order, so `takeTop` would degrade to a scan. " +
          "IMPORTANT: if cancels by id were frequent, the heap loses — it has no keyed lookup; then the map wins " +
          "(the deadline-scheduler task shows exactly this dilemma).",
      },
    };
  },
};

// --- sequence-choice: bufor z usuwaniem w dowolnym miejscu (lista) ----------

const bufferSenior: TaskVariant = {
  id: "containers.sequence.buffer.senior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "senior",
  constraint: "arbitrary-erase-stable-pointers",
  paramSpace: 2, // domena ∈ {silnik audio, bufor strumienia wideo}
  build: (rng) => {
    const audio = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "senior",
      constraint: "arbitrary-erase-stable-pointers",
      question: {
        pl: audio
          ? "Silnik audio odtwarza strumień z bufora. Każdy obiekt to `AudioChunk(id, samples, state)`; chunki kończą się " +
            "w DOWOLNEJ kolejności — niekoniecznie takiej, w jakiej zostały dodane.\n" +
            "Operacje:\n\n" +
            "- `add(chunk)` — dodanie nowego chunka na koniec bufora: bardzo często,\n" +
            "- `finish(chunk)` — zamknięcie chunka, który się skończył, w jego BIEŻĄCYM MIEJSCU (mamy iterator do tego miejsca): często,\n" +
            "- moduł odtwarzania trzyma WSKAŹNIKI do aktywnych chunków — nie mogą zwisnąć przy dodawaniu ani przy zamykaniu innych,\n" +
            "- wyszukiwanie po id i dostęp po indeksie: nie są potrzebne; kolejność = kolejność dodania.\n\n" +
            "Który kontener jest najlepszy?"
          : "Bufor strumienia wideo trzyma klatki. Każdy obiekt to `VideoFrame(id, data, state)`; klatki kończą się " +
            "w DOWOLNEJ kolejności — dekoder nie oddaje ich koniecznie po kolei.\n" +
            "Operacje:\n\n" +
            "- `add(frame)` — dodanie nowej klatki na koniec bufora: bardzo często,\n" +
            "- `finish(frame)` — zamknięcie klatki, która została wyświetlona, w jej BIEŻĄCYM MIEJSCU (mamy iterator do tego miejsca): często,\n" +
            "- moduł renderujący trzyma WSKAŹNIKI do aktywnych klatek — nie mogą zwisnąć przy dodawaniu ani przy zamykaniu innych,\n" +
            "- wyszukiwanie po id i dostęp po indeksie: nie są potrzebne; kolejność = kolejność dodania.\n\n" +
            "Który kontener jest najlepszy?",
        en: audio
          ? "An audio engine plays a stream from a buffer. Each object is an `AudioChunk(id, samples, state)`; chunks finish in ANY order — not necessarily the order they were added.\n" +
            "Operations:\n\n" +
            "- `add(chunk)` — adding a new chunk at the end of the buffer: very often,\n" +
            "- `finish(chunk)` — closing the chunk that finished, at its CURRENT spot (we hold an iterator to that spot): often,\n" +
            "- the playback module holds POINTERS to active chunks — they must not dangle when adding or when closing others,\n" +
            "- lookup by id and indexed access: not needed; order = insertion order.\n\n" +
            "Which container is the best choice?"
          : "A video stream buffer holds frames. Each object is a `VideoFrame(id, data, state)`; frames finish in ANY order — the decoder does not hand them over strictly in sequence.\n" +
            "Operations:\n\n" +
            "- `add(frame)` — adding a new frame at the end of the buffer: very often,\n" +
            "- `finish(frame)` — closing the frame that was displayed, at its CURRENT spot (we hold an iterator to that spot): often,\n" +
            "- the rendering module holds POINTERS to active frames — they must not dangle when adding or when closing others,\n" +
            "- lookup by id and indexed access: not needed; order = insertion order.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: dodanie na koniec bywa amortyzowane O(1), ale realokacja PRZENOSI elementy i unieważnia wskaźniki trzymane przez moduł; usunięcie w środku O(n)",
            "`vector` — array: append is amortized O(1), but reallocation MOVES elements and invalidates the pointers held by the module; middle erase O(n)",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: dodanie na koniec O(1), usunięcie w znane miejsce O(1) (mamy iterator), a wskaźniki i iteratory zostają ważne przy dodawaniu",
            "`list` — doubly-linked list: append O(1), erase at a known spot O(1) (we hold an iterator), and pointers/iterators stay valid across appends",
          ),
          opt(
            "deque",
            "`deque` — kontenery blokowe: usunięcie w środku (tam, gdzie kończy się chunk) przesuwa elementy — O(n)",
            "`deque` — chunked containers: erasing in the middle (where the chunk ends) shifts elements — O(n)",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: narzuca porządek po kluczu i wymaga unikalnych kluczy; scenario potrzebuje kolejności dodania i wskaźników",
            "`map` — key→value tree: imposes key order and requires unique keys; the scenario needs append order and pointers",
          ),
        ],
        correctId: "list",
      },
      explanation: {
        pl:
          "Kluczowe jest „jak szybko USUWAĆ”: chunki zamykają się w dowolnym miejscu bufora, a my mamy iterator do miejsca — " +
          "`list` usuwa w O(1) (przepięcie węzłów), a jej wskaźniki i iteratory zostają ważne przy dodawaniu, więc moduł " +
          "odtwarzający może pracować dalej. `vector` przy realokacji przenosi wszystkie elementy (wskaźniki zwisają), " +
          "a usuwanie w środku to O(n); `deque` usuwa w środku przez przesunięcie (O(n)); `map` wprowadza unikalne klucze " +
          "i porządek, których scenario nie potrzebuje.",
        en:
          "The key is “how fast can we REMOVE”: chunks finish at arbitrary spots in the buffer and we hold an iterator to the spot — " +
          "`list` erases in O(1) (splicing nodes) and its pointers/iterators stay valid across appends, so the playback " +
          "module can keep working. `vector` moves every element on reallocation (pointers dangle) " +
          "and middle erase is O(n); `deque` erases in the middle by shifting (O(n)); `map` introduces unique keys " +
          "and an order the scenario does not need.",
      },
    };
  },
};
// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const CONTAINERS_VARIANTS: TaskVariant[] = [
  // scenario-choice
  connectionsJunior,
  cartJunior,
  prioritySenior,
  // sequence-choice
  undoJunior,
  taskQueueMid,
  mergeSenior,
  bufferSenior,
  // membership-choice
  seenIdsJunior,
  firewallJunior,
  sortedTagsMid,
  dupTrackerMid,
  presenceMid,
  // + scenariusze zaawansowane (dobór kontenera)
  schedulerMid,
  realtimeSenior,
  rangesSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function containersCombinationCount(): number {
  return CONTAINERS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}