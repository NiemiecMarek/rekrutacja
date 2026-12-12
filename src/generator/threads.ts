/**
 * Kategoria „Wielowątkowość" — pula wariantów zadań (Faza 2).
 *
 * Archetypy: race-outcome, deadlock-detect, sync-choice, trace-order, bug-fix.
 * Każdy wariant deklaruje wymiary (archetype × domain × constraint × level)
 * oraz `paramSpace` — liczbę rozłącznych ciągów parametrów, które losuje rng
 * (PLAN.md §3: pojemność = zliczone kombinacje).
 *
 * Treść jest celowo ręcznie pisana per wariant: zadania muszą być technicznie
 * poprawne, a generator losuje tylko wybór wariantu i parametry liczbowe.
 */

import type { AnswerOption, Level, TaskInstance } from "../types";
import type { Rng } from "./rng";

export interface ThreadsVariant {
  id: string;
  archetype: string;
  domain: string;
  level: Level;
  constraint: string;
  /** Ile rozłącznych zestawów parametrów generuje ten wariant. */
  paramSpace: number;
  build: (rng: Rng) => Omit<TaskInstance, "id" | "variantId">;
}

const opt = (id: string, pl: string, en: string): AnswerOption => ({
  id,
  text: { pl, en },
});

// ---------------------------------------------------------------------------
// Archetype: race-outcome
// ---------------------------------------------------------------------------

const raceCounterJunior: ThreadsVariant = {
  id: "threads.race.counter.junior",
  archetype: "race-outcome",
  domain: "counter",
  level: "junior",
  constraint: "shared-mutable",
  paramSpace: 6, // N ∈ {2,4,8} × K ∈ {100,1000}
  build: (rng) => {
    const threads = [2, 4, 8][Math.floor(rng() * 3)];
    const iterations = [100, 1000][Math.floor(rng() * 2)];
    const total = threads * iterations;
    return {
      archetype: "race-outcome",
      domain: "counter",
      level: "junior",
      constraint: "shared-mutable",
      question: {
        pl: `${threads} wątki dodają po ${iterations} do wspólnego licznika bez żadnej synchronizacji. Co może stać się z wynikiem końcowym?`,
        en: `${threads} threads each add ${iterations} to a shared counter without any synchronization. What can happen to the final result?`,
      },
      code: [
        "int counter = 0;              // shared between threads",
        "",
        "// each of " + threads + " threads, " + iterations + " times:",
        "counter = counter + 1;        // read -> add -> write",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt("always", `Zawsze dokładnie ${total}`, `Always exactly ${total}`),
          opt(
            "lower",
            "Może być mniejszy — część przyrostów może się zgubić",
            "It can be lower — some increments can be lost",
          ),
          opt("higher", `Może być większy niż ${total}`, `It can be higher than ${total}`),
          opt("deadlock", "Program zawsze się zakleszczy", "The program always deadlocks"),
        ],
        correctId: "lower",
      },
      explanation: {
        pl: `Inkrementacja to trzy kroki: odczyt, dodanie, zapis. Przy przeplataniu dwa wątki mogą odczytać ten sam stan, a jeden zapis nadpisze drugi — przyrost się gubi (tzw. lost update). Wynik końcowy może więc być mniejszy niż ${total}, nigdy większy.`,
        en: `An increment is three steps: read, add, write. With interleaving, two threads can read the same state and one write overwrites the other — the increment is lost (a "lost update"). The final result can therefore be lower than ${total}, never higher.`,
      },
    };
  },
};

const raceCounterMid: ThreadsVariant = {
  id: "threads.race.counter.mid",
  archetype: "race-outcome",
  domain: "counter",
  level: "mid",
  constraint: "shared-mutable",
  paramSpace: 6,
  build: (rng) => {
    const threads = [2, 4, 8][Math.floor(rng() * 3)];
    const iterations = [100, 1000][Math.floor(rng() * 2)];
    const total = threads * iterations;
    return {
      archetype: "race-outcome",
      domain: "counter",
      level: "mid",
      constraint: "shared-mutable",
      question: {
        pl: `${threads} wątki dodają po ${iterations} do wspólnego licznika bez synchronizacji. Której pojedynczej zmiany wystarczy, żeby licznik zawsze kończył na ${total}?`,
        en: `${threads} threads each add ${iterations} to a shared counter without synchronization. Which single change is enough so the counter always ends at ${total}?`,
      },
      code: [
        "int counter = 0;              // shared between threads",
        "",
        "// each of " + threads + " threads, " + iterations + " times:",
        "counter = counter + 1;        // read -> add -> write",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "mutex",
            "Ochronić inkrementację mutexem (sekcja krytyczna)",
            "Guard the increment with a mutex (critical section)",
          ),
          opt("volatile", "Ogłosić licznik jako `volatile`", "Declare the counter `volatile`"),
          opt(
            "local",
            "Kopiować licznik do zmiennej lokalnego wątku",
            "Copy the counter into a thread-local variable",
          ),
          opt(
            "sleep",
            "Dodać `sleep(1)` po każdej inkrementacji",
            "Add `sleep(1)` after each increment",
          ),
        ],
        correctId: "mutex",
      },
      explanation: {
        pl: "Mutex sprawia, że odczyt–dodanie–zapis jest operacją atomową — a to jest cały problem. `volatile` gwarantuje tylko widoczność pojedynczych odczytów i zapisów, nie atomowości całej operacji. Kopia lokalna gubi stan współdzielony, a sen tylko zmniejsza prawdopodobieństwo kolizji, nie eliminuje go.",
        en: "The mutex makes read-add-write a single atomic operation — and that is the entire problem. `volatile` only guarantees visibility of individual reads and writes, not atomicity of the whole operation. A thread-local copy loses the shared state, and sleep only lowers the chance of a collision without eliminating it.",
      },
    };
  },
};

const raceFlagSenior: ThreadsVariant = {
  id: "threads.race.flag.senior",
  archetype: "race-outcome",
  domain: "flag",
  level: "senior",
  constraint: "shared-mutable",
  paramSpace: 1,
  build: () => ({
    archetype: "race-outcome",
    domain: "flag",
    level: "senior",
    constraint: "shared-mutable",
    question: {
      pl: "Klasyk: podwójne sprawdzanie (double-checked locking) bez `volatile`. Co może się zdarzyć?",
      en: "Classic double-checked locking (DCL) without `volatile`. What can happen?",
    },
    code: [
      "class Config {",
      "    static Config instance;          // uwaga: bez volatile (note: no volatile)",
      "",
      "    static Config get() {",
      "        if (instance == null) {              // 1. check",
      "            synchronized (Config.class) {",
      "                if (instance == null) {      // 2. double-check",
      "                    instance = new Config(); // 3. publication",
      "                }",
      "            }",
      "        }",
      "        return instance;",
      "    }",
      "}",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "nothing",
          "Nic — DCL z `synchronized` jest zawsze poprawne",
          "Nothing — DCL with `synchronized` is always correct",
        ),
        opt(
          "partial",
          "Drugi wątek może dostać referencję do niedokończonej instancji",
          "Another thread can get a reference to a not-fully-constructed instance",
        ),
        opt(
          "deadlock",
          "Może wystąpić zakleszczenie na `Config.class`",
          "A deadlock on `Config.class` can occur",
        ),
        opt(
          "twice",
          "Instancja zostanie z pewnością utworzona dwukrotnie",
          "The instance will certainly be created twice",
        ),
      ],
      correctId: "partial",
    },
    explanation: {
      pl: "`instance = new Config()` to nie jeden krok: alokacja, konstruktor, publikacja referencji — a kolejność może być zmieniana przez kompilator i CPU. Bez `volatile` (happens-before) drugi wątek może zobaczyć niepustą, ale częściowo zbudowaną instancję. Poprawka: `volatile` albo holder idiom.",
      en: "`instance = new Config()` is not one step: allocation, constructor, reference publication — and the order can be reordered by the compiler and CPU. Without `volatile` (happens-before), another thread can see a non-null but partially built instance. Fix: `volatile` or the holder idiom.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: deadlock-detect
// ---------------------------------------------------------------------------

const deadlockTransferJunior: ThreadsVariant = {
  id: "threads.deadlock.transfer.junior",
  archetype: "deadlock-detect",
  domain: "transfer",
  level: "junior",
  constraint: "two-locks",
  paramSpace: 3, // kwoty przelewu
  build: (rng) => {
    const amount = [50, 120, 300][Math.floor(rng() * 3)];
    return {
      archetype: "deadlock-detect",
      domain: "transfer",
      level: "junior",
      constraint: "two-locks",
      question: {
        pl: `Dwa wątki robią przelewy między kontami A i B (kwota ${amount}), blokując je w odwrotnej kolejności. Czy może wystąpić zakleszczenie (deadlock)?`,
        en: `Two threads transfer money between accounts A and B (amount ${amount}), locking them in opposite order. Can a deadlock occur?`,
      },
      code: [
        "// thread A: transfer from account A to B",
        "lock(lockA);",
        "lock(lockB);",
        "transfer(A, B, " + amount + ");",
        "unlock(lockB); unlock(lockA);",
        "",
        "// thread B: transfer from account B to A",
        "lock(lockB);",
        "lock(lockA);",
        "transfer(B, A, " + amount + ");",
        "unlock(lockA); unlock(lockB);",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "yes",
            "Tak — przy odpowiednim przeplataniu: A trzyma A i czeka na B, a B trzyma B i czeka na A",
            "Yes — with the right interleaving: A holds A and waits for B, while B holds B and waits for A",
          ),
          opt(
            "no-finite",
            "Nie — każda operacja kończy się w skończonym czasie",
            "No — every operation finishes in finite time",
          ),
          opt(
            "no-detected",
            "Nie — system wykryje zakleszczenie i je przerwie",
            "No — the system will detect and break the deadlock",
          ),
          opt(
            "more-threads",
            "Tylko przy więcej niż dwóch wątkach",
            "Only with more than two threads",
          ),
        ],
        correctId: "yes",
      },
      explanation: {
        pl: "Spełnione są wszystkie warunki zakleszczenia: wzajemne wykluczanie, czekanie bez preemptacji i cykliczne czekanie. Rozwiązanie: spójna kolejność blokowania (zawsze najpierw lockA) albo tryLock z wycofaniem się.",
        en: "All deadlock conditions hold: mutual exclusion, hold-and-wait without preemption, and circular wait. Fix: a consistent lock acquisition order (always lockA first) or tryLock with backoff.",
      },
    };
  },
};

const deadlockTransferMid: ThreadsVariant = {
  id: "threads.deadlock.transfer.mid",
  archetype: "deadlock-detect",
  domain: "transfer",
  level: "mid",
  constraint: "two-locks-trylock",
  paramSpace: 3,
  build: (rng) => {
    const amount = [50, 120, 300][Math.floor(rng() * 3)];
    return {
      archetype: "deadlock-detect",
      domain: "transfer",
      level: "mid",
      constraint: "two-locks-trylock",
      question: {
        pl: "Zamiana `lock` na `tryLock` z limitem czasu i wycofaniem się. Co to zmienia w kontekście zakleszczenia?",
        en: "Replacing `lock` with `tryLock` with a timeout and backoff. What does this change regarding deadlock?",
      },
      code: [
        "// instead of lock(): attempt with timeout and backoff",
        "if (lockA.tryLock(1, SECONDS)) {",
        "    if (lockB.tryLock(1, SECONDS)) {",
        "        transfer(A, B, " + amount + ");",
        "        unlock(lockB); unlock(lockA);",
        "    } else {",
        "        unlock(lockA);       // give back what you hold",
        "        retryLater();        // spróbuj później (try later)",
        "    }",
        "}",
      ].join("\n"),
      answer: {
        kind: "single",
        options: [
          opt(
            "nothing",
            "Nic istotnego — zakleszczenie może trwać w nieskończoność",
            "Nothing important — a deadlock can still last forever",
          ),
          opt(
            "bounded",
            "Zakleszczenie nie może trwać w nieskończoność: wątek oddaje blokady i próbuje ponownie",
            "Deadlock cannot last forever: the thread releases its locks and retries",
          ),
          opt(
            "fairness",
            "Gwarantuje sprawiedliwość (fairness) między wątkami",
            "It guarantees fairness between the threads",
          ),
          opt("cpu", "Znosi użycie CPU do zera", "It drops CPU usage to zero"),
        ],
        correctId: "bounded",
      },
      explanation: {
        pl: "TryLock z limitem czasu łamie warunek „czekanie bez preemptacji”: wątek, który nie dostanie wszystkichblokad, oddaje to, co ma, i próbuje później. Zakleszczenie jako stan trwały staje się niemożliwe, ale gwiazdacja (starvation) i livelock nadal są możliwe — strategia ponawiania ma znaczenie.",
        en: "TryLock with a timeout breaks the \"hold-and-wait\" condition: a thread that cannot get all the locks gives back what it holds and retries later. Deadlock as a permanent state becomes impossible, but starvation and livelock are still possible — the retry strategy matters.",
      },
    };
  },
};

const deadlockRegistrySenior: ThreadsVariant = {
  id: "threads.deadlock.registry.senior",
  archetype: "deadlock-detect",
  domain: "registry",
  level: "senior",
  constraint: "two-locks-reentrant",
  paramSpace: 1,
  build: () => ({
    archetype: "deadlock-detect",
    domain: "registry",
    level: "senior",
    constraint: "two-locks-reentrant",
    question: {
      pl: "Oba mutexy są reentrant (np. `ReentrantLock`). Czy reentrancy rozwiązuje problem zakleszczenia przy odwrotnej kolejności blokowania?",
      en: "Both mutexes are reentrant (e.g. `ReentrantLock`). Does reentrancy solve the deadlock problem caused by opposite lock ordering?",
    },
    code: [
      "// L1 and L2 are ReentrantLock (reentrant mutexes)",
      "",
      "// thread A:  L1.lock(); ... L2.lock(); ... unlock both",
      "// thread B:  L2.lock(); ... L1.lock(); ... unlock both",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "yes-reentrant",
          "Tak — reentrancy pozwala obu wątkom wejść do sekcji",
          "Yes — reentrancy lets both threads enter the section",
        ),
        opt(
          "no-same-thread",
          "Nie — reentrancy działa tylko w obrębie jednego wątku",
          "No — reentrancy works only within a single thread",
        ),
        opt(
          "yes-priority",
          "Tak, ale tylko gdy wątki mają różny priorytet",
          "Yes, but only when the threads have different priority",
        ),
        opt(
          "no-sync",
          "Nie — trzeba zastąpić `ReentrantLock` przez `synchronized`",
          "No — you must replace `ReentrantLock` with `synchronized`",
        ),
      ],
      correctId: "no-same-thread",
    },
    explanation: {
      pl: "Reentrancy oznacza, że ten sam wątek może ponownie zająć blokadę, którą już trzyma. Nie pomaga to wcale na cykliczne czekanie między wątkami. Rozwiązaniem jest spójna kolejność blokowania (lub tryLock z wycofaniem się).",
      en: "Reentrancy means the same thread can re-acquire a lock it already holds. It does nothing about circular wait between threads. The solution is a consistent lock order (or tryLock with backoff).",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: sync-choice
// ---------------------------------------------------------------------------

const syncQueueJunior: ThreadsVariant = {
  id: "threads.sync.queue.junior",
  archetype: "sync-choice",
  domain: "queue",
  level: "junior",
  constraint: "bounded-buffer",
  paramSpace: 1,
  build: () => ({
    archetype: "sync-choice",
    domain: "queue",
    level: "junior",
    constraint: "bounded-buffer",
    question: {
      pl: "Producent wkłada elementy do bufora o ograniczonej pojemności, konsument je pobiera. Jaki mechanizm synchronizacji najlepiej pasuje?",
      en: "A producer puts items into a bounded buffer; a consumer takes them out. Which synchronization mechanism fits best?",
    },
    code: null,
    answer: {
      kind: "single",
      options: [
        opt(
          "bool",
          "Zwykła zmienna logiczna oznaczająca „cos jest gotowego”",
          "A plain boolean flag marking \"something is ready\"",
        ),
        opt(
          "condvar",
          "Mutex + condition variable (albo gotowa kolejka blockingowa)",
          "Mutex + condition variable (or a ready-made blocking queue)",
        ),
        opt(
          "busywait",
          "Busy-wait: pętla nieustannie sprawdzająca flagę",
          "Busy-wait: a loop constantly checking a flag",
        ),
        opt(
          "none",
          "Żaden — przy współdzielonym buforze synchronizacja nie ma sensu",
          "None — with a shared buffer, synchronization makes no sense",
        ),
      ],
      correctId: "condvar",
    },
    explanation: {
      pl: "Condition variable pozwala konsumentowi zasnąć do czasu pojawienia się danych, a producentowi — do czasu zwolnienia miejsca. Busy-wait spala CPU, a sama flaga nie blokuje wątków ani nie chroni stanu bufora.",
      en: "A condition variable lets the consumer sleep until data appears and the producer sleep until space frees up. Busy-wait burns CPU, and a bare flag neither blocks threads nor protects the buffer state.",
    },
  }),
};

const syncPoolMid: ThreadsVariant = {
  id: "threads.sync.pool.mid",
  archetype: "sync-choice",
  domain: "pool",
  level: "mid",
  constraint: "bounded-pool",
  paramSpace: 3, // N permitów
  build: (rng) => {
    const n = [2, 4, 8][Math.floor(rng() * 3)];
    return {
      archetype: "sync-choice",
      domain: "pool",
      level: "mid",
      constraint: "bounded-pool",
      question: {
        pl: `Pula ma prowadzić maksymalnie ${n} zadań równolegle; nadmiar ma czekać w kolejce. Jaki primitive najlepiej wyraża ten limit?`,
        en: `A pool must run at most ${n} tasks concurrently; the rest should wait in a queue. Which primitive expresses this limit best?`,
      },
      code: null,
      answer: {
        kind: "single",
        options: [
          opt(
            "semaphore",
            `Semafor z ${n} zezwoleniami (permits)`,
            `A semaphore with ${n} permits`,
          ),
          opt("mutex", "Pojedynczy mutex", "A single mutex"),
          opt(
            "atomic",
            "Licznik atomowy inkrementowany przy każdym zadaniu",
            "An atomic counter incremented per task",
          ),
          opt(
            "lockall",
            "Blokowanie całej puli na czas wykonywania zadań",
            "Locking the whole pool while tasks run",
          ),
        ],
        correctId: "semaphore",
      },
      explanation: {
        pl: `Semafor z ${n} zezwoleniami przepuszcza dokładnie ${n} wątków; kolejne blokują się, aż ktoś zwolni zezwolenie. Mutex to limit 1; sam licznik atomowy nie blokuje nadmiaru — tylko go liczy.`,
        en: `A semaphore with ${n} permits lets exactly ${n} threads through; the rest block until a permit is released. A mutex is a limit of 1; a bare atomic counter does not block the excess — it only counts it.`,
      },
    };
  },
};

const syncShutdownSenior: ThreadsVariant = {
  id: "threads.sync.shutdown.senior",
  archetype: "sync-choice",
  domain: "shutdown",
  level: "senior",
  constraint: "no-busy-wait",
  paramSpace: 1,
  build: () => ({
    archetype: "sync-choice",
    domain: "shutdown",
    level: "senior",
    constraint: "no-busy-wait",
    question: {
      pl: "Wątki robocze mają kończyć pracę na sygnał shutdown. Które rozwiązania spełniają oba warunki: szybką reakcję na shutdown ORAZ brak busy-waita? (wielokrotny wybór)",
      en: "Worker threads must stop on a shutdown signal. Which options satisfy both requirements: prompt reaction to shutdown AND no busy-wait? (multi-select)",
    },
    code: null,
    answer: {
      kind: "multi",
      options: [
        opt(
          "busywait-volatile",
          "Pętla `while (!stop) { }` na zmiennej `volatile`",
          "A `while (!stop) { }` loop on a `volatile` variable",
        ),
        opt(
          "waitnotify",
          "`wait()`/`notify()` (lub `Condition.await()`/`signal()`)",
          "`wait()`/`notify()` (or `Condition.await()`/`signal()`)",
        ),
        opt(
          "interrupt",
          "Przerywanie wątków: `interrupt()` + obsługa w `catch`",
          "Thread interruption: `interrupt()` + handling in `catch`",
        ),
        opt(
          "sleep-loop",
          "`sleep(10)` w nieskończonej pętli",
          "`sleep(10)` in an infinite loop",
        ),
      ],
      correctIds: ["waitnotify", "interrupt"],
    },
    explanation: {
      pl: "`await`/`signal` i `interrupt` blokują wątek do momentu zdarzenia — zero spalania CPU. Pętla na `volatile` to busy-wait (spala CPU), a `sleep` w pętli tylko opóźnia reakcję i nadal odpytuje stan.",
      en: "`await`/`signal` and `interrupt` block the thread until the event — zero CPU burn. A `volatile` loop is busy-wait (burns CPU), and `sleep` in a loop only adds latency and still polls the state.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: trace-order
// ---------------------------------------------------------------------------

const tracePrintJunior: ThreadsVariant = {
  id: "threads.trace.print.junior",
  archetype: "trace-order",
  domain: "print",
  level: "junior",
  constraint: "interleaving",
  paramSpace: 1,
  build: () => ({
    archetype: "trace-order",
    domain: "print",
    level: "junior",
    constraint: "interleaving",
    question: {
      pl: "Dwa wątki wyświetlają komunikaty jak w kodzie. Co gwarantuje model pamięci wielowątkowy?",
      en: "Two threads print as in the code. What does the concurrency memory model guarantee?",
    },
    code: [
      "// thread 1:",
      'print("A"); print("B");',
      "",
      "// thread 2:",
      'print("C"); print("D");',
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt("ab-first", "„A B” zawsze przed „C D”", "\"A B\" always before \"C D\""),
        opt(
          "per-thread",
          "Wewnątrz wątku kolejność A→B oraz C→D; między wątkami dowolna",
          "Within each thread the order A→B and C→D; between threads arbitrary",
        ),
        opt(
          "no-guarantee",
          "Output jest zawsze tamamen niedeterministyczny — nie ma żadnych gwarancji",
          "The output is always fully nondeterministic — there are no guarantees",
        ),
        opt(
          "scheduler",
          "Kolejność ustala scheduler i jest powtarzalna",
          "The scheduler fixes the order and it is repeatable",
        ),
      ],
      correctId: "per-thread",
    },
    explanation: {
      pl: "Wewnątrz jednego wątku kolejność instrukcji jest obserwowaćna przez ten wątek (program order); przeplatanie między wątkami jest dowolne i może zmieniać się przy każdym uruchomieniu.",
      en: "Within a single thread the instruction order is observed by that thread (program order); interleaving between threads is arbitrary and can change on every run.",
    },
  }),
};

const traceFlagMid: ThreadsVariant = {
  id: "threads.trace.flag.mid",
  archetype: "trace-order",
  domain: "flag",
  level: "mid",
  constraint: "shared-mutable",
  paramSpace: 1,
  build: () => ({
    archetype: "trace-order",
    domain: "flag",
    level: "mid",
    constraint: "shared-mutable",
    question: {
      pl: "Co może się zdarzyć w wątku 2?",
      en: "What can happen in thread 2?",
    },
    code: [
      "boolean ready = false;      // no volatile, no synchronization",
      "int data = 0;",
      "",
      "// thread 1:",
      "data = 42;",
      "ready = true;",
      "",
      "// thread 2:",
      "if (ready) {",
      "    print(data);",
      "}",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt("always-42", "Zawsze poprawny odczyt: 42", "Always a correct read: 42"),
        opt(
          "stale",
          "Może zobaczyć `ready == true`, ale starszą wartość `data` (0)",
          "It can see `ready == true` but a stale value of `data` (0)",
        ),
        opt(
          "waits",
          "Wątek 2 na pewno czeka na zmianę `ready`",
          "Thread 2 will surely wait for `ready` to change",
        ),
        opt("deadlock", "Program się zakleszczy", "The program deadlocks"),
      ],
      correctId: "stale",
    },
    explanation: {
      pl: "Bez happens-before (volatile/lock) kompilator i CPU mogą zmienić kolejność zapisów oraz trzymać wartości w cache. Widoczność i kolejność nie są gwarantowane — wątek 2 może zobaczyć flagę nowszą niż dane.",
      en: "Without happens-before (volatile/lock), the compiler and CPU can reorder writes and cache values. Visibility and order are not guaranteed — thread 2 can see the flag newer than the data.",
    },
  }),
};

const traceFlagSenior: ThreadsVariant = {
  id: "threads.trace.flag.senior",
  archetype: "trace-order",
  domain: "flag",
  level: "senior",
  constraint: "volatile-happens-before",
  paramSpace: 1,
  build: () => ({
    archetype: "trace-order",
    domain: "flag",
    level: "senior",
    constraint: "volatile-happens-before",
    question: {
      pl: "`ready` jest teraz `volatile`. Czy to wystarcza, żeby wątek 2 zawsze zobaczył `data == 42`?",
      en: "`ready` is now `volatile`. Is that enough for thread 2 to always see `data == 42`?",
    },
    code: [
      "volatile boolean ready = false;",
      "int data = 0;",
      "",
      "// thread 1:",
      "data = 42;",
      "ready = true;      // zapis do volatile = release",
      "",
      "// thread 2:",
      "if (ready) {       // odczyt volatile = acquire (volatile read = acquire)",
      "    print(data);",
      "}",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "no-flag-only",
          "Nie — `volatile` gwarantuje widoczność tylko samej flagi",
          "No — `volatile` guarantees visibility of the flag only",
        ),
        opt(
          "yes-happens-before",
          "Tak — zapis do volatile ustala happens-before z późniejszym odczytem, razem ze wszystkimi wcześniejszymi zapisami",
          "Yes — a write to a volatile establishes happens-before with a later read, together with all earlier writes",
        ),
        opt(
          "x86-only",
          "Tak, ale tylko na architekturach x86",
          "Yes, but only on x86 architectures",
        ),
        opt(
          "data-volatile",
          "Nie — `data` też musi być `volatile`",
          "No — `data` must be `volatile` too",
        ),
      ],
      correctId: "yes-happens-before",
    },
    explanation: {
      pl: "Zapis do zmiennej volatile ma semantykę release, a odczyt — acquire: wszystko, co wątek zapisał przed zapisem do volatile, jest widoczne dla wątku, który potem odczyta true. Warunek: nikt nie modyfikuje `data` równolegle (tu: nikt).",
      en: "A write to a volatile has release semantics and a read has acquire: everything the thread wrote before the volatile write is visible to the thread that later reads true. Condition: nobody modifies `data` concurrently (here: nobody does).",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: bug-fix
// ---------------------------------------------------------------------------

const bugCounterJunior: ThreadsVariant = {
  id: "threads.bug.counter.junior",
  archetype: "bug-fix",
  domain: "counter",
  level: "junior",
  constraint: "check-then-act",
  paramSpace: 1,
  build: () => ({
    archetype: "bug-fix",
    domain: "counter",
    level: "junior",
    constraint: "check-then-act",
    question: {
      pl: "Dwa wątki wykonują ten fragment równocześnie. Jaki to rodzaj błędu?",
      en: "Two threads run this fragment concurrently. What kind of bug is this?",
    },
    code: [
      "if (counter < MAX) {        // 1. check",
      "    counter = counter + 1;  // 2. act",
      "}",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt("syntax", "Błąd składni", "A syntax error"),
        opt(
          "race",
          "Race condition: stan między sprawdzeniem a zapisem może zmienić inny wątek",
          "Race condition: another thread can change the state between the check and the write",
        ),
        opt("deadlock", "Deadlock", "Deadlock"),
        opt("leak", "Wyciek pamięci", "A memory leak"),
      ],
      correctId: "race",
    },
    explanation: {
      pl: "Check-then-act nie jest atomowy. Między krokiem 1 a 2 inny wątek może zmienić `counter`, więc niezmiennik „nikt nie przekroczy MAX” może zostać złamany (oraz same przyrosty mogą się gubić).",
      en: "Check-then-act is not atomic. Between step 1 and 2 another thread can change `counter`, so the invariant \"nobody exceeds MAX\" can be broken (and increments themselves can be lost).",
    },
  }),
};

const bugListMid: ThreadsVariant = {
  id: "threads.bug.list.mid",
  archetype: "bug-fix",
  domain: "list",
  level: "mid",
  constraint: "shared-mutable",
  paramSpace: 1,
  build: () => ({
    archetype: "bug-fix",
    domain: "list",
    level: "mid",
    constraint: "shared-mutable",
    question: {
      pl: "Co grozi taki kod?",
      en: "What does such code risk?",
    },
    code: [
      "List shared = new ArrayList();     // shared list, no synchronization",
      "",
      "// thread 1:",
      'shared.add("x");',
      "",
      "// thread 2:",
      "for (item : shared) { ... }        // iteration over the list",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "nothing",
          "Nic — ArrayList jest po prostu wystarczająco szybka",
          "Nothing — an ArrayList is simply fast enough",
        ),
        opt(
          "cme",
          "ConcurrentModificationException albo utratę/zniekształcenie danych",
          "ConcurrentModificationException or data loss/corruption",
        ),
        opt("deadlock-only", "Wyłącznie zakleszczenie", "Only a deadlock"),
        opt("stack", "Wyłącznie przepełnienie stosu", "Only a stack overflow"),
      ],
      correctId: "cme",
    },
    explanation: {
      pl: "ArrayList nie jest thread-safe: jednoczesna modyfikacja struktury podczas iteracji zwykle rzuca CME, ale nawet bez wyjątku można stracić lub zniekształcić dane. Poprawka: lista zsynchronizowana, kolekcja concurrent albo zewnętrzna synchronizacja.",
      en: "An ArrayList is not thread-safe: concurrent structural modification during iteration usually throws CME, but even without an exception data can be lost or corrupted. Fix: a synchronized list, a concurrent collection, or external synchronization.",
    },
  }),
};

const bugBusywaitSenior: ThreadsVariant = {
  id: "threads.bug.busywait.senior",
  archetype: "bug-fix",
  domain: "busywait",
  level: "senior",
  constraint: "no-busy-wait",
  paramSpace: 1,
  build: () => ({
    archetype: "bug-fix",
    domain: "busywait",
    level: "senior",
    constraint: "no-busy-wait",
    question: {
      pl: "Dlaczego ta pętla może się nigdy nie zakończyć, mimo że wątek 1 ustawia `done = true`?",
      en: "Why can this loop never end, even though thread 1 sets `done = true`?",
    },
    code: [
      "// thread 1:",
      "result = compute();",
      "done = true;                     // done: boolean, no volatile",
      "",
      "// thread 2:",
      "while (!done) { }                // waiting",
      "use(result);",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "while-broken",
          "Bo pętla `while` nie działa ze zmiennymi współdzielonymi",
          "Because the `while` loop does not work with shared variables",
        ),
        opt(
          "hoist",
          "Brak happens-before: JIT może odczytać `done` raz i trzymać wynik w rejestrze",
          "Missing happens-before: the JIT can read `done` once and keep the result in a register",
        ),
        opt(
          "priority",
          "Bo wątek 2 ma niższy priorytet",
          "Because thread 2 has lower priority",
        ),
        opt("always-fine", "Ta pętla zawsze działa poprawnie", "This loop always works correctly"),
      ],
      correctId: "hoist",
    },
    explanation: {
      pl: "Bez volatile/synchronizacji nie ma gwarancji widoczności: JIT może wyciągnąć odczyt `done` przed pętlę (loop hoisting) i wtedy wątek 2 kręci się w nieskończoność na starej wartości. Poprawka: `volatile done` albo join/monitor.",
      en: "Without volatile/synchronization there is no visibility guarantee: the JIT can hoist the read of `done` out of the loop (loop hoisting), and then thread 2 spins forever on the stale value. Fix: `volatile done` or join/monitor.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const THREADS_VARIANTS: ThreadsVariant[] = [
  raceCounterJunior,
  raceCounterMid,
  raceFlagSenior,
  deadlockTransferJunior,
  deadlockTransferMid,
  deadlockRegistrySenior,
  syncQueueJunior,
  syncPoolMid,
  syncShutdownSenior,
  tracePrintJunior,
  traceFlagMid,
  traceFlagSenior,
  bugCounterJunior,
  bugListMid,
  bugBusywaitSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function threadsCombinationCount(): number {
  return THREADS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}