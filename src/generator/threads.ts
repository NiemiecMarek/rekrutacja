/**
 * Kategoria „Wielowątkowość" — pula wariantów zadań.
 *
 * Korekta Marka 13.12.2026: kategoria to zadania PRAKTYCZNE na kodzie (C++),
 * a nie quizy teoretyczne:
 * - układanie blokad (lock/unlock, lock_guard) tak, żeby nie było deadlocka,
 * - dobór sposobu przekazywania obiektów: unique_ptr / shared_ptr / weak_ptr
 *   / zwykła referencja,
 * - atomics i semafory w kodzie,
 * - pułapki: sytuacje, które WYGŁĄDAJĄ jak współbieżność, a nią nie są
 *   (na seniorze odwrotnie: wyglądają bezpiecznie, a nie są).
 *
 * Reguły poziomów (decyzja Marka 13.12.2026):
 * - junior: osobno mutexy, osobno pamięć (atomic / smart pointery BEZ weak_ptr),
 * - mid: wszystkie smart pointery, mutexy/lock_guard/atomic/semafory,
 *   plus zadanie mieszane (smart pointer + mutex),
 * - senior: wszystko wymieszane na raz — kilka tematów w jednym fragmencie kodu.
 *
 * Mechanika odpowiedzi: `slots` (drag & drop) dla układania blokad —
 * korekta Marka 13.12: tokeny kodu przeciąga się w pola @@id@@ we fragmencie,
 * a nie wybiera z listy (siódmy blok decyzji w PLAN.md).
 * Poprzednia pula (quizy teoretyczne: race-outcome, trace-order, DCL) została
 * zastąpiona — historia w git.
 */

import { opt, type TaskVariant } from "./variant";

export type ThreadsVariant = TaskVariant;

// ---------------------------------------------------------------------------
// JUNIOR — osobno mutexy, osobno pamięć; bez weak_ptr, bez miksowania tematów
// ---------------------------------------------------------------------------

/**
 * J1 — układanie blokad DRAG & DROP: wątek 1 dany (blokuje a, potem b),
 * kandydat uzupełnia cztery operacje wątku 2 (przelew w drugą stronę).
 * Poprawnie: spójny globalny porządek (a, b) + zwolnienia LIFO (b, a).
 * Pułapka: lustrzany porządek wątku 2 (b, a) = deadlock.
 */
const lockOrderJunior: ThreadsVariant = {
  id: "threads.lock.transfer.junior",
  archetype: "lock-placement",
  domain: "transfer",
  level: "junior",
  constraint: "lock order",
  paramSpace: 2, // domena: konta / półki magazynu
  build: (rng) => {
    const domain = Math.floor(rng() * 2);
    const r1 = domain === 0 ? "a" : "x";
    const r2 = domain === 0 ? "b" : "y";
    const R1 = r1.toUpperCase();
    const R2 = r2.toUpperCase();
    const opPl = domain === 0 ? "przelew" : "przekład towaru";
    const opEn = domain === 0 ? "a transfer" : "a goods move";
    return {
      archetype: "lock-placement",
      domain: "transfer",
      level: "junior",
      constraint: "lock order",
      question: {
        pl: `Wątek 1 jest gotowy: robi ${opPl} ${R1}→${R2} — blokuje ${r1}, potem ${r2}. Uzupełnij wątek 2, który robi to w drugą stronę (${R2}→${R1}): wstaw cztery operacje (dwie blokady i dwa zwolnienia) tak, żeby nie było deadlocka.`,
        en: `Thread 1 is done: it performs ${opEn} ${R1}→${R2} — locks ${r1}, then ${r2}. Complete thread 2, which does it in the opposite direction (${R2}→${R1}): place the four operations (two locks and two releases) so no deadlock occurs.`,
      },
      code: [
        `// wątek 1 (gotowy): ${opPl} ${R1}→${R2}`,
        `${r1}.lock();`,
        `...praca na ${R1}...`,
        `${r2}.lock();`,
        `...praca na ${R2}...`,
        `${r2}.unlock();`,
        `${r1}.unlock();`,
        "",
        `// wątek 2 (uzupełnij): ${opPl} ${R2}→${R1}`,
        "@@s1@@",
        "@@s2@@",
        `...praca na ${R2}...`,
        `...praca na ${R1}...`,
        "@@s3@@",
        "@@s4@@",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("l1", `${r1}.lock();`, `${r1}.lock();`),
          opt("l2", `${r2}.lock();`, `${r2}.lock();`),
          opt("u2", `${r2}.unlock();`, `${r2}.unlock();`),
          opt("u1", `${r1}.unlock();`, `${r1}.unlock();`),
        ],
        slots: [
          { id: "s1", correctTokenId: "l1" },
          { id: "s2", correctTokenId: "l2" },
          { id: "s3", correctTokenId: "u2" },
          { id: "s4", correctTokenId: "u1" },
        ],
      },
      explanation: {
        pl: `Odwrotna kolejność wygląda naturalnie — wątek 2 najpierw pracuje na ${R2}, więc sięgoby po ${r2}.lock() jako pierwsze — ale tworzy cykl: T1 trzyma ${r1} i czeka na ${r2}, a T2 trzyma ${r2} i czeka na ${r1}. Ratunek to jeden spójny globalny porządek: oba wątki blokują najpierw ${r1}, potem ${r2}; wątek 2 trzyma ${r1} dłużej, niż „musi”, ale o to właśnie chodzi w porządku blokowania. Zwolnienia w kolejności odwrotnej (LIFO): ${r2}.unlock(), potem ${r1}.unlock() — tak jak w gotowym wątku 1.`,
        en: `The reverse order looks natural — thread 2 works on ${R2} first, so one would reach for ${r2}.lock() first — but it creates a cycle: T1 holds ${r1} and waits for ${r2}, while T2 holds ${r2} and waits for ${r1}. The fix is one consistent global order: both threads lock ${r1} first, then ${r2}; thread 2 holds ${r1} longer than it "must", but that is what lock ordering is about. Releases in reverse (LIFO): ${r2}.unlock(), then ${r1}.unlock() — just like in the finished thread 1.`,
      },
    };
  },
};

/**
 * J2 — sekcja krytyczna: check-then-act pod jedną blokadą.
 */
const sectionCacheJunior: ThreadsVariant = {
  id: "threads.section.cache.junior",
  archetype: "critical-section",
  domain: "cache",
  level: "junior",
  constraint: "check-then-act",
  paramSpace: 2, // domena: lista z limitem / rejestr sesji
  build: (rng) => {
    const domain = Math.floor(rng() * 2);
    const isList = domain === 0;
    return {
      archetype: "critical-section",
      domain: "cache",
      level: "junior",
      constraint: "check-then-act",
      question: {
        pl: isList
          ? "Dwa wątki dodają elementy do wspólnej listy z limitem rozmiaru. Jak chronić ten fragment, żeby limit zawsze się trzymał?"
          : "Dwa wątki rejestrują sesje, a rejestr ma limit pojemności. Jak chronić ten fragment, żeby limit zawsze się trzymał?",
        en: isList
          ? "Two threads append items to a shared list with a size limit. How should this fragment be protected so the limit always holds?"
          : "Two threads register sessions, and the registry has a capacity limit. How should this fragment be protected so the limit always holds?",
      },
      code: isList
        ? [
            "// oba wątki wykonują ten fragment równocześnie:",
            "",
            "@@s1@@",
            "if (items.size() < MAX) {     // 1. sprawdź",
            "    items.push_back(item);    // 2. zadziałaj",
            "}",
            "@@s2@@",
          ].join("\n")
        : [
            "// oba wątki wykonują ten fragment równocześnie:",
            "",
            "@@s1@@",
            "if (sessions.size() < CAPACITY) {   // 1. sprawdź",
            "    sessions[id] = session;         // 2. zadziałaj",
            "}",
            "@@s2@@",
          ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("lock", "mtx.lock();", "mtx.lock();"),
          opt("unlock", "mtx.unlock();", "mtx.unlock();"),
          opt(
            "nolock",
            "// bez blokady — odczyt rozmiaru i dodanie są atomowe",
            "// no lock — the size read and the insert are atomic",
          ),
        ],
        slots: [
          { id: "s1", correctTokenId: "lock" },
          { id: "s2", correctTokenId: "unlock" },
        ],
      },
      explanation: {
        pl: "Check-then-act nie jest atomowy: dwa wątki mogą jednocześnie przejść sprawdzenie (np. rozmiar MAX-1) i oba dodać — limit zostanie przekroczony. Mutex musi obejmować CAŁĄ sekcję (sprawdzenie + zmianę). Ochrona samego dodania chroni strukturę danych, ale nie niezmiennika; atomowy licznik też nie łączy obu kroków w całość.",
        en: "Check-then-act is not atomic: two threads can pass the check at the same time (e.g. size MAX-1) and both insert — the limit gets exceeded. The mutex must cover the WHOLE section (check + change). Guarding only the insert protects the data structure but not the invariant; an atomic counter does not join the two steps either.",
      },
    };
  },
};

/**
 * J3 — dobór prymitywu: atomic vs mutex dla licznika bez niezmiennika.
 */
const atomicCounterJunior: ThreadsVariant = {
  id: "threads.atomic.counter.junior",
  archetype: "sync-primitive",
  domain: "counter",
  level: "junior",
  constraint: "atomic",
  paramSpace: 2, // N wątków ∈ {2, 4}
  build: (rng) => {
    const threads = [2, 4][Math.floor(rng() * 2)];
    return {
      archetype: "sync-primitive",
      domain: "counter",
      level: "junior",
      constraint: "atomic",
      question: {
        pl: `${threads} wątki po prostu liczą — każdy dodaje 1 do współdzielonego licznika; nie ma innych niezmienników. Uzupełnij deklarację i inkrementację tak, żeby licznik był poprawny przy najniższym koszcie.`,
        en: `${threads} threads merely count — each adds 1 to the shared counter; there are no other invariants. Complete the declaration and the increment so the counter is correct at the lowest cost.`,
      },
      code: [
        "@@s1@@ counter = 0;               // współdzielony (oba wątki mają dostęp)",
        "",
        `// każdy z ${threads} wątków, w pętli:`,
        "@@s2@@                            // inkrementacja",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("atomic-decl", "std::atomic<int>", "std::atomic<int>"),
          opt("int-decl", "int", "int"),
          opt("volatile-decl", "volatile int", "volatile int"),
          opt("fetch-add", "counter.fetch_add(1);", "counter.fetch_add(1);"),
          opt("plain-inc", "counter = counter + 1;", "counter = counter + 1;"),
          opt("cpp-inc", "counter++;", "counter++;"),
        ],
        slots: [
          { id: "s1", correctTokenId: "atomic-decl" },
          { id: "s2", correctTokenId: "fetch-add" },
        ],
      },
      explanation: {
        pl: "Inkrementacja to trzy kroki (odczyt, dodanie, zapis), więc dwa wątki mogą zgubić przyrost. std::atomic z fetch_add wykonuje to jako jedną operację atomową i jest do tego najlżejszym narzędziem. Mutex też naprawia kod, ale jest cięższy, gdy nie ma innego niezmiennika do chronienia; volatile nie daje atomowości; zapis do int nie jest atomowy na poziomie języka.",
        en: "An increment is three steps (read, add, write), so two threads can lose an increment. std::atomic with fetch_add performs it as one atomic operation and is the lightest tool for the job. A mutex also fixes the code but is heavier when there is no other invariant to protect; volatile gives no atomicity; a write to an int is not atomic at the language level.",
      },
    };
  },
};

/**
 * J4 — dobór własności/przekazania obiektu: unique_ptr / shared_ptr / referencja.
 * Junior: BEZ weak_ptr. Trzy scenariusze losowane rng.
 */
const ownershipBasicJunior: ThreadsVariant = {
  id: "threads.ownership.basic.junior",
  archetype: "ownership",
  domain: "basic",
  level: "junior",
  constraint: "no weak_ptr",
  paramSpace: 3, // trzy scenariusze: fabryka / współdzielenie / tylko odczyt
  build: (rng) => {
    const scene = Math.floor(rng() * 3);
    const scenes = [
      {
        qPl: "Funkcja tworzy nowy obiekt Session i oddaje go wywołującemu, który jako jedyny nim zarządza i go niszczy. Jaki typ najlepiej wyraża własność i przekazanie?",
        qEn: "A function creates a new Session object and hands it to the caller, who is the sole owner and destroys it. Which type best expresses ownership and transfer?",
        code: [
          "// funkcja tworzy Session i oddaje go wywołującemu — jedyny właściciel:",
          "@@s1@@ owner = makeSession();",
          "use(*owner);                 // nikt inny nie współdzieli",
        ].join("\n"),
        correct: "unique",
        whyPl: "Jedna własność z wyraźnym przeniesieniem: unique_ptr. shared_ptr byłby niepotrzebny (blok kontrolny, licznik), referencja nie wyraża własności, a kopia zmieniałaby semantykę.",
        whyEn: "Single ownership with an explicit transfer: unique_ptr. shared_ptr would be needless overhead (control block, counter), a reference expresses no ownership, and a copy would change the semantics.",
      },
      {
        qPl: "Dwa komponenty jednocześnie korzystają z jednego obiektu Session i żaden nie wie, kiedy drugi skończy. Który typ najlepiej wyraża tę sytuację?",
        qEn: "Two components use one Session object at the same time and neither knows when the other is done. Which type best expresses this situation?",
        code: [
          "// komponent 1 i komponent 2 używają Session jednocześnie:",
          "@@s1@@ component = getSharedSession();",
          "use(*component);             // nikt nie wie, kiedy drugi skończy",
        ].join("\n"),
        correct: "shared",
        whyPl: "Właścicieli jest kilku i nikt nie wie, kiedy inni skończą — shared_ptr: obiekt żyje tak długo, jakikolwiek właściciel go trzyma, a ostatnie zwolnienie niszczy obiekt. unique_ptr nie daje współdzielenia, a referencja wisiałaby po zniszczeniu obiektu.",
        whyEn: "There are several owners and no one knows when the others finish — shared_ptr: the object lives as long as any owner holds it, and the last release destroys it. unique_ptr cannot be shared, and a reference would dangle once the object is destroyed.",
      },
      {
        qPl: "Funkcja logująca jedynie ODCZYTUJE dane z obiektu Session; wywołujący trzyma obiekt przez cały czas jej działania. Jak przekazać obiekt?",
        qEn: "A logging function only READS data from the Session object; the caller keeps the object alive for the whole call. How should the object be passed?",
        code: [
          "// funkcja logująca tylko ODCZYTUJE Session; wywołujący trzyma obiekt:",
          "void logSession(@@s1@@ session) {",
          "    print(session.getStatus());   // tylko odczyt",
          "}",
        ].join("\n"),
        correct: "ref",
        whyPl: "Tylko odczyt, a obiekt żyje dłużej niż wywołanie — zwykła referencja (const Session&) jest najlżejsza i najwyraźniejsza. Wskaźniki własności (unique_ptr/shared_ptr) sugerowałyby przejmowanie własności, czego tu nie ma; kopia zmieniałaby semantykę.",
        whyEn: "Read-only access, and the object outlives the call — a plain reference (const Session&) is the lightest and clearest choice. Owning pointers (unique_ptr/shared_ptr) would suggest taking ownership, which is not happening here; a copy would change the semantics.",
      },
    ];
    const s = scenes[scene];
    return {
      archetype: "ownership",
      domain: "basic",
      level: "junior",
      constraint: "no weak_ptr",
      question: { pl: s.qPl, en: s.qEn },
      code: s.code,
      answer: {
        kind: "slots",
        tokens: [
          opt("unique", "std::unique_ptr<Session>", "std::unique_ptr<Session>"),
          opt("shared", "std::shared_ptr<Session>", "std::shared_ptr<Session>"),
          opt("ref", "const Session&", "const Session&"),
          opt("value", "Session", "Session"),
        ],
        slots: [{ id: "s1", correctTokenId: s.correct }],
      },
      explanation: { pl: s.whyPl, en: s.whyEn },
    };
  },
};

/**
 * J5 — pułapka: wygląda na współbieżność, ale dane nie są współdzielone.
 */
const trapLocalJunior: ThreadsVariant = {
  id: "threads.trap.local.junior",
  archetype: "trap",
  domain: "local",
  level: "junior",
  constraint: "no shared state",
  paramSpace: 2, // zakres pętli ∈ {100, 1000}
  build: (rng) => {
    const n = [100, 1000][Math.floor(rng() * 2)];
    return {
      archetype: "trap",
      domain: "local",
      level: "junior",
      constraint: "no shared state",
      question: {
        pl: "Dwa wątki uruchamiają worker równocześnie. Wstaw w workerze właściwą decyzję synchronizacyjną: blokadę czy jej brak.",
        en: "Two threads run worker at the same time. Place the right synchronization decision in the worker: a lock, or its absence.",
      },
      code: [
        "std::vector<int> worker(int id) {",
        "    std::vector<int> data;                 // tworzony w funkcji",
        "    @@s1@@",
        "    for (int i = 0; i < " + n + "; ++i)",
        "        data.push_back(i + id);",
        "    return data;                           // kopia do wywołującego",
        "}",
        "",
        "// wątek 1: auto a = worker(1);   wątek 2: auto b = worker(2);",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt(
            "none",
            "// bez blokady — data jest lokalna każdego wywołania",
            "// no lock — data is local to each call",
          ),
          opt("lock", "std::lock_guard lk(mtx);", "std::lock_guard lk(mtx);"),
          opt("mutex-decl", "std::mutex mtx;", "std::mutex mtx;"),
        ],
        slots: [
          { id: "s1", correctTokenId: "none" },
        ],
      },
      explanation: {
        pl: "Thread-safety dotyczy STANU współdzielonego, nie liczby wątków. data żyje na stosie każdego wywołania; zwracana kopia trafia do lokalnej zmiennej wątku. Skąd nie ma współdzielenia — nie ma wyścigu, a mutex byłby zbędny. Pułapka: dwa wątki nie oznaczają jeszcze współdzielonych danych.",
        en: "Thread-safety is about SHARED state, not the number of threads. data lives on each invocation's stack; the returned copy goes into each thread's local variable. With no sharing there is no race, and a mutex would be pointless. The trap: two threads do not yet mean shared data.",
      },
    };
  },
};

// ---------------------------------------------------------------------------
// MID — wszystkie smart pointery, lock_guard, atomic, semafory; + zadanie mieszane
// ---------------------------------------------------------------------------

/**
 * M1 — lock_guard vs ręczne lock/unlock + spójny porządek (wczesny return).
 */
const lockGuardTransferMid: ThreadsVariant = {
  id: "threads.lockguard.transfer.mid",
  archetype: "lock-placement",
  domain: "transfer",
  level: "mid",
  constraint: "RAII + early return",
  paramSpace: 2, // domena: konta / urządzenia
  build: (rng) => {
    const domain = Math.floor(rng() * 2);
    const isAccounts = domain === 0;
    return {
      archetype: "lock-placement",
      domain: "transfer",
      level: "mid",
      constraint: "RAII + early return",
      question: {
        pl: isAccounts
          ? "Przy wczesnym return ręczne zwolnienie mutexu z konta from zostaje pominięte. Uzupełnij funkcję, wstawiając strażniki (lock_guard), które zwolnią blokadę także przy wczesnym return — i pamiętaj o kolejności blokowania przy dwóch wątkach."
          : "Przy wczesnym return ręczne zwolnienie mutexu z urządzenia from zostaje pominięte. Uzupełnij operację, wstawiając strażniki (lock_guard), które zwolnią blokadę także przy wczesnym return — i pamiętaj o kolejności blokowania przy dwóch wątkach.",
        en: isAccounts
          ? "An early return skips the manual release of the from account's mutex. Complete the function by placing guards (lock_guard) that release the lock even on early return — and remember the lock order with two threads."
          : "An early return skips the manual release of the from device's mutex. Complete the operation by placing guards (lock_guard) that release the lock even on early return — and remember the lock order with two threads.",
      },
      code: isAccounts
        ? [
            "void transfer(Account& from, Account& to, int amount) {",
            "    @@s1@@",
            "    if (from.balance < amount)",
            "        return;                     // wczesny return — strażnik zwalnia automatycznie",
            "    @@s2@@",
            "    from.balance -= amount;",
            "    to.balance   += amount;",
            "}",
            "// wątek 1: transfer(a, b, x);   wątek 2: transfer(b, a, y);",
          ].join("\n")
        : [
            "void move(Device& from, Device& to, int amount) {",
            "    @@s1@@",
            "    if (from.stock < amount)",
            "        return;                     // wczesny return — strażnik zwalnia automatycznie",
            "    @@s2@@",
            "    from.stock -= amount;",
            "    to.stock   += amount;",
            "}",
            "// wątek 1: move(a, b, x);   wątek 2: move(b, a, y);",
          ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("guard-from", "std::lock_guard lkFrom(from.mtx);", "std::lock_guard lkFrom(from.mtx);"),
          opt("guard-to", "std::lock_guard lkTo(to.mtx);", "std::lock_guard lkTo(to.mtx);"),
          opt("manual-from", "from.mtx.lock();", "from.mtx.lock();"),
          opt("manual-to", "to.mtx.lock();", "to.mtx.lock();"),
        ],
        slots: [
          { id: "s1", correctTokenId: "guard-from" },
          { id: "s2", correctTokenId: "guard-to" },
        ],
      },
      explanation: {
        pl: "lock_guard (RAII) zwalnia blokadę przy wyjściu ze scope — też przy wczesnym return i wyjątku, więc nie da się o niej zapomnieć. Ale sam RAII nie łamie deadlocka: dwa wątki w odwrotnej kolejności i tak się zakleszczą. Potrzeba obu poprawek: lock_guard + jeden globalny porządek blokowania. Atomik nie chroni pary pól jednego obiektu, a mieszanie guardów nie rozwiązuje żadnego z problemów w całości.",
        en: "lock_guard (RAII) releases the lock when the scope exits — including on early return and exceptions — so it cannot be forgotten. But RAII alone does not break a deadlock: two threads in reverse order still deadlock. Both fixes are needed: lock_guard + one global lock order. An atomic cannot protect a pair of fields of one object, and mixing guards solves neither problem completely.",
      },
    };
  },
};

/**
 * M2 — weak_ptr: dostęp bez wydłużania życia obiektu.
 */
const ownershipWeakMid: ThreadsVariant = {
  id: "threads.ownership.cache.mid",
  archetype: "ownership",
  domain: "cache",
  level: "mid",
  constraint: "weak_ptr",
  paramSpace: 2, // domena: cache sesji / pula połączeń
  build: (rng) => {
    const domain = Math.floor(rng() * 2);
    const isSessions = domain === 0;
    const ty = isSessions ? "Session" : "Connection";
    return {
      archetype: "ownership",
      domain: "cache",
      level: "mid",
      constraint: "weak_ptr",
      question: {
        pl: isSessions
          ? "Cache włada sesjami (shared_ptr w mapie); wątek tła chce użyć sesji, jeśli nadal żyje, ale nie może przedłużyć jej życia. Jaki typ wstawić w miejsce puste, żeby .lock() działał bezpiecznie?"
          : "Pula włada połączeniami (shared_ptr w mapie); wątek tła chce użyć połączenia, jeśli nadal żyje, ale nie może przedłużyć jego życia. Jaki typ wstawić w miejsce puste, żeby .lock() działał bezpiecznie?",
        en: isSessions
          ? "The cache owns sessions (shared_ptr in a map); a background thread wants to use a session if it is still alive, but must not extend its life. Which type goes in the blank slot so .lock() works safely?"
          : "The pool owns connections (shared_ptr in a map); a background thread wants to use a connection if it is still alive, but must not extend its life. Which type goes in the blank slot so .lock() works safely?",
      },
      code: [
        "// cache włada obiektami:",
        `std::unordered_map<int, std::shared_ptr<${ty}>> cache;`,
        "",
        "// wątek tła (obiekt może zniknąć z cache w każdej chwili):",
        `@@s1@@ slot = ...;                 // przeciągnij typ`,
        "if (auto s = slot.lock()) {",
        "    s->ping();                     // bezpiecznie: s trzyma obiekt",
        "}",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("weak", `std::weak_ptr<${ty}>`, `std::weak_ptr<${ty}>`),
          opt("shared", `std::shared_ptr<${ty}>`, `std::shared_ptr<${ty}>`),
          opt("unique", `std::unique_ptr<${ty}>`, `std::unique_ptr<${ty}>`),
          opt("raw", `${ty}*`, `${ty}*`),
        ],
        slots: [
          { id: "s1", correctTokenId: "weak" },
        ],
      },
      explanation: {
        pl: "weak_ptr to obserwator bez własności: .lock() promuje go do shared_ptr tylko, jeśli obiekt jeszcze żyje (inak zwraca pusty). shared_ptr w wątku tła przedłużyłby życie obiektu — cache nie mógłby go nigdy wyrzucić. unique_ptr nie współdzieli własności i nie ma .lock(). Goły wskaźnik wisi po wyrzuceniu obiektu z cache.",
        en: "weak_ptr is a non-owning observer: .lock() promotes it to shared_ptr only if the object is still alive (otherwise it returns empty). A shared_ptr in the background thread would extend the object's life — the cache could never evict it. unique_ptr does not share ownership and has no .lock(). A raw pointer dangles once the object leaves the cache.",
      },
    };
  },
};

/**
 * M3 — semafor: limit N równoległych operacji.
 */
const semaphorePoolMid: ThreadsVariant = {
  id: "threads.semaphore.pool.mid",
  archetype: "sync-primitive",
  domain: "pool",
  level: "mid",
  constraint: "semaphore",
  paramSpace: 3, // N zezwoleń ∈ {2, 4, 8}
  build: (rng) => {
    const permits = [2, 4, 8][Math.floor(rng() * 3)];
    return {
      archetype: "sync-primitive",
      domain: "pool",
      level: "mid",
      constraint: "semaphore",
      question: {
        pl: `Urządzenie pozwala na ${permits} równoległe operacje; nadmiar ma czekać w kolejce. Uzupełnij operację: wstaw wywołania semaforu, które ograniczą równoległość.`,
        en: `A device allows ${permits} concurrent operations; the rest should wait in line. Complete the operation: place the semaphore calls that limit concurrency.`,
      },
      code: [
        "// prymityw dany (semafor liczący):",
        `std::counting_semaphore sem(${permits});   // ${permits} zezwoleń`,
        "",
        "void work() {",
        "    @@s1@@                   // ogranicz równoległość i wejdź",
        "    operateDevice();",
        "    @@s2@@                   // wyjdź z sekcji",
        "}",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("sem-acquire", "sem.acquire();", "sem.acquire();"),
          opt("sem-release", "sem.release();", "sem.release();"),
          opt("mutex-lock", "mtx.lock();", "mtx.lock();"),
          opt("mutex-unlock", "mtx.unlock();", "mtx.unlock();"),
          opt("nothing", "// (bez synchronizacji)", "// (no synchronization)"),
        ],
        slots: [
          { id: "s1", correctTokenId: "sem-acquire" },
          { id: "s2", correctTokenId: "sem-release" },
        ],
      },
      explanation: {
        pl: `Semafor liczący z ${permits} zezwoleniami przepuszcza dokładnie ${permits} wątków; inne blokują się w acquire, aż ktoś zwolni zezwolenie. Mutex to limit 1. Sam licznik atomowy tylko LICZY — nie blokuje nadmiaru. Pętla odpytująca spala CPU i nie daje gwarancji kolejki.`,
        en: `A counting semaphore with ${permits} permits lets exactly ${permits} threads through; the others block in acquire until a permit is released. A mutex is a limit of 1. A bare atomic counter only COUNTS — it does not block the excess. A polling loop burns CPU and gives no queue guarantee.`,
      },
    };
  },
};

/**
 * M4 — ZADANIE MIESZANE (wzorzec Marka): smart pointer + mutex.
 */
const mixRegistryMid: ThreadsVariant = {
  id: "threads.mix.registry.mid",
  archetype: "mix",
  domain: "registry",
  level: "mid",
  constraint: "shared_ptr + mutex",
  paramSpace: 2, // domena: rejestr połączeń / rejestr plików
  build: (rng) => {
    const domain = Math.floor(rng() * 2);
    const isConnections = domain === 0;
    const ty = isConnections ? "Connection" : "File";
    const useCode = isConnections
      ? "// użycie: conn->send(msg);"
      : "// użycie: f->read(buf);";
    return {
      archetype: "mix",
      domain: "registry",
      level: "mid",
      constraint: "shared_ptr + mutex",
      question: {
        pl: isConnections
          ? "Rejestr połączeń (mapa shared_ptr) jest chroniony mutexem. Jak wątek 2 ma pobrać połączenie do wysłania komunikatu — bezpiecznie i bez blokowania send() na mutexie?"
          : "Rejestr plików (mapa shared_ptr) jest chroniony mutexem. Jak wątek 2 ma pobrać plik do odczytu — bezpiecznie i bez blokowania odczytu na mutexie?",
        en: isConnections
          ? "The connection registry (a map of shared_ptr) is guarded by a mutex. How should thread 2 obtain a connection to send a message — safely, without holding the mutex during the send?"
          : "The file registry (a map of shared_ptr) is guarded by a mutex. How should thread 2 obtain a file to read it — safely, without holding the mutex during the read?",
      },
      code: [
        "std::mutex mtx;",
        `std::unordered_map<int, std::shared_ptr<${ty}>> registry;`,
        "",
        "// wątek 1 (dodaje):",
        "std::lock_guard lk(mtx);",
        isConnections
          ? "registry[id] = std::make_shared<Connection>(addr);"
          : "registry[id] = std::make_shared<File>(path);",
        "",
        "// wątek 2 (używa):",
        "@@s1@@",
        `std::shared_ptr<${ty}> conn = registry[id];   // kopia pod blokadą`,
        useCode,
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("lock", "std::lock_guard lk(mtx);", "std::lock_guard lk(mtx);"),
          opt("nolock", "// (odczyt bez blokady)", "// (read without a lock)"),
          opt(
            "atomic-idx",
            "// (atomowy licznik zamiast mutexa)",
            "// (atomic counter instead of a mutex)",
          ),
        ],
        slots: [
          { id: "s1", correctTokenId: "lock" },
        ],
      },
      explanation: {
        pl: "Kopia shared_ptr pod blokadą przenosi własność na wątek 2: obiekt dożyje, dopóki wątek 2 go trzyma, nawet jeśli rejestr go skasuje — a mutex jest zablokowany tylko na czas operacji na mapie. Odczyt bez blokady wchodzi w wyścig z równoległym zapisem. Trzymanie mutexu na czas operacji na obiekcie blokuje cały rejestr na czas I/O. Goły wskaźnik wisi, gdy rejestr usunie obiekt.",
        en: "Copying the shared_ptr under the lock transfers ownership to thread 2: the object lives as long as thread 2 holds it, even if the registry erases it — and the mutex is held only for the map operation. An unlocked read races with the concurrent write. Holding the mutex during the operation on the object blocks the whole registry for the I/O. A raw pointer dangles when the registry removes the object.",
      },
    };
  },
};

/**
 * M5 — pułapka: tylko odczyty współdzielonych danych (bez zapisu = bez wyścigu).
 */
const trapReadonlyMid: ThreadsVariant = {
  id: "threads.trap.readonly.mid",
  archetype: "trap",
  domain: "readonly",
  level: "mid",
  constraint: "read-only",
  paramSpace: 1,
  build: () => ({
    archetype: "trap",
    domain: "readonly",
    level: "mid",
    constraint: "read-only",
    question: {
      pl: "Kontenery są wczytywane PRZED startem wątków; wątki tylko ich używają. Wstaw w pętlę właściwą decyzję synchronizacyjną: blokadę czy jej brak.",
      en: "The containers are loaded BEFORE the threads start; the threads only use them. Place the right synchronization decision in the loop: a lock, or its absence.",
    },
    code: [
      "std::vector<Config> configs = loadConfigs();   // przed startem wątków",
      "",
      "// wątki (równocześnie):",
      "@@s1@@",
      "for (const auto& c : configs) {",
      "    use(c);                    // tylko odczyt, zero zapisów",
      "}",
    ].join("\n"),
    answer: {
      kind: "slots",
      tokens: [
        opt(
          "none",
          "// bez blokady — tylko odczyt stabilnych danych",
          "// no lock — read-only on stable data",
        ),
        opt("lock", "std::lock_guard lk(mtx);", "std::lock_guard lk(mtx);"),
        opt(
          "shared-lock",
          "std::shared_lock lk(smtx);",
          "std::shared_lock lk(smtx);",
        ),
      ],
      slots: [
        { id: "s1", correctTokenId: "none" },
      ],
    },
    explanation: {
      pl: "Wyścig danych wymaga co najmniej JEDNEGO zapisu równolegle z odczytem. Tu: zapisy zakończyły się przed startem wątków (happens-before przez utworzenie wątków), więc równoległe odczyty są bezpieczne — mutex byłby zbędny. Pułapka: dane SĄ współdzielone, ale brak zapisu = brak wyścigu. Gdyby któryś wątek dopisał element — ocena odwraca się.",
      en: "A data race requires at least ONE write concurrent with reads. Here: writes finished before the threads started (happens-before via thread creation), so concurrent reads are safe — a mutex would be pointless. The trap: the data IS shared, but no writes = no race. If any thread appended an element — the verdict flips.",
    },
  }),
};

// ---------------------------------------------------------------------------
// SENIOR — wszystko wymieszane na raz; pułapka odwrócona (wygląda bezpiecznie)
// ---------------------------------------------------------------------------

/**
 * S1 — pełny schemat: dwa mutexy + shared_ptr + atomic w jednym fragmencie.
 */
const mixTransferSenior: ThreadsVariant = {
  id: "threads.mix.transfer.senior",
  archetype: "mix",
  domain: "transfer",
  level: "senior",
  constraint: "mutex + shared_ptr + atomic",
  paramSpace: 3, // kwoty przelewu
  build: (rng) => {
    const amounts = [
      [100, 50],
      [250, 75],
      [500, 120],
    ][Math.floor(rng() * 3)];
    return {
      archetype: "mix",
      domain: "transfer",
      level: "senior",
      constraint: "mutex + shared_ptr + atomic",
      question: {
        pl: `Wiele wątków dopisuje do historii kont i licznika transferów (np. przy przelewach ${amounts[0]} i ${amounts[1]}). Uzupełnij synchronizację: chroń historię i inkrementuj licznik z minimalnym kosztem.`,
        en: `Many threads append to account histories and the transfer counter (e.g. during transfers of ${amounts[0]} and ${amounts[1]}). Complete the synchronization: protect the history and increment the counter at minimal cost.`,
      },
      code: [
        "struct Account {",
        "    std::mutex mtx;",
        "    std::shared_ptr<History> history;   // współdzielona, zmienna historia",
        "};",
        "std::atomic<int> transfers{0};",
        "",
        "// Uzupełnij synchronizację rekordowania transferu:",
        "void record(Account& acc, const Entry& e) {",
        "    @@s1@@",
        "    acc.history->append(e);",
        "    @@s2@@",
        "}",
      ].join("\n"),
      answer: {
        kind: "slots",
        tokens: [
          opt("lock", "std::lock_guard lk(acc.mtx);", "std::lock_guard lk(acc.mtx);"),
          opt("nolock", "// (bez blokady)", "// (no lock)"),
          opt("fetch-add", "transfers.fetch_add(1);", "transfers.fetch_add(1);"),
          opt("plain-inc", "transfers++;", "transfers++;"),
        ],
        slots: [
          { id: "s1", correctTokenId: "lock" },
          { id: "s2", correctTokenId: "fetch-add" },
        ],
      },
      explanation: {
        pl: "Trzy osobne problemy w jednym fragmencie: (1) deadlock — potrzebny jednolity globalny porządek blokad; (2) historia to współdzielony, zmienny stan — dopis musi być pod mutexem danego konta (lock_guard konta chroni też jego historię); (3) licznik statystyk — atomic z fetch_add. unique_ptr dla historii niszczy współdzielenie, volatile nie daje atomowości inkrementacji, a naturalna kolejność to prosta droga do deadlocka.",
        en: "Three separate problems in one fragment: (1) deadlock — needs one global lock order; (2) history is shared mutable state — the append must be under the account's mutex (the account's lock_guard also protects its history); (3) the stats counter — atomic with fetch_add. unique_ptr for history defeats sharing, volatile gives no atomicity for increments, and natural order is a straight path to deadlock.",
      },
    };
  },
};

/**
 * S2 — celowe wywołanie deadlocka DRAG & DROP: wątek 1 dany (a → b),
 * kandydat wstawia blokady wątku 2 tak, żeby powstał deadlock (lustrzany
 * porządek b → a). Rozpoznawanie złego wzorca, nie tylko budowanie dobrego.
 */
const deadlockCraftSenior: ThreadsVariant = {
  id: "threads.deadlock.craft.senior",
  archetype: "lock-placement",
  domain: "craft",
  level: "senior",
  constraint: "lock order",
  paramSpace: 1,
  build: () => ({
    archetype: "lock-placement",
    domain: "craft",
    level: "senior",
    constraint: "lock order",
    question: {
      pl: "Wątek 1 jest gotowy: blokuje a, potem b. Uzupełnij wątek 2 — wstaw dwie blokady tak, żeby kod się zakleszczył (deadlock).",
      en: "Thread 1 is done: it locks a, then b. Complete thread 2 — place the two locks so the code deadlocks.",
    },
    code: [
      "// wątek 1 (gotowy):",
      "a.lock();",
      "...praca...",
      "b.lock();",
      "...praca...",
      "b.unlock();",
      "a.unlock();",
      "",
      "// wątek 2 (uzupełnij blokady — tak, żeby powstał deadlock):",
      "@@s1@@",
      "...praca...",
      "@@s2@@",
      "...praca...",
    ].join("\n"),
    answer: {
      kind: "slots",
      tokens: [
        opt("a-lock", "a.lock();", "a.lock();"),
        opt("b-lock", "b.lock();", "b.lock();"),
      ],
      slots: [
        { id: "s1", correctTokenId: "b-lock" },
        { id: "s2", correctTokenId: "a-lock" },
      ],
    },
    explanation: {
      pl: "Deadlock wymaga cyklu: T1 trzyma a i czeka na b, a T2 (blokując b jako pierwsze) trzyma b i czeka na a. Gdyby wątek 2 blokował w tym samym porządku (a, potem b) — nie byłoby cyklu, a więc ani deadlocka. Cel ćwiczenia: rozpoznać zły wzorzec i świadomie go zbudować — w realnym kodzie deadlock powstaje właśnie tak: przez odwrotną kolejność blokad w dwóch wątkach.",
      en: "A deadlock requires a cycle: T1 holds a and waits for b, while T2 (locking b first) holds b and waits for a. If thread 2 locked in the same order (a, then b) — there would be no cycle, hence no deadlock. The point of the exercise: recognize the bad pattern and build it deliberately — in real code, deadlocks arise exactly this way: from opposite lock order in two threads.",
    },
  }),
};

/**
 * S3 — graf: weak_ptr przeciw cyklowi + mutex na zmiany struktury.
 */
const ownershipGraphSenior: ThreadsVariant = {
  id: "threads.ownership.graph.senior",
  archetype: "ownership",
  domain: "graph",
  level: "senior",
  constraint: "cycle + mutex",
  paramSpace: 1,
  build: () => ({
    archetype: "ownership",
    domain: "graph",
    level: "senior",
    constraint: "cycle + mutex",
    question: {
      pl: "Graf jest modyfikowany przez wiele wątków i nie może wyciekać po usunięciu węzła. Wstaw typ referencji parent, żeby nie powstał cykl referencyjny.",
      en: "The graph is modified by many threads and must not leak after a node is removed. Place the type of the parent reference so no reference cycle is created.",
    },
    code: [
      "struct Node {",
      "    int id;",
      "    std::vector<std::shared_ptr<Node>> children;  // rodzic → dzieci",
      "    @@s1@@ parent;                                  // dziecko → rodzic (bez cyklu)",
      "};",
      "std::mutex mtx;   // chroni strukturę grafu",
    ].join("\n"),
    answer: {
      kind: "slots",
      tokens: [
        opt("weak", "std::weak_ptr<Node>", "std::weak_ptr<Node>"),
        opt("shared", "std::shared_ptr<Node>", "std::shared_ptr<Node>"),
        opt("raw", "Node*", "Node*"),
        opt("ref", "Node&", "Node&"),
      ],
      slots: [
        { id: "s1", correctTokenId: "weak" },
      ],
    },
    explanation: {
      pl: "Własność płynie w dół: rodzic włada dziećmi (shared_ptr, a w drzewie można nawet unique_ptr), więc usunięcie rodzica niszczy dzieci. Referencja w górę musi być BEZ własności — shared_ptr w obie strony to cykl referencyjny: liczniki nigdy nie dojdą do zera i pamięć wycieknie. weak_ptr tego cyklu nie tworzy. Wiele wątków zmieniających strukturę wymaga jeszcze mutexa — bez niego dwie równoległe modyfikacje vectora children to wyścig. Odwrócenie własności (parent jako shared_ptr w dziecku) utrzymywałoby rodziców przy życiu i zostawiało sierotki po usunięciu węzła.",
      en: "Ownership flows downward: the parent owns the children (shared_ptr, or unique_ptr in a strict tree), so removing the parent destroys the children. The upward reference must be NON-owning — shared_ptr in both directions is a reference cycle: the counters never reach zero and memory leaks. weak_ptr does not create that cycle. Many threads modifying the structure also need a mutex — without it, two concurrent modifications of the children vector are a race. Reversing ownership (parent as shared_ptr in the child) would keep parents alive and leave orphans after a node is removed.",
    },
  }),
};

/**
 * S4 — pułapka ODWRÓCONA: obiekty wyglądają na osobne, stan współdzielony.
 */
const trapShallowSenior: ThreadsVariant = {
  id: "threads.trap.shallow.senior",
  archetype: "trap",
  domain: "shallow",
  level: "senior",
  constraint: "shared state behind objects",
  paramSpace: 1,
  build: () => ({
    archetype: "trap",
    domain: "shallow",
    level: "senior",
    constraint: "shared state behind objects",
    question: {
      pl: "Dwa różne obiekty Worker, każdy we własnym wątku. Wstaw w run() właściwą decyzję synchronizacyjną: blokadę czy jej brak.",
      en: "Two different Worker objects, each in its own thread. Place the right synchronization decision in run(): a lock, or its absence.",
    },
    code: [
      "std::mutex mtx;                      // współdzielony przez oba Workery",
      "",
      "class Worker {",
      "    std::vector<int>& data;          // REFERENCJA do zewnętrznego bufora",
      "public:",
      "    Worker(std::vector<int>& d) : data(d) {}",
      "    void run() {",
      "        @@s1@@",
      "        data.push_back(42);",
      "    }",
      "};",
      "",
      "std::vector<int> shared;",
      "Worker w1(shared), w2(shared);",
      "// wątek 1: w1.run();   wątek 2: w2.run();   (równocześnie)",
    ].join("\n"),
    answer: {
      kind: "slots",
      tokens: [
        opt("lock", "std::lock_guard lk(mtx);", "std::lock_guard lk(mtx);"),
        opt(
          "none",
          "// (bez blokady — Worker ma własny obiekt)",
          "// (no lock — Worker is its own object)",
        ),
        opt("atomic-flag", "std::atomic<int> flag;", "std::atomic<int> flag;"),
      ],
      slots: [
        { id: "s1", correctTokenId: "lock" },
      ],
    },
    explanation: {
      pl: "Obiekty są różne, ale STAN jest współdzielony przez referencję — oba run() piszą do tego samego vectora. Thread-safety opisuje stan, nie liczbę obiektów. Pułapka: dwie „osobne” obiekty udają niezależność, a współdzielą bufor. Mutex (albo spójna kolejność zapisów) jest tu obowiązkowy.",
      en: "The objects are different, but the STATE is shared through the reference — both run() write to the same vector. Thread-safety describes the state, not the number of objects. The trap: two \"separate\" objects pretend independence while sharing a buffer. A mutex (or a consistent write order) is mandatory here.",
    },
  }),
};

/**
 * S5 — trzy mutexy DRAG & DROP: wątek 1 dany (porządek a → b → c), kandydat
 * uzupełnia blokady wątku 2 (czyta C, aktualizuje B, dopisuje do A).
 * Jedyna kolejność bez deadlocka: taka sama jak wątek 1 (a, b, c).
 * (Wcześniej single-select z wyborem strategii; przerobiony na slots wg
 * korekty Marka 13.12 — wątek 1 dany, żeby rozmieszczenie miało
 * jednoznaczne rozwiązanie.)
 */
const lockThreeSenior: ThreadsVariant = {
  id: "threads.lock.three.senior",
  archetype: "lock-placement",
  domain: "three",
  level: "senior",
  constraint: "lock order",
  paramSpace: 1,
  build: () => ({
    archetype: "lock-placement",
    domain: "three",
    level: "senior",
    constraint: "lock order",
    question: {
      pl: "Trzy zasoby (A, B, C), każdy z mutexem. Wątek 1 (gotowy) blokuje a, b, c: czyta A, aktualizuje B, dopisuje do C. Wątek 2: czyta C, aktualizuje B, dopisuje do A. Uzupełnij trzy blokady wątku 2 tak, żeby nie było deadlocka.",
      en: "Three resources (A, B, C), each with a mutex. Thread 1 (done) locks a, b, c: reads A, updates B, appends to C. Thread 2: reads C, updates B, appends to A. Place thread 2's three locks so no deadlock occurs.",
    },
    code: [
      "// wątek 1 (gotowy): czyta A → aktualizuje B → dopisuje do C",
      "a.lock();",
      "b.lock();",
      "c.lock();",
      "...czyta A, aktualizuje B, dopisuje do C...",
      "c.unlock();",
      "b.unlock();",
      "a.unlock();",
      "",
      "// wątek 2 (uzupełnij blokady): czyta C → aktualizuje B → dopisuje do A",
      "@@s1@@",
      "@@s2@@",
      "@@s3@@",
      "...czyta C, aktualizuje B, dopisuje do A...",
    ].join("\n"),
    answer: {
      kind: "slots",
      tokens: [
        opt("a-lock", "a.lock();", "a.lock();"),
        opt("b-lock", "b.lock();", "b.lock();"),
        opt("c-lock", "c.lock();", "c.lock();"),
      ],
      slots: [
        { id: "s1", correctTokenId: "a-lock" },
        { id: "s2", correctTokenId: "b-lock" },
        { id: "s3", correctTokenId: "c-lock" },
      ],
    },
    explanation: {
      pl: "Przy krzyżujących się potrzebach jedyną prostą gwarancją braku deadlocka jest JEDEN globalny porządek blokowania dla obu wątków. Wątek 1 ustalił go: a → b → c. Wątek 2 musi blokować w tym samym porządku — nawet jeśli „naturalnie” najpierw pracuje na C: blokuje a, potem b, potem c i trzyma je przez całą operację. Lustrzany porządek (c → b → a) tworzy klasyczny cykl: T1 trzyma a, b i czeka na c, a T2 trzyma c, b i czeka na a. Alternatywnie: std::lock(a, b, c) albo tryLock z wycofaniem się — też łamią cykl, na koszt bardziej skomplikowanej logiki.",
      en: "With crossing needs, the only simple guarantee against deadlock is ONE global lock order for both threads. Thread 1 fixed it: a → b → c. Thread 2 must lock in the same order — even though it \"naturally\" works on C first: it locks a, then b, then c and holds them for the whole operation. A mirror order (c → b → a) creates the classic cycle: T1 holds a, b and waits for c, while T2 holds c, b and waits for a. Alternatives: std::lock(a, b, c) or tryLock with backoff — they also break the cycle, at the cost of more complex logic.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const THREADS_VARIANTS: ThreadsVariant[] = [
  lockOrderJunior,
  sectionCacheJunior,
  atomicCounterJunior,
  ownershipBasicJunior,
  trapLocalJunior,
  lockGuardTransferMid,
  ownershipWeakMid,
  semaphorePoolMid,
  mixRegistryMid,
  trapReadonlyMid,
  mixTransferSenior,
  deadlockCraftSenior,
  ownershipGraphSenior,
  trapShallowSenior,
  lockThreeSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function threadsCombinationCount(): number {
  return THREADS_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}