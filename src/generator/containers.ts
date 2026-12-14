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
 * scenario-choice, sequence-choice, membership-choice — 10 wariantów
 * na poziom = 30 (poszerzenie 14.12.2026; wcześniej 5 na poziom = 15).
 * Wzorzec: historia + obiekt z metodami + operacje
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
// Poszerzenie puli 14.12.2026 (jedenasty blok decyzji w PLAN.md): po 5 nowych
// wariantów na poziom — Kontenery doganiają liczbą wariantów Wielowątkowość
// (30 łącznie). Ten sam wzorzec co pozostałe: scenariusz z operacjami i
// częstotliwościami → dobór kontenera; wyjaśnienie porównuje koszty operacji
// (O(1)/O(log n)/O(n) × częstotliwość). Quizy złożoności i pułapki kodowe
// dalej są poza kategorią (druga korekta 12.12).
// ---------------------------------------------------------------------------

// --- scenario-choice: cache przygotowanych odpowiedzi (podmiany po kluczu) ---

const responseCacheJunior: TaskVariant = {
  id: "containers.scenario.cache.junior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "junior",
  constraint: "update-dominant-values",
  paramSpace: 2, // domena ∈ {cache HTTP, cache cen produktów}
  build: (rng) => {
    const http = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "junior",
      constraint: "update-dominant-values",
      question: {
        pl: http
          ? "Serwer HTTP utrzymuje cache przygotowanych odpowiedzi. Każdy obiekt to `CacheEntry(url, body, updatedAt)` — pod kluczem `url` trzymana jest gotowa treść.\n" +
            "Operacje serwera na kontenerze:\n\n" +
            "- `get(url)` — odczytanie gotowej odpowiedzi: bardzo często (dziesiątki tysięcy na sekundę),\n" +
            "- `put(url, entry)` — dodanie lub PODMIANA treści pod istniejącym kluczem: często,\n" +
            "- `evict(url)` — usunięcie wpisu po wygaśnięciu ważności: rzadko,\n\n" +
            "Klucze są unikalne; kolejność przechowywania nie ma znaczenia; nikt nie przeszukuje kontenera liniowo.\n" +
            "Który kontener jest najlepszy?"
          : "Cache cen produktów trzyma aktualne kwoty. Każdy obiekt to `PriceEntry(productId, amount, updatedAt)` — pod kluczem `productId` trzymana jest cena.\n" +
            "Operacje serwera na kontenerze:\n\n" +
            "- `get(productId)` — odczytanie ceny przy wyświetlaniu oferty: bardzo często,\n" +
            "- `put(productId, entry)` — dodanie lub podmiana ceny po zmianie u dostawcy: często,\n" +
            "- `evict(productId)` — usunięcie wpisu: rzadko,\n\n" +
            "Klucze są unikalne; kolejność przechowywania nie ma znaczenia; nikt nie przeszukuje kontenera liniowo.\n" +
            "Który kontener jest najlepszy?",
        en: http
          ? "An HTTP server keeps a cache of prepared responses. Each object is a `CacheEntry(url, body, updatedAt)` — the key `url` maps to a ready body.\n" +
            "Server operations on the container:\n\n" +
            "- `get(url)` — reading the prepared response: very often (tens of thousands per second),\n" +
            "- `put(url, entry)` — adding or REPLACING the body under an existing key: often,\n" +
            "- `evict(url)` — removing an entry after it expires: rarely,\n\n" +
            "Keys are unique; storage order does not matter; nobody scans the container linearly.\n" +
            "Which container is the best choice?"
          : "A product-price cache holds the current amounts. Each object is a `PriceEntry(productId, amount, updatedAt)` — the key `productId` maps to a price.\n" +
            "Server operations on the container:\n\n" +
            "- `get(productId)` — reading the price when rendering an offer: very often,\n" +
            "- `put(productId, entry)` — adding or replacing the price after a supplier change: often,\n" +
            "- `evict(productId)` — removing an entry: rarely,\n\n" +
            "Keys are unique; storage order does not matter; nobody scans the container linearly.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: każde `get` i `evict` po kluczu to przeglądanie wszystkich wpisów (O(n))",
            "`vector` — array: every `get` and `evict` by key scans all entries (O(n))",
          ),
          opt(
            "list",
            "`list` — lista: to samo — wyszukiwanie po kluczu to przeglądanie (O(n))",
            "`list` — list: the same problem — lookup by key is a scan (O(n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: O(log n) na operację — poprawne, ale płaci się za porządek, którego nikt nie używa",
            "`map` — ordered key→value tree: O(log n) per operation — correct, but you pay for an order nobody uses",
          ),
          opt(
            "umap",
            "`unordered_map` — tablica haszująca: O(1) średnio `get`, `put` i `evict` po kluczu",
            "`unordered_map` — hash table: O(1) on average for `get`, `put` and `evict` by key",
          ),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Gorące operacje to odczyt i ZAMIANA wartości pod kluczem — trzy operacje po kluczu (get/put/evict) plus wartość towarzysząca (treść / cena) → " +
          "tablica haszująca klucz→wartość, O(1) średnio na operację. `map` jest poprawny, ale O(log n) — płaci się za utrzymywanie porządku, którego nikt nie czyta. " +
          "`vector` i `list` degradują każde wyszukiwanie do pełnego przeglądu (O(n) przy dziesiątkach tysięcy odczytów na sekundę).",
        en:
          "The hot operations are reads and value REPLACEMENT under a key — three keyed operations (get/put/evict) plus an accompanying value (the body / the price) → " +
          "a hash key→value table, O(1) on average per operation. `map` is correct but O(log n) — you pay for maintaining an order nobody reads. " +
          "`vector` and `list` degrade every lookup to a full scan (O(n) at tens of thousands of reads per second).",
      },
    };
  },
};

// --- sequence-choice: rejestrator telemetrii (dopisuj i raz na minutę idź) ---

const telemetryRecorderJunior: TaskVariant = {
  id: "containers.seq.recorder.junior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "junior",
  constraint: "append-plus-walk",
  paramSpace: 2, // domena ∈ {czujniki wibracji, logi aplikacji}
  build: (rng) => {
    const sensors = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "junior",
      constraint: "append-plus-walk",
      question: {
        pl: sensors
          ? "Rejestrator telemetrii zapisuje odczyty czujników wibracji. Każdy obiekt to `Reading(sensorId, value, timestamp)`.\n" +
            "Operacje:\n\n" +
            "- `append(reading)` — dopisanie odczytu na koniec: bardzo często (tysiące na sekundę),\n" +
            "- `flush()` — raz na minutę pełne przejście kontenera i zapis partii na dysk, w kolejności dodawania,\n" +
            "- wyszukiwanie po id i usuwanie pojedynczych odczytów: NIE występują,\n" +
            "- dostęp po indeksie nie jest potrzebny; kolejność = kolejność dodania.\n\n" +
            "Który kontener jest najlepszy?"
          : "Dziennik zdarzeń aplikacji zapisuje wpisy logów. Każdy obiekt to `LogEntry(level, message, timestamp)`.\n" +
            "Operacje:\n\n" +
            "- `append(entry)` — dopisanie wpisu na koniec: bardzo często,\n" +
            "- `flush()` — raz na minutę pełne przejście kontenera i wysłanie partii do archiwum, w kolejności dodawania,\n" +
            "- wyszukiwanie po id i usuwanie pojedynczych wpisów: NIE występują,\n" +
            "- dostęp po indeksie nie jest potrzebny; kolejność = kolejność dodania.\n\n" +
            "Który kontener jest najlepszy?",
        en: sensors
          ? "A telemetry recorder stores vibration-sensor readings. Each object is a `Reading(sensorId, value, timestamp)`.\n" +
            "Operations:\n\n" +
            "- `append(reading)` — appending a reading at the end: very often (thousands per second),\n" +
            "- `flush()` — once per minute, a full walk over the container and a batch write to disk, in insertion order,\n" +
            "- lookup by id and removing single readings: do NOT occur,\n" +
            "- indexed access is not needed; order = insertion order.\n\n" +
            "Which container is the best choice?"
          : "An application event log stores log entries. Each object is a `LogEntry(level, message, timestamp)`.\n" +
            "Operations:\n\n" +
            "- `append(entry)` — appending an entry at the end: very often,\n" +
            "- `flush()` — once per minute, a full walk over the container and a batch send to the archive, in insertion order,\n" +
            "- lookup by id and removing single entries: do NOT occur,\n" +
            "- indexed access is not needed; order = insertion order.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica dynamiczna: amortyzowane O(1) dopisanie na koniec i zwarta pamięć (lokalność cache przy przejściu partii)",
            "`vector` — dynamic array: amortized O(1) append at the end and compact memory (cache locality when walking a batch)",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: dopisanie też O(1), ale każdy element płaci dwa wskaźniki i przejście partii jest wolniejsze (brak zwartości pamięci)",
            "`list` — doubly-linked list: append is also O(1), but every element pays two pointers and the batch walk is slower (no memory compactness)",
          ),
          opt(
            "deque",
            "`deque` — kolejka dwustronna: obie końce są przydatne, gdyby operacje szły po obu stronach — tu wszystko dzieje się na jednym końcu",
            "`deque` — double-ended queue: both ends matter when operations happen at both — here everything happens at one end",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: narzuca porządek po kluczu i wymaga unikalnych kluczy, a danych kluczy nie ma",
            "`map` — key→value tree: imposes key order and requires unique keys, and there are no keys in the data",
          ),
        ],
        correctId: "vector",
      },
      explanation: {
        pl:
          "Jedyna realna operacja to „tylko dodawaj i raz na minutę przejdź całość” — tablica dynamiczna robi dokładnie to: amortyzowane O(1) na dopisanie " +
          "i zwarta pamięć (lokalność cache przy przejściu partii). `list` i `deque` też dopisują w O(1), ale każdy element niesie wskaźniki (pamięć) " +
          "i przejście jest wolniejsze; `map` wprowadza unikalne klucze i porządek, których scenario nie ma. Gdyby pojawiło się wyszukiwanie po id " +
          "albo usuwanie w środku — odpowiedź zmieniłaby się (kontenery węzłowe).",
        en:
          "The only real operation is “just append and walk the whole thing once a minute” — a dynamic array does exactly that: amortized O(1) per append " +
          "and compact memory (cache locality when walking a batch). `list` and `deque` also append in O(1), but every element carries pointers (memory) " +
          "and the walk is slower; `map` introduces unique keys and an order the scenario does not have. If lookup by id or middle erase ever appeared — " +
          "the answer would change (node-based containers).",
      },
    };
  },
};

// --- scenario-choice: rejestr faktur (unikalne klucze + wartości + porządek) -

const invoiceRegisterJunior: TaskVariant = {
  id: "containers.map.invoices.junior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "junior",
  constraint: "unique-keys-values-order",
  paramSpace: 2, // domena ∈ {faktury sprzedaży, faktury dostawców}
  build: (rng) => {
    const sales = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "junior",
      constraint: "unique-keys-values-order",
      question: {
        pl: sales
          ? "System fakturowania prowadzi rejestr faktur sprzedaży. Każdy obiekt to `Invoice(number, client, amount)` — pod kluczem `number` (numer faktury) trzymana jest pozycja.\n" +
            "Operacje:\n\n" +
            "- `add(invoice)` — dodanie faktury: często (numery nadawane kolejne),\n" +
            "- `find(number)` — wyszukiwanie faktury po numerze: często,\n" +
            "- `listSorted()` — wyświetlanie rejestru POSORTOWANEGO wg numeru: często (widok listy),\n" +
            "- numery unikalne; zapytania zakresowe nie występują; wyszukiwania po kliencie nie ma.\n\n" +
            "Który kontener jest najlepszy?"
          : "System zakupów prowadzi rejestr faktur dostawców. Każdy obiekt to `Invoice(number, supplier, amount)` — pod kluczem `number` trzymana jest pozycja.\n" +
            "Operacje:\n\n" +
            "- `add(invoice)` — dodanie faktury: często (numery nadawane kolejne),\n" +
            "- `find(number)` — wyszukiwanie faktury po numerze: często,\n" +
            "- `listSorted()` — wyświetlanie rejestru POSORTOWANEGO wg numeru: często (widok listy),\n" +
            "- numery unikalne; zapytania zakresowe nie występują; wyszukiwania po dostawcy nie ma.\n\n" +
            "Który kontener jest najlepszy?",
        en: sales
          ? "An invoicing system keeps a register of sales invoices. Each object is an `Invoice(number, client, amount)` — the key `number` (invoice number) maps to the entry.\n" +
            "Operations:\n\n" +
            "- `add(invoice)` — adding an invoice: often (numbers issued sequentially),\n" +
            "- `find(number)` — lookup by invoice number: often,\n" +
            "- `listSorted()` — rendering the register SORTED by number: often (the list view),\n" +
            "- numbers are unique; range queries do not occur; lookup by client does not exist.\n\n" +
            "Which container is the best choice?"
          : "A purchasing system keeps a register of supplier invoices. Each object is an `Invoice(number, supplier, amount)` — the key `number` maps to the entry.\n" +
            "Operations:\n\n" +
            "- `add(invoice)` — adding an invoice: often (numbers issued sequentially),\n" +
            "- `find(number)` — lookup by invoice number: often,\n" +
            "- `listSorted()` — rendering the register SORTED by number: often (the list view),\n" +
            "- numbers are unique; range queries do not occur; lookup by supplier does not exist.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — drzewo unikalnych kluczy: porządek i unikalność są, ale nie ma gdzie trzymać klienta ani kwoty — a potrzebujemy wartości",
            "`set` — tree of unique keys: order and uniqueness are there, but nowhere to store the client or the amount — and we need values",
          ),
          opt(
            "umap",
            "`unordered_map` — hasz: O(1) po kluczu, ale brak porządku — rejestr musiałby się sortować przy każdym wyświetleniu",
            "`unordered_map` — hash: O(1) by key, but no order — the register would have to be sorted on every display",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: unikalny klucz (numer), wartość (klient, kwota) i iterator już posortowany wg numeru",
            "`map` — key→value tree: unique key (number), value (client, amount) and an iterator already sorted by number",
          ),
          opt(
            "vector",
            "`vector` — tablica: `find` po numerze to przeglądanie (O(n)), a listę posortowaną trzeba by przesuwać przy wstawieniu (O(n))",
            "`vector` — array: `find` by number is a scan (O(n)), and a sorted list would have to shift on insert (O(n))",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "Trzy wymagania naraz: UNIKALNE klucze (numery faktur), WARTOŚCI towarzyszące (klient, kwota) i posortowane WYŚWIETLANIE — " +
          "`map` daje wszystkie trzy: unikalny klucz, wartość i iterator w porządku numerów. `set` ma porządek i unikalność, ale nie trzyma wartości; " +
          "`unordered_map` ma wartości i szybkie wyszukiwanie, ale bez porządku (sortowanie przy każdym wyświetleniu); " +
          "`vector` płaci O(n) za wyszukiwanie i za wstawienie z zachowaniem porządku.",
        en:
          "Three requirements at once: UNIQUE keys (invoice numbers), accompanying VALUES (client, amount) and SORTED display — " +
          "`map` gives all three: a unique key, a value, and an iterator in number order. `set` has order and uniqueness but stores no values; " +
          "`unordered_map` has values and fast lookup but no order (sorting on every display); " +
          "`vector` pays O(n) for lookup and for order-preserving inserts.",
      },
    };
  },
};

// --- membership-choice: jednorazowe tokeny (sprawdź i usuń po użyciu) --------

const oneTimeTokenJunior: TaskVariant = {
  id: "containers.membership.token.junior",
  archetype: "membership-choice",
  domain: "membership",
  level: "junior",
  constraint: "find-and-erase",
  paramSpace: 2, // domena ∈ {reset hasła, jednorazowy kod logowania}
  build: (rng) => {
    const reset = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "junior",
      constraint: "find-and-erase",
      question: {
        pl: reset
          ? "System logowania wysyła jednorazowe kody resetu hasła. Kontener trzyma SAME aktywne tokeny — bez wartości towarzyszących (dane konta leżą w bazie).\n" +
            "Operacje:\n\n" +
            "- `contains(token)` — sprawdzenie przy każdym żądaniu resetu: bardzo często,\n" +
            "- `erase(token)` — usunięcie tokenu po udanym użyciu (kod jednorazowy): często,\n" +
            "- `add(token)` — wygenerowanie nowego kodu: często,\n\n" +
            "Tokeny unikalne; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?"
          : "Serwer udostępnia jednorazowe kody logowania. Kontener trzyma SAME aktywne kody — bez wartości towarzyszących.\n" +
            "Operacje:\n\n" +
            "- `contains(code)` — sprawdzenie przy każdym podejściu: bardzo często,\n" +
            "- `erase(code)` — usunięcie kodu po udanym wejściu (kod jednorazowy): często,\n" +
            "- `add(code)` — wygenerowanie nowego kodu: często,\n\n" +
            "Kody unikalne; kolejność nie ma znaczenia.\n" +
            "Który kontener jest najlepszy?",
        en: reset
          ? "A login system sends one-time password-reset codes. The container holds ONLY the active tokens — no accompanying values (account data lives in the database).\n" +
            "Operations:\n\n" +
            "- `contains(token)` — checked on every reset request: very often,\n" +
            "- `erase(token)` — removing the token after successful use (one-time code): often,\n" +
            "- `add(token)` — generating a new code: often,\n\n" +
            "Tokens are unique; order doesn't matter.\n" +
            "Which container is the best choice?"
          : "A server issues one-time login codes. The container holds ONLY the active codes — no accompanying values.\n" +
            "Operations:\n\n" +
            "- `contains(code)` — checked on every attempt: very often,\n" +
            "- `erase(code)` — removing the code after successful entry (one-time code): often,\n" +
            "- `add(code)` — generating a new code: often,\n\n" +
            "Codes are unique; order doesn't matter.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — drzewo: O(log n) na `contains` i `erase` — poprawne, ale wolniejsze; porządek nie jest potrzebny",
            "`set` — tree: O(log n) for `contains` and `erase` — correct, but slower; the order is not needed",
          ),
          opt(
            "uset",
            "`unordered_set` — zbiór haszujący: O(1) średnio `contains`, `add` i `erase` naraz",
            "`unordered_set` — hash set: O(1) on average for `contains`, `add` and `erase` at once",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde `contains` i `erase` to przeglądanie (O(n))",
            "`vector` — array: every `contains` and `erase` is a scan (O(n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: trzyma wartość, której nikt nie czyta, i działa O(log n)",
            "`map` — key→value tree: stores a value nobody reads and runs O(log n)",
          ),
        ],
        correctId: "uset",
      },
      explanation: {
        pl:
          "Trzy gorące operacje na zbiorze (jest? dodaj? usuń po użyciu?) bez wartości i bez porządku → zbiór haszujący: wszystkie trzy w O(1) średnio. " +
          "Kluczowe słowo: „po udanym użyciu” — usunięcie TOŻ jest gorące, więc zbiór musi obsłużyć trzy operacje naraz, a to robi hasz. " +
          "`set` jest poprawny, ale O(log n) na operację — porządek jest zbędny; `vector` degradowałby się do przeglądu przy każdym żądaniu; " +
          "`map` płaci za wartość, której nikt nie odczyta.",
        en:
          "Three hot operations on a set (here? add? erase after use?) without values and without order → hash set: all three in O(1) on average. " +
          "The key phrase: “after successful use” — removal is ALSO hot, so the set must handle three operations at once, and that is what a hash does. " +
          "`set` is correct but O(log n) per operation — the order is unnecessary; `vector` would degrade to a scan on every request; " +
          "`map` pays for a value nobody reads.",
      },
    };
  },
};

// --- sequence-choice: bufor FIFO nadawca → konsument (dwie gorące końcówki) -

const fifoBufferJunior: TaskVariant = {
  id: "containers.seq.fifo.junior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "junior",
  constraint: "fifo-two-ends",
  paramSpace: 2, // domena ∈ {strumień audio, kolejka zadań demona}
  build: (rng) => {
    const audio = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "junior",
      constraint: "fifo-two-ends",
      question: {
        pl: audio
          ? "Bufor strumienia audio łączy nadawcę z odtwarzaczem. Nadawca dopisuje fragmenty dźwięku na KONIEC, odtwarzacz pobiera ich z POCZĄTKU (ściśle FIFO).\n" +
            "Operacje:\n\n" +
            "- `push(chunk)` — dodanie fragmentu na koniec: bardzo często,\n" +
            "- `pop()` — pobranie fragmentu z początku: bardzo często,\n" +
            "- `front()` — podgląd najbliższego do odtwarzania fragmentu: często,\n" +
            "- usuwanie w środku, dostęp po indeksie i wyszukiwanie: NIE występują,\n" +
            "- bufor osiąga dziesiątki tysięcy elementów — liczy się zwarta pamięć.\n\n" +
            "Który kontener jest najlepszy?"
          : "Kolejka zadań demona łączy producerów z konsumentem. Producerzy dopisują zadania na KONIEC, demon pobiera je z POCZĄTKU (ściśle FIFO).\n" +
            "Operacje:\n\n" +
            "- `push(task)` — dodanie zadania na koniec: bardzo często,\n" +
            "- `pop()` — pobranie zadania z początku: bardzo często,\n" +
            "- `front()` — podgląd najbliższego zadania (monitor): często,\n" +
            "- usuwanie w środku, dostęp po indeksie i wyszukiwanie: NIE występują,\n" +
            "- kolejka osiąga dziesiątki tysięcy elementów — liczy się zwarta pamięć.\n\n" +
            "Który kontener jest najlepszy?",
        en: audio
          ? "An audio stream buffer connects a producer to a player. The producer appends sound chunks at the END, the player takes them from the FRONT (strict FIFO).\n" +
            "Operations:\n\n" +
            "- `push(chunk)` — adding a chunk at the end: very often,\n" +
            "- `pop()` — taking a chunk from the front: very often,\n" +
            "- `front()` — peeking at the chunk up next: often,\n" +
            "- middle erase, indexed access and lookup: do NOT occur,\n" +
            "- the buffer reaches tens of thousands of elements — compact memory matters.\n\n" +
            "Which container is the best choice?"
          : "A daemon task queue connects producers to a consumer. Producers append tasks at the END, the daemon takes them from the FRONT (strict FIFO).\n" +
            "Operations:\n\n" +
            "- `push(task)` — adding a task at the end: very often,\n" +
            "- `pop()` — taking a task from the front: very often,\n" +
            "- `front()` — peeking at the next task (monitoring): often,\n" +
            "- middle erase, indexed access and lookup: do NOT occur,\n" +
            "- the queue reaches tens of thousands of elements — compact memory matters.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: `pop()` z początku przesuwa wszystkie elementy (O(n)) — przy tysiącach operacji na sekundę to koszt nie do przyjęcia",
            "`vector` — array: `pop()` from the front shifts every element (O(n)) — at thousands of operations per second that is unacceptable",
          ),
          opt(
            "deque",
            "`deque` — kolejka dwustronna: O(1) `push_back`, `pop_front` i `front`, plus zwarta pamięć",
            "`deque` — double-ended queue: O(1) `push_back`, `pop_front` and `front`, plus compact memory",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: O(1) na obu końcach, ale każdy element płaci dwa wskaźniki — przy dziesiątkach tysięcy buforowanych elementów pamięć rośnie",
            "`list` — doubly-linked list: O(1) at both ends, but every element pays two pointers — with tens of thousands of buffered elements memory grows",
          ),
          opt(
            "pq",
            "`priority_queue` — kopiec: przestawia zadania wg priorytetu, a tu kolejność to ścisłe FIFO",
            "`priority_queue` — heap: reorders tasks by priority, but here the order is strict FIFO",
          ),
        ],
        correctId: "deque",
      },
      explanation: {
        pl:
          "Ścisłe FIFO na dwóch końcach + podgląd przodu + zwarta pamięć → `deque`: O(1) na obu operacjach końcowych. " +
          "`vector` płaci O(n) za każde `pop()` z początku (przesunięcie całej tablicy); `list` też ma O(1) na końcach, " +
          "ale wskaźniki przy każdym elemencie rozdmuchują pamięć przy dziesiątkach tysięcy elementów; " +
          "`priority_queue` zmienia semantykę (priorytety zamiast kolejności nadejścia).",
        en:
          "Strict FIFO at both ends + front peek + compact memory → `deque`: O(1) for both end operations. " +
          "`vector` pays O(n) for every `pop()` from the front (shifting the whole array); `list` also has O(1) at both ends, " +
          "but per-element pointers balloon memory at tens of thousands of elements; " +
          "`priority_queue` changes the semantics (priorities instead of arrival order).",
      },
    };
  },
};

// --- scenario-choice: ewidencja magazynowa (wyszukiwanie + raport porządkowy) -

const warehouseMid: TaskVariant = {
  id: "containers.scenario.warehouse.mid",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "mid",
  constraint: "lookup-plus-sorted-report",
  paramSpace: 2, // domena ∈ {magazyn części, magazyn zapasowy sklepu}
  build: (rng) => {
    const parts = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "mid",
      constraint: "lookup-plus-sorted-report",
      question: {
        pl: parts
          ? "Magazyn części prowadzi ewidencję stanów. Każdy obiekt to `StockItem(partId, name, qty)` — pod kluczem `partId` (numer części) trzymana jest pozycja z ilością.\n" +
            "Operacje:\n\n" +
            "- `adjust(partId, qty)` — korekta stanu po każdej dostawie lub wydaniu: często,\n" +
            "- `find(partId)` — wyszukiwanie pozycji po numerze części: często,\n" +
            "- `report()` — com miesiąc pełne przejście kontenera i wydruk stanów POSORTOWANYCH wg numeru części (kolejność klucza): często,\n" +
            "- zapytania zakresowe i usuwanie pojedynczych pozycji: nie występują.\n\n" +
            "Który kontener jest najlepszy?"
          : "Magazyn zapasowy sklepu prowadzi inwentarz. Każdy obiekt to `StockEntry(sku, name, qty)` — pod kluczem `sku` (kod towaru) trzymana jest pozycja z ilością.\n" +
            "Operacje:\n\n" +
            "- `adjust(sku, qty)` — korekta stanu: często,\n" +
            "- `find(sku)` — wyszukiwanie po kodzie towaru: często,\n" +
            "- `report()` — com miesiąc pełne przejście i wydruk inwentarza POSORTOWANEGO wg kodu (kolejność klucza): często,\n" +
            "- zapytania zakresowe i usuwanie pojedynczych pozycji: nie występują.\n\n" +
            "Który kontener jest najlepszy?",
        en: parts
          ? "A parts warehouse keeps stock records. Each object is a `StockItem(partId, name, qty)` — the key `partId` (part number) maps to the entry with its quantity.\n" +
            "Operations:\n\n" +
            "- `adjust(partId, qty)` — adjusting stock after every delivery or issue: often,\n" +
            "- `find(partId)` — lookup by part number: often,\n" +
            "- `report()` — once a month, a full walk over the container and a stock printout SORTED by part number (key order): often,\n" +
            "- range queries and removing single entries: do not occur.\n\n" +
            "Which container is the best choice?"
          : "A shop stockroom keeps an inventory. Each object is a `StockEntry(sku, name, qty)` — the key `sku` (product code) maps to the entry with its quantity.\n" +
            "Operations:\n\n" +
            "- `adjust(sku, qty)` — adjusting stock: often,\n" +
            "- `find(sku)` — lookup by product code: often,\n" +
            "- `report()` — once a month, a full walk and an inventory printout SORTED by code (key order): often,\n" +
            "- range queries and removing single entries: do not occur.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — hasz: O(1) po kluczu, ale brak porządku — com miesiąc raport musiałby się sortować (O(n log n))",
            "`unordered_map` — hash: O(1) by key, but no order — the monthly report would have to be sorted (O(n log n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: unikalny klucz (numer części), wartość (ilość) i iterator już posortowany wg klucza — raport to zwykłe przejście",
            "`map` — key→value tree: unique key (part number), value (quantity) and an iterator already sorted by key — the report is a plain walk",
          ),
          opt(
            "vector",
            "`vector` — tablica: `find` to przeglądanie (O(n)), a raport wg porządku wymagałby sortowania",
            "`vector` — array: `find` is a scan (O(n)), and an ordered report would require sorting",
          ),
          opt(
            "set",
            "`set` — drzewo unikalnych kluczy: porządek jest, ale nie ma gdzie trzymać ilości — a potrzebujemy wartości",
            "`set` — tree of unique keys: order is there, but nowhere to store the quantity — and we need values",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "Dwa wymagania naraz: szybkie wyszukiwanie po kluczu ORAZ posortowane wyświetlanie/raport. `map` daje obie rzeczy w jednej strukturze: " +
          "O(log n) wyszukiwanie i iterator w porządku kluczy. `unordered_map` jest szybszy w wyszukiwaniu, ale wyrzuca porządek — raport płaci sortowaniem; " +
          "`set` nie ma gdzie trzymać ilości; `vector` płaci O(n) za wyszukiwanie i za utrzymanie porządku przy wstawianiu.",
        en:
          "Two requirements at once: fast lookup by key AND a sorted display/report. `map` gives both in one structure: " +
          "O(log n) lookup and an iterator in key order. `unordered_map` is faster at lookup but throws away order — the report pays for sorting; " +
          "`set` has nowhere to store the quantity; `vector` pays O(n) for lookup and for keeping order on insert.",
      },
    };
  },
};

// --- sequence-choice: okno ruchome (dwie końce + dostęp po pozycji) ---------

const slidingWindowMid: TaskVariant = {
  id: "containers.seq.window.mid",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "mid",
  constraint: "sliding-window-index",
  paramSpace: 2, // domena ∈ {statystyka sieci, metryki gry}
  build: (rng) => {
    const net = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "mid",
      constraint: "sliding-window-index",
      question: {
        pl: net
          ? "Monitor sieci liczy statystyki z okna ruchomego: trzyma wyniki z N NAJNOWSZSZYCH pakietów. Nowe pakiety dopisywane są na KONIEC; gdy okno się przepełnia, najstarszy wynik znika z POCZĄTKU.\n" +
            "Operacje:\n\n" +
            "- `push(sample)` — dodanie nowego wyniku: bardzo często,\n" +
            "- `evictOldest()` — usunięcie najstarszego przy przepełnieniu: bardzo często,\n" +
            "- `oldest()` — podgląd najstarszego wyniku w oknie (nagłówek statystyk): często,\n" +
            "- `at(k)` — odczytanie wyniku numer k od początku okna (oś wykresu): często,\n\n" +
            "Okno ma ustalony rozmiar N.\n" +
            "Który kontener jest najlepszy?"
          : "Farma renderująca liczy metryki z okna ruchomego: trzyma czasy renderowania N NAJNOWSZSZYCH klatek. Nowe klatki dopisywane są na KONIEC; przy przepełnieniu najstarsza klatka znika z POCZĄTKU.\n" +
            "Operacje:\n\n" +
            "- `push(frameTime)` — dodanie nowego czasu: bardzo często,\n" +
            "- `evictOldest()` — usunięcie najstarszego przy przepełnieniu: bardzo często,\n" +
            "- `oldest()` — podgląd najstarszego czasu (nagłówek statystyk): często,\n" +
            "- `at(k)` — odczytanie czasu renderowania klatki numer k (oś wykresu): często,\n\n" +
            "Okno ma ustalony rozmiar N.\n" +
            "Który kontener jest najlepszy?",
        en: net
          ? "A network monitor computes statistics from a sliding window: it keeps the results of the N NEWEST packets. New packets are appended at the END; when the window overflows, the oldest result disappears from the FRONT.\n" +
            "Operations:\n\n" +
            "- `push(sample)` — adding a new result: very often,\n" +
            "- `evictOldest()` — removing the oldest on overflow: very often,\n" +
            "- `oldest()` — peeking at the oldest result in the window (statistics header): often,\n" +
            "- `at(k)` — reading result number k from the start of the window (the chart axis): often,\n\n" +
            "The window has a fixed size N.\n" +
            "Which container is the best choice?"
          : "A render farm computes metrics from a sliding window: it keeps the render times of the N NEWEST frames. New frames are appended at the END; on overflow the oldest frame disappears from the FRONT.\n" +
            "Operations:\n\n" +
            "- `push(frameTime)` — adding a new time: very often,\n" +
            "- `evictOldest()` — removing the oldest on overflow: very often,\n" +
            "- `oldest()` — peeking at the oldest time (statistics header): often,\n" +
            "- `at(k)` — reading the render time of frame number k (the chart axis): often,\n\n" +
            "The window has a fixed size N.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: `evictOldest()` z początku to przesunięcie całej tablicy (O(n))",
            "`vector` — array: `evictOldest()` from the front shifts the whole array (O(n))",
          ),
          opt(
            "deque",
            "`deque` — kolejka dwustronna: O(1) `push_back`, `pop_front`, `front` ORAZ dostęp po pozycji `at(k)`",
            "`deque` — double-ended queue: O(1) `push_back`, `pop_front`, `front` AND indexed access `at(k)`",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: O(1) na końcach, ale BEZ dostępu po pozycji — oś wykresu degradowałaby się do O(n)",
            "`list` — doubly-linked list: O(1) at the ends, but NO positional access — the chart axis would degrade to O(n)",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: narzuca porządek po kluczu i unikalne klucze — to nie te wymagania",
            "`map` — key→value tree: imposes key order and unique keys — not these requirements",
          ),
        ],
        correctId: "deque",
      },
      explanation: {
        pl:
          "Okno ruchome to dwie gorące operacje na przeciwnych końcach (dodaj na końcu, usuń z początku) PLUS dostęp po pozycji (oś wykresu) — " +
          "tylko `deque` daje wszystkie trzy: O(1) na końcach i indeksowanie. `vector` płaci O(n) za usuwanie z początku; " +
          "`list` nie ma dostępu po pozycji; `map` wprowadza ograniczenia (unikalne klucze, porządek kluczowy), których okno nie ma.",
        en:
          "A sliding window means two hot operations at opposite ends (add at the end, remove from the front) PLUS positional access (the chart axis) — " +
          "only `deque` gives all three: O(1) at both ends and indexing. `vector` pays O(n) for front removal; " +
          "`list` has no positional access; `map` introduces constraints (unique keys, key order) the window does not have.",
      },
    };
  },
};

// --- scenario-choice: liczniki przy kluczu (rate limiting, statystyki) ------

const countersMid: TaskVariant = {
  id: "containers.scenario.counters.mid",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "mid",
  constraint: "counters-by-key",
  paramSpace: 2, // domena ∈ {limity wywołań API, statystyka odwiedzin}
  build: (rng) => {
    const api = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "mid",
      constraint: "counters-by-key",
      question: {
        pl: api
          ? "Serwer API egzekwuje limity wywołań dla klientów. Pod kluczem `clientId` trzymana jest liczba wywołań w bieżącym oknie czasowym.\n" +
            "Operacje:\n\n" +
            "- `increment(clientId)` — zwiększenie licznika przy każdym żądaniu: bardzo często (dziesiątki tysięcy na sekundę),\n" +
            "- `get(clientId)` — odczyt licznika przy ocenie, czy limit został przekroczony: bardzo często,\n" +
            "- `reset(clientId)` — wyzerowanie licznika po upływie okna: rzadko (raz na okno na klienta),\n\n" +
            "Klucze unikalne; kolejność nie ma znaczenia; nie ma raportów sortowanych.\n" +
            "Który kontener jest najlepszy?"
          : "Statystyka odwiedzin liczy wejścia na strony. Pod kluczem `url` trzymana jest liczba wejść w bieżącej dobę.\n" +
            "Operacje:\n\n" +
            "- `increment(url)` — zwiększenie licznika przy każdym wejściu: bardzo często,\n" +
            "- `get(url)` — odczyt licznika przy wyświetlaniu statystyk: często,\n" +
            "- `reset(url)` — wyzerowanie licznika na nową dobę: rzadko,\n\n" +
            "Klucze unikalne; kolejność nie ma znaczenia; nie ma raportów sortowanych.\n" +
            "Który kontener jest najlepszy?",
        en: api
          ? "An API server enforces call limits for clients. The key `clientId` maps to the number of calls in the current time window.\n" +
            "Operations:\n\n" +
            "- `increment(clientId)` — bumping the counter on every request: very often (tens of thousands per second),\n" +
            "- `get(clientId)` — reading the counter to check the limit: very often,\n" +
            "- `reset(clientId)` — zeroing the counter after the window passes: rarely (once per window per client),\n\n" +
            "Keys are unique; order does not matter; there are no sorted reports.\n" +
            "Which container is the best choice?"
          : "Visit statistics count page entries. The key `url` maps to the number of entries in the current day.\n" +
            "Operations:\n\n" +
            "- `increment(url)` — bumping the counter on every entry: very often,\n" +
            "- `get(url)` — reading the counter when rendering statistics: often,\n" +
            "- `reset(url)` — zeroing the counter for the new day: rarely,\n\n" +
            "Keys are unique; order does not matter; there are no sorted reports.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — tablica haszująca klucz→licznik: O(1) średnio `increment` i `get` po kluczu",
            "`unordered_map` — hash key→counter table: O(1) on average for `increment` and `get` by key",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: O(log n) na operację — poprawne, ale porządek jest zbędny (nikt nie czyta liczników w porządku)",
            "`map` — key→value tree: O(log n) per operation — correct, but the order is unnecessary (nobody reads counters in order)",
          ),
          opt(
            "uset",
            "`unordered_set` — zbiór: trzyma samą obecność, nie ma gdzie schować LICZNIKA — a licznik to wartość",
            "`unordered_set` — set: holds presence only, nowhere to store the COUNTER — and the counter is a value",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde `increment` i `get` to przeglądanie w poszukiwaniu klucza (O(n))",
            "`vector` — array: every `increment` and `get` scans for the key (O(n))",
          ),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Kluczowe jest „licznik PRZY kluczu”: operacje po kluczu (zwiększ, odczytaj, wyzeruj) + wartość liczbowa + brak porządku → " +
          "tablica haszująca klucz→wartość, O(1) średnio. `uset` odpada, bo trzyma tylko obecność — a potrzebna jest wartość (licznik); " +
          "`map` płaci O(log n) za porządek, którego nikt nie używa; `vector` degraduje się do przeglądu przy każdym żądaniu.",
        en:
          "The key phrase is “a counter BY KEY”: keyed operations (bump, read, zero) + a numeric value + no order → " +
          "a hash key→value table, O(1) on average. `uset` is out because it holds presence only — and we need a value (the counter); " +
          "`map` pays O(log n) for an order nobody uses; `vector` degrades to a scan on every request.",
      },
    };
  },
};

// --- membership-choice: oceny i czasy z duplikatami (statystyki porządkowe) --

const gradesMid: TaskVariant = {
  id: "containers.membership.grades.mid",
  archetype: "membership-choice",
  domain: "membership",
  level: "mid",
  constraint: "ordered-stats",
  paramSpace: 2, // domena ∈ {oceny z testów, czasy odpowiedzi serwerów}
  build: (rng) => {
    const school = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "mid",
      constraint: "ordered-stats",
      question: {
        pl: school
          ? "Szkolny system ocen trzyma oceny z testów. Każdy obiekt to `Grade(subject, value)` — ten sam przedmiot może pojawić się wielokrotnie i TO jest poprawne (każda ocena to osobny wpis).\n" +
            "Operacje:\n\n" +
            "- `add(grade)` — dodanie oceny: często,\n" +
            "- `report()` — pełne przejście kontenera i wydruk ocen POSORTOWANYCH wg przedmiotu: często (przy każdym raporcie),\n" +
            "- liczenie średniej: przy każdym raporcie (zwykłe przejście kontenera),\n" +
            "- wyszukiwanie po id i usuwanie pojedynczych ocen: NIE występują.\n\n" +
            "Który kontener jest najlepszy?"
          : "System monitoringu serwerów trzyma czasy odpowiedzi. Każdy obiekt to `Sample(serverId, latencyMs)` — ten sam serwer może pojawić się wielokrotnie i TO jest poprawne (każdy pomiar to osobny wpis).\n" +
            "Operacje:\n\n" +
            "- `add(sample)` — dodanie pomiaru: bardzo często (tysiące na sekundę),\n" +
            "- `report()` — pełne przejście i wydruk czasów POSORTOWANYCH wg serwera: często,\n" +
            "- liczenie średniej i maksimum: przy każdym raporcie (przejście kontenera),\n" +
            "- wyszukiwanie po id i usuwanie pojedynczych pomiarów: NIE występują.\n\n" +
            "Który kontener jest najlepszy?",
        en: school
          ? "A school grading system keeps test grades. Each object is a `Grade(subject, value)` — the same subject may appear many times and THAT is correct (every grade is a separate entry).\n" +
            "Operations:\n\n" +
            "- `add(grade)` — adding a grade: often,\n" +
            "- `report()` — a full walk over the container and a printout of grades SORTED by subject: often (on every report),\n" +
            "- computing the average: with every report (a plain walk),\n" +
            "- lookup by id and removing single grades: do NOT occur.\n\n" +
            "Which container is the best choice?"
          : "A server-monitoring system keeps response times. Each object is a `Sample(serverId, latencyMs)` — the same server may appear many times and THAT is correct (every measurement is a separate entry).\n" +
            "Operations:\n\n" +
            "- `add(sample)` — adding a measurement: very often (thousands per second),\n" +
            "- `report()` — a full walk and a printout of times SORTED by server: often,\n" +
            "- computing the average and the maximum: with every report (a walk over the container),\n" +
            "- lookup by id and removing single measurements: do NOT occur.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — odrzuca duplikaty: drugie i kolejne wystąpienia tej samej pary znikną, a raport i średnia ich potrzebują",
            "`set` — rejects duplicates: the second and later occurrences of the same pair disappear, and the report and the average need them",
          ),
          opt(
            "mset",
            "`multiset` — drzewo z duplikatami: wstawienie O(log n) od razu utrzymuje porządek, a raport i statystyki to zwykłe przejście",
            "`multiset` — tree with duplicates: an O(log n) insert keeps the order immediately, and the report and stats are a plain walk",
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
          "Porządek + DUPLIKATY + statystyki (średnia, raport) bez wyszukiwania → `multiset`: wstawienie O(log n) od razu trzyma sort, " +
          "a przejście kontenera liczy statystyki bez sortowania. `set` odrzuca duplikaty — to inna semantyka niż „każdy pomiar osobno”; " +
          "`vector` oszczędza na wstawieniu, ale płaci sortowaniem przy każdym raporcie; `unordered_map` nie ma porządku w ogóle. " +
          "Gdyby pary miały być unikalne i tylko liczone — `map` z licznikiem.",
        en:
          "Order + DUPLICATES + statistics (average, report) without lookup → `multiset`: an O(log n) insert keeps the order immediately, " +
          "and walking the container computes stats without sorting. `set` rejects duplicates — different semantics than “every measurement on its own”; " +
          "`vector` saves on inserts but pays with a sort on every report; `unordered_map` has no order at all. " +
          "If the pairs had to be unique and merely counted — a `map` with counters.",
      },
    };
  },
};

// --- sequence-choice: zmiana kolejności w znane miejsce (splice) ------------

const reorderMid: TaskVariant = {
  id: "containers.seq.reorder.mid",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "mid",
  constraint: "reorder-by-iterator",
  paramSpace: 2, // domena ∈ {playlist muzyczna, album zdjęciowy}
  build: (rng) => {
    const music = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "mid",
      constraint: "reorder-by-iterator",
      question: {
        pl: music
          ? "Edytor playlist przestawia utwory w nową kolejność. Użytkownik często przenosi utwór w inne miejsce listy — znamy iterator do miejsca źródłowego i do miejsca docelowego.\n" +
            "Operacje:\n\n" +
            "- `move(fromIter, toIter)` — przeniesienie utworu w inne miejsce: bardzo często,\n" +
            "- `insertAt(iter, track)` — wstawienie utworu w znane miejsce: często,\n" +
            "- dostęp po indeksie i wyszukiwanie po id: NIE występują;\n" +
            "- moduł podglądu trzyma WSKAŹNIKI do utworów podczas edycji — nie mogą zwisnąć.\n\n" +
            "Który kontener jest najlepszy?"
          : "Edytor albumu zdjęciowego przestawia kadry w nową kolejność. Użytkownik często przenosi kadrę w inne miejsce albumu — znamy iterator do miejsca źródłowego i docelowego.\n" +
            "Operacje:\n\n" +
            "- `move(fromIter, toIter)` — przeniesienie kadru: bardzo często,\n" +
            "- `insertAt(iter, photo)` — wstawienie kadru w znane miejsce: często,\n" +
            "- dostęp po indeksie i wyszukiwanie po id: NIE występują;\n" +
            "- moduł podglądu trzyma WSKAŹNIKI do kadrów podczas edycji — nie mogą zwisnąć.\n\n" +
            "Który kontener jest najlepszy?",
        en: music
          ? "A playlist editor rearranges tracks into a new order. The user often moves a track to another spot in the list — we hold an iterator to the source spot and to the target spot.\n" +
            "Operations:\n\n" +
            "- `move(fromIter, toIter)` — moving a track elsewhere: very often,\n" +
            "- `insertAt(iter, track)` — inserting a track at a known spot: often,\n" +
            "- indexed access and lookup by id: do NOT occur;\n" +
            "- the preview module holds POINTERS to tracks during editing — they must not dangle.\n\n" +
            "Which container is the best choice?"
          : "A photo-album editor rearranges photos into a new order. The user often moves a photo to another spot in the album — we hold an iterator to the source spot and the target spot.\n" +
            "Operations:\n\n" +
            "- `move(fromIter, toIter)` — moving a photo elsewhere: very often,\n" +
            "- `insertAt(iter, photo)` — inserting a photo at a known spot: often,\n" +
            "- indexed access and lookup by id: do NOT occur;\n" +
            "- the preview module holds POINTERS to photos during editing — they must not dangle.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: przeniesienie w środek to usunięcie + wstawienie z przesunięciem elementów (O(n)) i realokacja unieważnia wskaźniki",
            "`vector` — array: moving to the middle is erase + insert with element shifting (O(n)) and reallocation invalidates pointers",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: `splice` przenosi węzły BEZ kopiowania, wstawienie w znane miejsce O(1), wskaźniki i iteratory zostają ważne",
            "`list` — doubly-linked list: `splice` moves nodes WITHOUT copying, insert at a known spot O(1), pointers and iterators stay valid",
          ),
          opt(
            "deque",
            "`deque` — kontenery blokowe: wstawienie/usunięcie w środku O(n), brak trwałych wskaźników do elementów",
            "`deque` — chunked containers: middle insert/erase O(n), no stable pointers to elements",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: narzuca porządek po kluczu i unikalne klucze — kolejność to kolejność edycji, nie klucz",
            "`map` — key→value tree: imposes key order and unique keys — the order here is the editing order, not a key",
          ),
        ],
        correctId: "list",
      },
      explanation: {
        pl:
          "Kluczowe jest „przenoszenie w znane miejsce”: mamy iteratory do źródła i celu, więc `list` robi to przez `splice` — " +
          "przeniesienie węzłów bez kopiowania elementów, w O(1). `vector` przesuwa elementy i realokuje (wskaźniki zwisają); " +
          "`deque` też przesuwa w środku (O(n)); `map` narzuca porządek kluczowy, a tutaj liczy się kolejność edycji.",
        en:
          "The key is “moving to a known spot”: we hold iterators to the source and the target, so `list` does it via `splice` — " +
          "moving nodes without copying elements, in O(1). `vector` shifts elements and reallocates (pointers dangle); " +
          "`deque` also shifts in the middle (O(n)); `map` imposes key order, but here the editing order is what counts.",
      },
    };
  },
};

// --- scenario-choice: tabela routingu (najdłuższy pasujący prefiks = zakres) -

const routingSenior: TaskVariant = {
  id: "containers.scenario.routing.senior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "senior",
  constraint: "prefix-range-lookup",
  paramSpace: 2, // domena ∈ {tablica routingu IP, reguły uprawnień ze ścieżek}
  build: (rng) => {
    const ip = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "senior",
      constraint: "prefix-range-lookup",
      question: {
        pl: ip
          ? "Router utrzymuje tablicę routingu. Każdy obiekt to `Route(prefix, nextHop, metric)` — pod kluczem `prefix` (np. `10.0.0.0/8`) trzymana jest trasa.\n" +
            "Operacje:\n\n" +
            "- `lookup(ip)` — znalezienie NAJDŁUŻSZEGO pasującego prefiksu dla adresu (w porządku prefiksów to zapytanie zakresowe): bardzo często (tysiące na sekundę),\n" +
            "- `update(prefix, route)` — dodanie lub zmiana trasy: często,\n" +
            "- `remove(prefix)` — usunięcie trasy: rzadko,\n\n" +
            "Prefiksy unikalne; pełna iteracja po tabeli: rzadko (audyt).\n" +
            "Który kontener jest najlepszy?"
          : "System uprawnień trzyma reguły dla ścieżek. Każdy obiekt to `Rule(pathPrefix, role, allow)` — pod kluczem prefiksem ścieżki trzymana jest reguła.\n" +
            "Operacje:\n\n" +
            "- `lookup(path)` — znalezienie reguły dla ścieżki: najdłuższy pasujący prefiks (w porządku prefiksów to zapytanie zakresowe): bardzo często,\n" +
            "- `update(prefix, rule)` — dodanie lub zmiana reguły: często,\n" +
            "- `remove(prefix)` — usunięcie reguły: rzadko,\n\n" +
            "Prefiksy unikalne; pełna iteracja: rzadko (audyt).\n" +
            "Który kontener jest najlepszy?",
        en: ip
          ? "A router maintains a routing table. Each object is a `Route(prefix, nextHop, metric)` — the key `prefix` (e.g. `10.0.0.0/8`) maps to the route.\n" +
            "Operations:\n\n" +
            "- `lookup(ip)` — finding the LONGEST matching prefix for an address (in prefix order this is a range query): very often (thousands per second),\n" +
            "- `update(prefix, route)` — adding or changing a route: often,\n" +
            "- `remove(prefix)` — removing a route: rarely,\n\n" +
            "Prefixes are unique; a full table walk: rare (audit).\n" +
            "Which container is the best choice?"
          : "An access-control system keeps rules for paths. Each object is a `Rule(pathPrefix, role, allow)` — the key is a path prefix mapping to the rule.\n" +
            "Operations:\n\n" +
            "- `lookup(path)` — finding the rule for a path: the longest matching prefix (in prefix order this is a range query): very often,\n" +
            "- `update(prefix, rule)` — adding or changing a rule: often,\n" +
            "- `remove(prefix)` — removing a rule: rarely,\n\n" +
            "Prefixes are unique; a full walk: rare (audit).\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — hasz: O(1) po DOKŁADNYM kluczu, ale „najdłuższy pasujący prefiks” to zapytanie ZAKRESOWE — bez porządku degraduje się do przeglądu",
            "`unordered_map` — hash: O(1) for an EXACT key, but “the longest matching prefix” is a RANGE query — without order it degrades to a scan",
          ),
          opt(
            "map",
            "`map` — drzewo uporządkowane: dokładne wyszukiwanie O(log n) ORAZ zakresy przez `lower_bound`/`upper_bound` w O(log n + k) — najdłuższy prefiks to zakres",
            "`map` — ordered tree: exact lookup O(log n) AND ranges via `lower_bound`/`upper_bound` in O(log n + k) — the longest prefix is a range",
          ),
          opt(
            "vector",
            "`vector` — tablica: każde `lookup` to przeglądanie wszystkich tras (O(n))",
            "`vector` — array: every `lookup` scans all routes (O(n))",
          ),
          opt(
            "set",
            "`set` — drzewo unikalnych kluczy: zakresy by działały, ale nie ma gdzie trzymać trasy ani reguły — a potrzebujemy wartości",
            "`set` — tree of unique keys: ranges would work, but nowhere to store the route or the rule — and we need values",
          ),
        ],
        correctId: "map",
      },
      explanation: {
        pl:
          "„Najdłuższy pasujący prefiks” to zapytanie ZAKRESOWE w porządku prefiksów — `map` robi je przez `lower_bound`/`upper_bound` " +
          "w O(log n + k), a dokładne wyszukiwanie po kluczu to O(log n). `unordered_map` ma O(1) po dokładnym kluczu, ale rodzina prefiksów " +
          "pasujących do adresu wymaga porządku — bez niego pełny przegląd. `set` nie ma gdzie trzymać wartości (trasa, reguła). " +
          "To ten sam mechanizm co zapytania zakresowe na znacznikach czasu — tylko kluczem jest prefiks, nie czas.",
        en:
          "“The longest matching prefix” is a RANGE query in prefix order — `map` does it via `lower_bound`/`upper_bound` " +
          "in O(log n + k), and exact lookup by key is O(log n). `unordered_map` has O(1) for an exact key, but the family of prefixes " +
          "matching an address requires order — without it, a full scan. `set` has nowhere to store the value (the route, the rule). " +
          "It is the same mechanism as range queries on timestamps — only the key is a prefix instead of time.",
      },
    };
  },
};

// --- scenario-choice: store dużej przepustowości (średnie O(1) wystarcza) -----

const storeSenior: TaskVariant = {
  id: "containers.scenario.store.senior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "senior",
  constraint: "throughput-average-ok",
  paramSpace: 2, // domena ∈ {sesje użytkowników, flagi funkcji}
  build: (rng) => {
    const sessions = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "senior",
      constraint: "throughput-average-ok",
      question: {
        pl: sessions
          ? "Serwer aplikacji trzyma sesje użytkowników w pamięci. Pod kluczem `userId` trzymana jest sesja.\n" +
            "Operacje:\n\n" +
            "- `get(userId)` — odczyt sesji przy KAŻDYM żądaniu: bardzo często (miliony na godzinę),\n" +
            "- `put(userId, session)` — dodanie lub podmiana sesji: bardzo często,\n" +
            "- `evict(userId)` — usunięcie wygasłej sesji: często,\n\n" +
            "Klucze unikalne; kolejność nie ma znaczenia; NIE MA twardego wymogu czasu — liczy się przepustowość średnia, " +
            "przypadek najgorszy nie jest analizowany (brak systemów czasu rzeczywistego).\n" +
            "Który kontener jest najlepszy?"
          : "System flag funkcji (feature flags) trzyma ustawienia. Pod kluczem `name` trzymana jest flaga.\n" +
            "Operacje:\n\n" +
            "- `get(name)` — odczyt flagi przy KAŻDYM żądaniu (decyzja, czy funkcja jest włączona): bardzo często,\n" +
            "- `put(name, flag)` — dodanie lub zmiana flagi: często,\n" +
            "- `evict(name)` — usunięcie wycofanej flagi: rzadko,\n\n" +
            "Klucze unikalne; kolejność nie ma znaczenia; NIE MA twardego wymogu czasu — wystarczy średnie O(1). " +
            "Przypadek najgorszy nie jest analizowany.\n" +
            "Który kontener jest najlepszy?",
        en: sessions
          ? "An application server keeps user sessions in memory. The key `userId` maps to the session.\n" +
            "Operations:\n\n" +
            "- `get(userId)` — reading the session on EVERY request: very often (millions per hour),\n" +
            "- `put(userId, session)` — adding or replacing a session: very often,\n" +
            "- `evict(userId)` — removing an expired session: often,\n\n" +
            "Keys are unique; order does not matter; there is NO hard time requirement — average throughput is what counts, " +
            "the worst case is not analyzed (no real-time systems).\n" +
            "Which container is the best choice?"
          : "A feature-flag system keeps the settings. The key `name` maps to the flag.\n" +
            "Operations:\n\n" +
            "- `get(name)` — reading the flag on EVERY request (deciding whether a feature is on): very often,\n" +
            "- `put(name, flag)` — adding or changing a flag: often,\n" +
            "- `evict(name)` — removing a retired flag: rarely,\n\n" +
            "Keys are unique; order does not matter; there is NO hard time requirement — average O(1) suffices. " +
            "The worst case is not analyzed.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — tablica haszująca: O(1) ŚREDNIO na get/put/evict — przy braku wymogu gwarancji daje najlepszą przepustowość",
            "`unordered_map` — hash table: O(1) ON AVERAGE for get/put/evict — with no guarantee requirement it gives the best throughput",
          ),
          opt(
            "map",
            "`map` — drzewo zrównoważone: gwarantowane O(log n), ale płaci się za granicę, której nikt nie żąda, i za porządek, którego nikt nie czyta",
            "`map` — balanced tree: guaranteed O(log n), but you pay for a bound nobody asks for and an order nobody reads",
          ),
          opt(
            "vector",
            "`vector` — tablica: wyszukiwanie po kluczu to przeglądanie (O(n))",
            "`vector` — array: lookup by key is a scan (O(n))",
          ),
          opt(
            "list",
            "`list` — lista: to samo — O(n) na wyszukiwanie po kluczu",
            "`list` — list: the same — O(n) for lookup by key",
          ),
        ],
        correctId: "umap",
      },
      explanation: {
        pl:
          "Skoro wymagana jest PRZEPUSTOWNOŚĆ średnia, a nie gwarancja przypadku najgorszego — tablica haszująca wygrywa: " +
          "O(1) średnio na każdą z trzech gorących operacji. `map` daje gwarancję O(log n) dla KAŻDEJ operacji, ale tutaj nikt o nią nie prosi — " +
          "płacilibyśmy za granicę i porządek, których scenario nie używa. To lustrzane odbicie zadania o sterowniku w czasie rzeczywistym: " +
          "tam twardy wymóg czasu wybiera drzewo, tutaj przepustowość wybiera hasz.",
        en:
          "Since average THROUGHPUT is what is required, not a worst-case guarantee — the hash table wins: " +
          "O(1) on average for each of the three hot operations. `map` gives a guaranteed O(log n) for EVERY operation, but here nobody asks for it — " +
          "we would pay for a bound and an order the scenario does not use. It is the mirror image of the real-time controller task: " +
          "there a hard time requirement picks the tree, here throughput picks the hash.",
      },
    };
  },
};

// --- sequence-choice: pula encji (dostęp po indeksie + usuwanie przez zamianę)

const entityPoolSenior: TaskVariant = {
  id: "containers.seq.pool.senior",
  archetype: "sequence-choice",
  domain: "sequence",
  level: "senior",
  constraint: "index-erase-swap",
  paramSpace: 2, // domena ∈ {system cząstek, encje gry}
  build: (rng) => {
    const particles = rng() < 0.5;
    return {
      archetype: "sequence-choice",
      domain: "sequence",
      level: "senior",
      constraint: "index-erase-swap",
      question: {
        pl: particles
          ? "System cząstek symuluje wybuch. Każdy obiekt to `Particle(pos, velocity, life)` — kolejność NIE ma znaczenia (wszystkie cząstki są równorzędne).\n" +
            "Operacje:\n\n" +
            "- `spawn()` — dodanie cząstki: bardzo często (tysiące na klatkę),\n" +
            "- `at(i)` — dostęp po INDEKSIE do cząstki numer i (renderowanie, kolizje): BARDZO często,\n" +
            "- `kill(i)` — zabicie cząstki POD INDEKSEM i (znamy jej indeks, nie iterator): często,\n" +
            "- wyszukiwanie po id: NIE występuje.\n\n" +
            "Który kontener jest najlepszy?"
          : "Farma obiektów gry trzyma aktywne encje. Każdy obiekt to `Entity(id, type, state)` — kolejność NIE ma znaczenia.\n" +
            "Operacje:\n\n" +
            "- `spawn()` — dodanie encji: bardzo często,\n" +
            "- `at(i)` — dostęp po INDEKSIE do encji numer i (logika tury, siatka sąsiedztwa): BARDZO często,\n" +
            "- `kill(i)` — usunięcie encji POD INDEKSEM i: często,\n" +
            "- wyszukiwanie po id: NIE występuje.\n\n" +
            "Który kontener jest najlepszy?",
        en: particles
          ? "A particle system simulates an explosion. Each object is a `Particle(pos, velocity, life)` — order does NOT matter (all particles are equal).\n" +
            "Operations:\n\n" +
            "- `spawn()` — adding a particle: very often (thousands per frame),\n" +
            "- `at(i)` — INDEXED access to particle number i (rendering, collisions): VERY often,\n" +
            "- `kill(i)` — killing the particle AT INDEX i (we know its index, not an iterator): often,\n" +
            "- lookup by id: does NOT occur.\n\n" +
            "Which container is the best choice?"
          : "A game object farm holds active entities. Each object is an `Entity(id, type, state)` — order does NOT matter.\n" +
            "Operations:\n\n" +
            "- `spawn()` — adding an entity: very often,\n" +
            "- `at(i)` — INDEXED access to entity number i (turn logic, neighbor grid): VERY often,\n" +
            "- `kill(i)` — removing the entity AT INDEX i: often,\n" +
            "- lookup by id: does NOT occur.\n\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "vector",
            "`vector` — tablica: `at(i)` w O(1), a `kill(i)` przez wymianę z ostatnim elementem i `pop_back` razem w O(1) — o ile kolejność nie ma znaczenia",
            "`vector` — array: `at(i)` in O(1), and `kill(i)` via swap with the last element plus `pop_back` together in O(1) — as long as order does not matter",
          ),
          opt(
            "list",
            "`list` — lista dwukierunkowa: `kill` mając iterator to O(1), ale `at(i)` to przeglądanie (O(n)) — a dostęp po indeksie jest GORĄCY",
            "`list` — doubly-linked list: `kill` with an iterator is O(1), but `at(i)` is a scan (O(n)) — and indexed access is the HOT operation",
          ),
          opt(
            "deque",
            "`deque` — kontenery blokowe: dostęp po indeksie jest, ale `kill` w środku przesuwa elementy (O(n))",
            "`deque` — chunked containers: indexed access exists, but `kill` in the middle shifts elements (O(n))",
          ),
          opt(
            "map",
            "`map` — drzewo klucz→wartość: indeksów nie da się trzymać jako stabilnych kluczy, a porządek kluczowy jest zbędny",
            "`map` — key→value tree: indices cannot be kept as stable keys, and key order is unnecessary",
          ),
        ],
        correctId: "vector",
      },
      explanation: {
        pl:
          "Kluczowy jest GORĄCY dostęp po INDEKSIE: `vector` daje `at(i)` w O(1), a usunięcie „pod indeksem i” robimy przez swap-and-pop — " +
          "wymiana z ostatnim elementem i `pop_back`, razem O(1) — pod warunkiem, że KOLEJNOŚĆ NIE MA ZNACZENIA (co tu spełnione). " +
          "`list` usuwa w O(1) mając iterator, ale jego dostęp po indeksie to O(n) — przy gorącym `at(i)` to dyskwalifikuje; " +
          "`deque` usuwa w środku przez przesunięcie (O(n)); `map` nie ma stabilnych indeksów. To druga strona dylematu „list vs vector”: " +
          "tam wygrywa list, gdy gorące jest usuwanie W znane MIEJSCE (iterator); tutaj — vector, gdy gorące jest USUWANIE POD INDEKSEM " +
          "i dostęp po nim.",
        en:
          "The key is the HOT INDEXED access: `vector` gives `at(i)` in O(1), and “erase at index i” is done via swap-and-pop — " +
          "swap with the last element plus `pop_back`, together O(1) — provided ORDER DOES NOT MATTER (which holds here). " +
          "`list` erases in O(1) with an iterator, but its indexed access is O(n) — with a hot `at(i)` that disqualifies it; " +
          "`deque` erases in the middle by shifting (O(n)); `map` has no stable indices. It is the other side of the “list vs vector” dilemma: " +
          "there list wins when erasing at a KNOWN SPOT (iterator) is hot; here — vector, when erasing AT AN INDEX " +
          "and indexed access are hot.",
      },
    };
  },
};

// --- scenario-choice: tłumaczenie w obie strony (dwie tablice haszujące) -----

const shortenerSenior: TaskVariant = {
  id: "containers.scenario.shortener.senior",
  archetype: "scenario-choice",
  domain: "scenario",
  level: "senior",
  constraint: "bidirectional-lookup",
  paramSpace: 2, // domena ∈ {skracacz linków, indeks książki}
  build: (rng) => {
    const links = rng() < 0.5;
    return {
      archetype: "scenario-choice",
      domain: "scenario",
      level: "senior",
      constraint: "bidirectional-lookup",
      question: {
        pl: links
          ? "Skracacz linków tłumaczy krótki kod na pełny adres ORAZ pełny adres na kod (panel statystyk pokazuje, które adresy mają kody).\n" +
            "Operacje:\n\n" +
            "- `resolve(code)` — tłumaczenie kodu na pełny adres: bardzo często,\n" +
            "- `findByUrl(url)` — znalezienie kodu po pełnym adresie: bardzo często,\n" +
            "- `shorten(url)` — wygenerowanie kodu i zapisanie w obie strony: często,\n" +
            "- `remove(code)` — usunięcie wpisu: rzadko,\n\n" +
            "Klucze unikalne w każdym kierunku; kolejność nie ma znaczenia.\n" +
            "Który kontener (lub para kontenerów) jest najlepszy?"
          : "Indeks książki tłumaczy hasło na numery stron ORAZ numer strony na hasła (rejestr haseł).\n" +
            "Operacje:\n\n" +
            "- `find(term)` — znalezienie wszystkich stron dla hasła: bardzo często,\n" +
            "- `findPages(page)` — znalezienie wszystkich haseł dla strony: bardzo często,\n" +
            "- `add(term, page)` — dopisanie wpisu: często,\n" +
            "- `remove(term, page)` — usunięcie wpisu: rzadko,\n\n" +
            "Kolejność nie ma znaczenia (rejestr sortowany przy druku — rzadko).\n" +
            "Który kontener (lub para kontenerów) jest najlepszy?",
        en: links
          ? "A link shortener translates a short code to a full URL AND a full URL back to a code (a statistics panel shows which URLs have codes).\n" +
            "Operations:\n\n" +
            "- `resolve(code)` — translating a code to a full URL: very often,\n" +
            "- `findByUrl(url)` — finding the code by full URL: very often,\n" +
            "- `shorten(url)` — generating a code and storing both directions: often,\n" +
            "- `remove(code)` — removing an entry: rarely,\n\n" +
            "Keys are unique in each direction; order does not matter.\n" +
            "Which container (or pair of containers) is the best choice?"
          : "A book index translates a term to page numbers AND a page number back to terms (an index register).\n" +
            "Operations:\n\n" +
            "- `find(term)` — finding all pages for a term: very often,\n" +
            "- `findPages(page)` — finding all terms for a page: very often,\n" +
            "- `add(term, page)` — adding an entry: often,\n" +
            "- `remove(term, page)` — removing an entry: rarely,\n\n" +
            "Order does not matter (a sorted register for printing — rare).\n" +
            "Which container (or pair of containers) is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "umap",
            "`unordered_map` — jedna tablica haszująca: jeden kierunek (np. kod→adres) działa w O(1), ale drugi (adres→kod) wymaga przeglądu",
            "`unordered_map` — a single hash table: one direction (e.g. code→URL) is O(1), but the other (URL→code) requires a scan",
          ),
          opt(
            "dual",
            "dwie tablice haszujące (po `unordered_map` w każdym kierunku): O(1) średnio w OBIE strony naraz",
            "two hash tables (an `unordered_map` in each direction): O(1) on average BOTH ways at once",
          ),
          opt(
            "map",
            "`map` — drzewo w każdym kierunku: O(log n) w obie strony, plus porządek, którego nikt nie czyta",
            "`map` — a tree in each direction: O(log n) both ways, plus an order nobody reads",
          ),
          opt(
            "vector",
            "`vector` + sortowanie i wyszukiwanie binarne: O(log n) na tłumaczenie, ale wstawienie z zachowaniem porządku to O(n)",
            "`vector` + sorting and binary search: O(log n) per translation, but an order-preserving insert is O(n)",
          ),
        ],
        correctId: "dual",
      },
      explanation: {
        pl:
          "Jedna tabela haszująca obsłuży tylko JEDEN kierunek — drugi wymaga przeglądu. Skoro oba kierunki są gorące, potrzebujemy DWÓCH tabel " +
          "(po jednej na kierunek) — po `unordered_map` w każdej: O(1) średnio w obie strony. `map` w obu kierunkach działa, " +
          "ale płaci O(log n) i porządkiem, którego nikt nie czyta. To przykład, gdy JEDEN kontener nie wystarcza — " +
          "składamy dwie proste struktury zamiast jednej skomplikowanej.",
        en:
          "A single hash table serves only ONE direction — the other requires a scan. Since both directions are hot, we need TWO tables " +
          "(one per direction) — an `unordered_map` in each: O(1) on average both ways. A `map` in both directions works, " +
          "but pays O(log n) and an order nobody reads. This is the case where ONE container is not enough — " +
          "we compose two simple structures instead of one complicated one.",
      },
    };
  },
};

// --- membership-choice: kwantyle z duplikatami i usuwaniem wystąpienia -------

const quantilesSenior: TaskVariant = {
  id: "containers.map.quantiles.senior",
  archetype: "membership-choice",
  domain: "membership",
  level: "senior",
  constraint: "quantiles-plus-erase",
  paramSpace: 2, // domena ∈ {czasy odpowiedzi, rating graczy}
  build: (rng) => {
    const latency = rng() < 0.5;
    return {
      archetype: "membership-choice",
      domain: "membership",
      level: "senior",
      constraint: "quantiles-plus-erase",
      question: {
        pl: latency
          ? "Monitoring liczy kwantyle czasów odpowiedzi (mediana, percentyl 95). Kontener trzyma SAME pomiary `latencyMs` — duplikaty są normalne (wiele prób, wiele serwerów).\n" +
            "Operacje:\n\n" +
            "- `add(ms)` — dodanie pomiaru: bardzo często,\n" +
            "- `quantile(q)` — wyznaczenie kwantyla (przejście do pozycji q×n w porządku): często,\n" +
            "- `dropOne(iter)` — usunięcie POJEDYNCZEGO wystąpienia pomiaru (korekta kalibracji; mamy iterator do miejsca): rzadko,\n\n" +
            "Wyszukiwania po id nie ma; porządek jest wymagany.\n" +
            "Który kontener jest najlepszy?"
          : "System rankingów trzyma oceny umiejętności. Kontener trzyma SAME oceny `rating` — duplikaty są normalne (wielu graczy o tym samym ratingu).\n" +
            "Operacje:\n\n" +
            "- `add(rating)` — dodanie oceny: bardzo często,\n" +
            "- `quantile(q)` — wyznaczenie percentyla („90% graczy ma niższy rating”; przejście do pozycji q×n): często,\n" +
            "- `dropOne(iter)` — usunięcie POJEDYNCZEGO wystąpienia oceny (korekta; mamy iterator do miejsca): rzadko,\n\n" +
            "Wyszukiwania po id nie ma; porządek jest wymagany.\n" +
            "Który kontener jest najlepszy?",
        en: latency
          ? "Monitoring computes response-time quantiles (median, 95th percentile). The container holds ONLY the `latencyMs` measurements — duplicates are normal (many probes, many servers).\n" +
            "Operations:\n\n" +
            "- `add(ms)` — adding a measurement: very often,\n" +
            "- `quantile(q)` — computing a quantile (walking to position q×n in order): often,\n" +
            "- `dropOne(iter)` — removing a SINGLE occurrence of a measurement (calibration fix; we hold an iterator to the spot): rarely,\n\n" +
            "There is no lookup by id; order is required.\n" +
            "Which container is the best choice?"
          : "A ranking system keeps skill ratings. The container holds ONLY the `rating` values — duplicates are normal (many players at the same rating).\n" +
            "Operations:\n\n" +
            "- `add(rating)` — adding a rating: very often,\n" +
            "- `quantile(q)` — computing a percentile (“90% of players rate lower”; walking to position q×n): often,\n" +
            "- `dropOne(iter)` — removing a SINGLE occurrence of a rating (a correction; we hold an iterator to the spot): rarely,\n\n" +
            "There is no lookup by id; order is required.\n" +
            "Which container is the best choice?",
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "set",
            "`set` — odrzuca duplikaty: percentyle potrzebują WSZYSTKICH wystąpień, a `set` je zgubi",
            "`set` — rejects duplicates: percentiles need ALL occurrences, and `set` would lose them",
          ),
          opt(
            "mset",
            "`multiset` — drzewo z duplikatami: porządek za darmo, `lower_bound` schodzi do pozycji percentyla w O(log n + k), `erase(iter)` usuwa pojedyncze wystąpienie",
            "`multiset` — tree with duplicates: order for free, `lower_bound` walks to the percentile position in O(log n + k), `erase(iter)` removes a single occurrence",
          ),
          opt(
            "vector",
            "`vector` — tablica: `quantile` wymaga sortowania O(n log n) przy każdym wyznaczeniu (albo utrzymywania posortowania przy wstawieniu — O(n))",
            "`vector` — array: `quantile` requires an O(n log n) sort on every computation (or keeping it sorted on insert — O(n))",
          ),
          opt(
            "umap",
            "`unordered_map` — brak porządku: kwantyle stałyby się pełnym przeglądem plus sortowaniem",
            "`unordered_map` — no order: quantiles would become a full scan plus a sort",
          ),
        ],
        correctId: "mset",
      },
      explanation: {
        pl:
          "Kwantyle wymagają PORZĄDKU i dane mają DUPLIKATY — to dokładnie grunt `multiset`: porządek utrzymuje wstawienie, " +
          "`lower_bound` schodzi do pozycji percentyla w O(log n + k), a `erase(iterator)` usuwa pojedyncze wystąpienie bez przeszukiwania. " +
          "`set` zgubi powtórzenia (to inna semantyka niż „każdy pomiar osobno”); `vector` płaci sortowaniem przy każdym wyznaczeniu kwantyla; " +
          "`unordered_map` nie ma porządku w ogóle.",
        en:
          "Quantiles require ORDER and the data has DUPLICATES — that is exactly `multiset` territory: inserts keep the order, " +
          "`lower_bound` walks to the percentile position in O(log n + k), and `erase(iterator)` removes a single occurrence without a search. " +
          "`set` would lose the repetitions (different semantics than “every measurement on its own”); `vector` pays for a sort on every quantile; " +
          "`unordered_map` has no order at all.",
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
  // poszerzenie 14.12.2026 — po 5 wariantów na poziom (jedenasty blok PLAN.md)
  // junior
  responseCacheJunior,
  telemetryRecorderJunior,
  invoiceRegisterJunior,
  oneTimeTokenJunior,
  fifoBufferJunior,
  // mid
  warehouseMid,
  slidingWindowMid,
  countersMid,
  gradesMid,
  reorderMid,
  // senior
  routingSenior,
  storeSenior,
  entityPoolSenior,
  shortenerSenior,
  quantilesSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function containersCombinationCount(): number {
  return CONTAINERS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}