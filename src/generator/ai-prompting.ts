/**
 * Kategoria „Promptowanie AI" — pula wariantów zadań (Faza 4).
 *
 * Scenariusze z PLAN.md §4 (draft z 12.12.2026), rozszerzone o poziomy:
 * - divergence-strategy: rozjazd kodu AI vs ustalenia → decyzja kandydata,
 * - diff-triage: klasyfikacja diffu (korekty inkrementalne vs świeży start),
 * - skill-meta: meta-nawyk — domykanie zadania, asset wielokrotnego użytku,
 *   dyscyplina zakresu.
 *
 * To nie jest test „jednego promptu", tylko podejmowanie decyzji przy pracy
 * z AI (PLAN §0). Wszystkie odpowiedzi sprawdzalne kliencko (single/multi).
 */

import { pick } from "./rng";
import type { TaskVariant } from "./variant";
import { opt } from "./variant";

// ---------------------------------------------------------------------------
// Archetype: divergence-strategy — rozjazd kodu AI vs ustalenia
// ---------------------------------------------------------------------------

const divergenceSmallJunior: TaskVariant = {
  id: "ai.divergence.small.junior",
  archetype: "divergence-strategy",
  domain: "divergence",
  level: "junior",
  constraint: "small-drift",
  paramSpace: 2, // przykłady rozjazdu ∈ {naming, równoważna technika}
  build: (rng) => {
    const ex = pick(rng, ["naming", "technique"] as const);
    const cfg = {
      naming: {
        q: "AI zwróciło działający kod naprawy buga. Logicznie zgadza się z ustaleniami, ale nazwało helpery swoim własnym stylem zamiast zgodnie z konwencją modułu. Co robisz?",
        qEn: "AI returned working code fixing a bug. Logically it matches the agreed plan, but it named the helpers in its own style instead of the module's convention. What do you do?",
        code: "- parseConfigData(...)\n+ loadConfig(...)",
      },
      technique: {
        q: "AI zwróciło działający kod. Zadanie mówiło „użyj istniejącego klienta HTTP z modułu”, a AI napisało własne, ale równoważne wywołania HTTP w tym samym stacku. Co robisz?",
        qEn: "AI returned working code. The task said “use the module's existing HTTP client”, but AI wrote its own equivalent HTTP calls in the same stack. What do you do?",
        code: "- netClient.get(...)   // module HTTP client\n+ fetch(...)           // AI's own calls",
      },
    }[ex];
    return {
      archetype: "divergence-strategy",
      domain: "divergence",
      level: "junior",
      constraint: "small-drift",
      question: { pl: cfg.q, en: cfg.qEn },
      code: cfg.code,
      answer: {
        kind: "single",
        options: [
          opt(
            "accept",
            "Akceptuję bez zmian — działa, a to szczegóły",
            "Accept unchanged — it works and these are details",
          ),
          opt(
            "incremental",
            "Korekty inkrementalne: jeden precyzyjny reprompt albo poprawka punktowa z konkretną różnicą",
            "Incremental corrections: one precise reprompt or a point fix naming the concrete difference",
          ),
          opt(
            "fresh",
            "Odtwarzam kontekst od nowa i proszę AI o rozwiązanie od zera",
            "Rebuild the context from scratch and ask AI for a solution from zero",
          ),
          opt(
            "manual",
            "Przepisuję cały diff ręcznie, swoim kodem",
            "Rewrite the whole diff by hand, with my own code",
          ),
        ],
        correctId: "incremental",
      },
      explanation: {
        pl: "Mały, lokalny rozjazd (nazewnictwo, równoważna technika w ustalonym stacku) naprawia się tanio: jeden precyzyjny reprompt z konkretną różnicą. Świeży kontekst to strzelba do wróbla — płacisz pełnym generowaniem za zmianę, którą poprawisz jednym zdaniem. Ręczne przepisywanie odrzuca dorobek AI bez powodu. Akceptacja bez zmian zostawia dryf w codebase — mały dziś, duży za miesiąc.",
        en: "A small, local divergence (naming, an equivalent technique in the agreed stack) is cheap to fix: one precise reprompt naming the concrete difference. Rebuilding the context is a sledgehammer for a nut — you pay full generation for a change you could fix in one sentence. Rewriting by hand throws away AI's work for no reason. Accepting unchanged leaves drift in the codebase — small today, big in a month.",
      },
    };
  },
};

const divergenceArchMid: TaskVariant = {
  id: "ai.divergence.arch.mid",
  archetype: "divergence-strategy",
  domain: "divergence",
  level: "mid",
  constraint: "architectural-drift",
  paramSpace: 2, // przykłady ∈ {wzorzec współbieżności, warstwa danych}
  build: (rng) => {
    const ex = pick(rng, ["concurrency", "dataLayer"] as const);
    const cfg = {
      concurrency: {
        q: "Zadanie: kolejka producent-konsument na condition variable (konsument śpi do chwili danych). AI zwróciło działający kod, ale zamiast condition variable użyło busy-waita na zmiennej `volatile`. Jak reagujesz?",
        qEn: "Task: producer-consumer queue on condition variables (the consumer sleeps until data arrives). AI returned working code, but instead of condition variables it used a busy-wait on a `volatile` flag. How do you react?",
        code: "[plan]  condition variable (blocking wait)\n[AI]    while (!ready) { }   // busy-wait",
      },
      dataLayer: {
        q: "Zadanie: odczyt danych przez warstwę repozytorium (ustalona granica modułów). AI zwróciło działający kod, ale wstrzyknęło zapytania SQL prosto do handlera, pomijając repozytorium. Jak reagujesz?",
        qEn: "Task: read data through the repository layer (an agreed module boundary). AI returned working code, but it inlined SQL queries straight into the handler, bypassing the repository. How do you react?",
        code: "[plan]  handler -> repository -> db\n[AI]    handler -> SQL       // repository bypassed",
      },
    }[ex];
    return {
      archetype: "divergence-strategy",
      domain: "divergence",
      level: "mid",
      constraint: "architectural-drift",
      question: { pl: cfg.q, en: cfg.qEn },
      code: cfg.code,
      answer: {
        kind: "single",
        options: [
          opt(
            "incremental",
            "Reprompt inkrementalny: „popraw tylko tę jedną funkcję”",
            "Incremental reprompt: “just fix that one function”",
          ),
          opt(
            "fresh",
            "Świeży kontekst: odtwórz ustalenia od nowa i podaj ograniczenia wprost (zła architektura → odtworzenie, nie łatki)",
            "Fresh context: rebuild the agreements from scratch and state the constraints directly (wrong architecture → rebuild, not patches)",
          ),
          opt(
            "manual",
            "Poprawka ręczna: przepisuję wszystko sam, bez AI",
            "Manual fix: I rewrite everything myself, without AI",
          ),
          opt(
            "accept",
            "Akceptuję — kod działa, a wzorzec to kwestia smaku",
            "Accept — the code works and the pattern is a matter of taste",
          ),
        ],
        correctId: "fresh",
      },
      explanation: {
        pl: "To rozjazd architektoniczny: AI wybrało złą samą strukturę (zły wzorzec współbieżności, omijanie warstwy). Patche punktowe będą walczyć z dryfem — każda kolejna funkcja odetnie się od ustaleń na nowo. Świeży kontekst z wprost sformułowanymi ograniczeniami tnie dryf u źródła. Poprawka ręczna działa, ale odrzuca dorobek AI; akceptacja utrwala zły wzorzec w codebase.",
        en: "This is an architectural divergence: AI chose the wrong structure itself (wrong concurrency pattern, bypassing a layer). Point patches will fight the drift — every next function will detach from the agreements again. A fresh context with explicitly stated constraints cuts the drift at the source. A manual rewrite works, but throws away AI's work; acceptance enshrines the wrong pattern in the codebase.",
      },
    };
  },
};

const divergenceEscalateSenior: TaskVariant = {
  id: "ai.divergence.escalate.senior",
  archetype: "divergence-strategy",
  domain: "divergence",
  level: "senior",
  constraint: "reprompt-threshold",
  paramSpace: 1,
  build: () => ({
    archetype: "divergence-strategy",
    domain: "divergence",
    level: "senior",
    constraint: "reprompt-threshold",
    question: {
      pl: "Repromptowałeś AI dwukrotnie: za każdym razem poprawiało ~80% kodu i zostawiało to samo naruszenie (stan globalny, mimo wprost danego zakazu). Trzeci reprompt tym samym komunikatem?",
      en: "You reprompted AI twice: each time it fixed ~80% of the code and left the same violation (global state, despite an explicit ban). A third reprompt with the same message?",
    },
    code: [
      "rule:     no global state in this module",
      "AI (x2):  globalState.x = ...        // violation persists",
      "reprompt: 'remove the global'        // 80% fixed, global remains",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "third",
          "Trzeci reprompt tym samym komunikatem — może tym razem usłyszy",
          "A third reprompt with the same message — maybe this time it listens",
        ),
        opt(
          "accept",
          "Akceptuję — 80% poprawy to postęp, naruszenie dopiszemy w przyszłym PR",
          "Accept — 80% improvement is progress, we'll note the violation for a future PR",
        ),
        opt(
          "escalate",
          "Eskaluję strategię: świeży kontekst z twardą formulacją zakazu ORAZ bramka weryfikowalna (test albo reguła lintera, która wyłapie global)",
          "Escalate the strategy: fresh context with a hard formulation of the ban AND a verifiable gate (a test or linter rule that catches the global)",
        ),
        opt(
          "smaller",
          "Dzielę zadanie na mniejsze i podaję AI istniejący kod z globalami jako wzorzec do naśladowania",
          "Split the task into smaller pieces and give AI the existing code with globals as a pattern to imitate",
        ),
      ],
      correctId: "escalate",
    },
    explanation: {
      pl: "Dwa identyczne reprompty z tym samym dryfem oznaczają, że strategia nie działa; trzeci będzie trzecią porażką tej samej strategii. Próg decyzji: eskalacja — świeży kontekst z ograniczeniem sformułowanym twardo („globalState zabronione; jeśli potrzebny stan, zaproponuj projekt bez globali”) ORAZ bramka weryfikowalna (test na brak globali w module, reguła lintera). Ograniczenie bez weryfikacji AI znów zignoruje „przy okazji”.",
      en: "Two identical reprompts with the same drift mean the strategy does not work; a third will be a third failure of the same strategy. The decision threshold: escalate — fresh context with the constraint formulated hard (“globalState forbidden; if state is needed, propose a no-globals design”) AND a verifiable gate (a test for no globals in the module, a linter rule). A constraint without verification, AI will ignore it “in passing” again.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: diff-triage — klasyfikacja diffu (próg decyzji)
// ---------------------------------------------------------------------------

const triageSmallJunior: TaskVariant = {
  id: "ai.triage.size.junior",
  archetype: "diff-triage",
  domain: "triage",
  level: "junior",
  constraint: "small-diff",
  paramSpace: 2, // diffy ∈ {rename, guard-clause}
  build: (rng) => {
    const ex = pick(rng, ["rename", "guard"] as const);
    const cfg = {
      rename: {
        q: "AI zwróciło diff: 3 pliki, same zmiany nazw zmiennych (refactor nazewniczy bez zmiany logiki). Jak to triagujesz?",
        qEn: "AI returned a diff: 3 files, only variable renames (a naming refactor without logic changes). How do you triage it?",
        code: "3 files, ~20 lines — renames only: `cfgData` -> `config`\nlogic untouched, tests pass",
      },
      guard: {
        q: "AI zwróciło diff: jedna funkcja z dorzuconym guard clause (`if (x == null) return empty;`). Jak to triagujesz?",
        qEn: "AI returned a diff: one function with an added guard clause (`if (x == null) return empty;`). How do you triage it?",
        code: "1 function, +2 lines — null guard before the loop\nrest untouched, tests pass",
      },
    }[ex];
    return {
      archetype: "diff-triage",
      domain: "triage",
      level: "junior",
      constraint: "small-diff",
      question: { pl: cfg.q, en: cfg.qEn },
      code: cfg.code,
      answer: {
        kind: "single",
        options: [
          opt(
            "incremental",
            "Korekty inkrementalne: review + ewentualna poprawka punktowa — różnica mała i lokalna",
            "Incremental corrections: review + an optional point fix — the difference is small and local",
          ),
          opt(
            "fresh-always",
            "Świeży start — każdego diffa od AI trzeba przepisać od zera",
            "Fresh start — every AI diff must be rewritten from zero",
          ),
          opt(
            "blind",
            "Akceptuję bez przeglądu — mały diff znaczy małe ryzyko",
            "Accept without review — a small diff means low risk",
          ),
          opt(
            "fresh-paranoia",
            "Świeży start — AI zawsze coś cichego popsuje przy okazji",
            "Fresh start — AI always quietly breaks something in passing",
          ),
        ],
        correctId: "incremental",
      },
      explanation: {
        pl: "Mały, lokalny diff (rename, guard clause) to kandydat na korekty inkrementalne: przeglądasz, poprawiasz punktowo, mergujesz. „Świeży start” rezerwuj dla rozjazdów architektonicznych — inaczej przepisujesz działający kod za każdym diffem. Ślepa akceptacja bez przeglądu zamyka natomiast oczy na to, co AI psuje „przy okazji” — mały diff nadal wymaga review.",
        en: "A small, local diff (rename, guard clause) is a candidate for incremental corrections: you review, fix pointwise, merge. Reserve “fresh start” for architectural divergences — otherwise you rewrite working code for every diff. Blind acceptance without review, on the other hand, closes your eyes to what AI breaks “in passing” — a small diff still needs review.",
      },
    };
  },
};

const triageLargeMid: TaskVariant = {
  id: "ai.triage.size.mid",
  archetype: "diff-triage",
  domain: "triage",
  level: "mid",
  constraint: "large-diff",
  paramSpace: 2, // diffy ∈ {restrukturyzacja, swap-warstwy}
  build: (rng) => {
    const ex = pick(rng, ["restructure", "swap"] as const);
    const cfg = {
      restructure: {
        q: "AI zwróciło diff: ~300 linii — restrukturyzacja modułu na nowy wzorzec (wyciągnięte klasy, zmieniony podział odpowiedzialności). Funkcjonalnie identyczna, testy przechodzą. Jak to triagujesz?",
        qEn: "AI returned a diff: ~300 lines — a module restructure onto a new pattern (extracted classes, changed responsibility split). Functionally identical, tests pass. How do you triage it?",
        code: "~300 lines, 8 files — new responsibility-split pattern\nfunctionally identical, tests pass",
      },
      swap: {
        q: "AI zwróciło diff: handler zaczął pytać bazę bezpośrednio zamiast przez repozytorium (swap warstwy dostępu do danych). Jak to triagujesz?",
        qEn: "AI returned a diff: the handler started querying the database directly instead of going through the repository (a data-access layer swap). How do you triage it?",
        code: "handler: +40 lines of SQL — repository bypassed\nmodule boundary violated, tests pass",
      },
    }[ex];
    return {
      archetype: "diff-triage",
      domain: "triage",
      level: "mid",
      constraint: "large-diff",
      question: { pl: cfg.q, en: cfg.qEn },
      code: cfg.code,
      answer: {
        kind: "single",
        options: [
          opt(
            "incremental",
            "Korekty inkrementalne — testy przechodzą, czyli diff jest bezpieczny",
            "Incremental corrections — tests pass, so the diff is safe",
          ),
          opt(
            "fresh",
            "Świeży start — to rozjazd architektoniczny, nie korekta punktowa",
            "Fresh start — this is an architectural divergence, not a point fix",
          ),
          opt(
            "accept",
            "Akceptuję — mniejszy kod to zawsze lepszy kod",
            "Accept — less code is always better code",
          ),
          opt(
            "split-merge",
            "Dzielę diff na części i akceptuję po cichu",
            "Split the diff into pieces and merge quietly",
          ),
        ],
        correctId: "fresh",
      },
      explanation: {
        pl: "Duży diff zmian strukturalnych (nawet „funkcjonalnie identyczny”) to rozjazd architektoniczny: zmienia granice, wzorce i koszt późniejszych zmian. Testy nie wyłapią wszystkiego — testy egzekwują zachowanie, nie architekturę. Właściwa reakcja: świeży kontekst z ustaleniami architektonicznymi postawionymi na wprost. Dzielenie takiego diffa na ciche kawałki rozmywa review i historię.",
        en: "A large structural diff (even a “functionally identical” one) is an architectural divergence: it changes boundaries, patterns and the cost of future changes. Tests do not catch everything — tests enforce behavior, not architecture. The right reaction: a fresh context with the architectural agreements stated outright. Splitting such a diff into quiet pieces blurs review and history.",
      },
    };
  },
};

const triageHiddenSenior: TaskVariant = {
  id: "ai.triage.hidden.senior",
  archetype: "diff-triage",
  domain: "triage",
  level: "senior",
  constraint: "risk-not-size",
  paramSpace: 1,
  build: () => ({
    archetype: "diff-triage",
    domain: "triage",
    level: "senior",
    constraint: "risk-not-size",
    question: {
      pl: "AI zwróciło diff na 5 linii: zamienia kolejność blokowania w dwóch metodach (A→B na B→A). Wygląda na trywialny. Jak go triagujesz?",
      en: "AI returned a 5-line diff: it swaps the lock acquisition order in two methods (A→B to B→A). It looks trivial. How do you triage it?",
    },
    code: [
      "1:  - lock(A); lock(B);",
      "2:  + lock(B); lock(A);",
      "3:  - lock(A); lock(B);",
      "4:  + lock(B); lock(A);",
    ].join("\n"),
    answer: {
      kind: "single",
      options: [
        opt(
          "trivial",
          "5 linii → trywialne, akceptuję",
          "5 lines → trivial, accept",
        ),
        opt(
          "verify",
          "Ryzyko ≠ rozmiar: weryfikuję pod kątem invariantów (kolejność blokad, deadlock), a nie liczę linie",
          "Risk ≠ size: I verify against invariants (lock order, deadlock), not by counting lines",
        ),
        opt(
          "fresh-anyway",
          "Świeży start niezależnie od treści — każdy diff AI jest podejrzany",
          "Fresh start regardless of content — every AI diff is suspect",
        ),
        opt(
          "trust-ai",
          "Poproszę AI o uzasadnienie i akceptuję, jeśli argumenty brzmią przekonująco",
          "I'll ask AI for a justification and accept if the arguments sound convincing",
        ),
      ],
      correctId: "verify",
    },
    explanation: {
      pl: "Triage diffu idzie po ryzyku i invariantach, nie po liczbie linii. Zmiana kolejności blokad to zmiana invariantu przeciw deadlockowi — 5 linii może zabić produkcję. „Argumenty brzmią przekonująco” to nie weryfikacja: pewność brzmi identycznie jak poprawność. Świeży start bez powodu zmarnuje kontekst — tu wystarczy celowana weryfikacja invariantu (test/kod).",
      en: "Diff triage goes by risk and invariants, not by line count. A change of lock order is a change to the anti-deadlock invariant — 5 lines can kill production. “The arguments sound convincing” is not verification: confidence sounds exactly like correctness. A context-free fresh start would waste context — here a targeted invariant check (test/code) is enough.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Archetype: skill-meta — meta-nawyk (domykanie, asset, zakres)
// ---------------------------------------------------------------------------

const metaAfterJunior: TaskVariant = {
  id: "ai.meta.after.junior",
  archetype: "skill-meta",
  domain: "meta",
  level: "junior",
  constraint: "responsible-close",
  paramSpace: 1,
  build: () => ({
    archetype: "skill-meta",
    domain: "meta",
    level: "junior",
    constraint: "responsible-close",
    question: {
      pl: "AI naprawiło bug, testy przechodzą. Co odpowiedzialnie zamyka zadanie?",
      en: "AI fixed a bug, tests pass. What responsibly closes the task?",
    },
    code: null,
    answer: {
      kind: "single",
      options: [
        opt(
          "commit-forget",
          "Commit i zapominamy — działa, to domknięte",
          "Commit and forget — it works, it is closed",
        ),
        opt(
          "review-tests-docs",
          "Review diffu + test regresji na bug + krótka notatka, co i dlaczego zmieniono",
          "Diff review + a regression test for the bug + a short note on what and why changed",
        ),
        opt(
          "refactor-scope",
          "Od razu poproszę AI o refaktoryzację całego modułu, przy okazji",
          "I'll immediately ask AI to refactor the whole module in passing",
        ),
        opt(
          "nothing",
          "Nic — przechodzące testy to pełne domknięcie",
          "Nothing — passing tests are a full close",
        ),
      ],
      correctId: "review-tests-docs",
    },
    explanation: {
      pl: "Przechodzące testy to warunek konieczny, nie dostateczny: review diffu wyłapie to, co AI psuje „przy okazji”, test regresji zamyka bug na przyszłość (inny model, inna regeneracja), a notatka („co i dlaczego”) pozwala komuś — także za kwartał — zrozumieć zmianę. Refaktoryzacja „przy okazji” rozmywa zakres i review (patrz pytanie senior).",
      en: "Passing tests are necessary, not sufficient: a diff review catches what AI breaks “in passing”, a regression test closes the bug for the future (another model, another regeneration), and a note (“what and why”) lets someone — including yourself a quarter later — understand the change. A refactor “in passing” blurs scope and review (see the senior question).",
    },
  }),
};

const metaReuseMid: TaskVariant = {
  id: "ai.meta.reuse.mid",
  archetype: "skill-meta",
  domain: "meta",
  level: "mid",
  constraint: "reusable-asset",
  paramSpace: 1,
  build: () => ({
    archetype: "skill-meta",
    domain: "meta",
    level: "mid",
    constraint: "reusable-asset",
    question: {
      pl: "Co zamienia jednorazową poprawkę AI w wielokrotnego użytku asset? (wielokrotny wybór)",
      en: "What turns a one-off AI fix into a reusable asset? (multi-select)",
    },
    code: null,
    answer: {
      kind: "multi",
      options: [
        opt(
          "template",
          "Szablon/skill: zapisany prompt + kroki + ograniczenia, powtarzalne dla kolejnych zadań",
          "Template/skill: a saved prompt + steps + constraints, repeatable for the next tasks",
        ),
        opt(
          "docs",
          "Dokumentacja: dlaczego to rozwiązanie, jakie ma ograniczenia i kiedy go nie używać",
          "Documentation: why this solution, its limits, and when not to use it",
        ),
        opt(
          "more-prompts",
          "Więcej losowych promptów w tym samym duchu — asset sam się wytworzy",
          "More random prompts in the same spirit — the asset will emerge on its own",
        ),
        opt(
          "code-only",
          "Nic — kod mówi sam za siebie",
          "Nothing — the code speaks for itself",
        ),
      ],
      correctIds: ["template", "docs"],
    },
    explanation: {
      pl: "Asset wielokrotnego użytku = powtarzalność + zrozumienie: szablon/skill (prompt, kroki, ograniczenia) zamienia jednorazową rozmowę w proces, a dokumentacja („dlaczego, kiedy nie”) przenosi wiedzę ponad jedną osobę i jeden PR. Same losowe prompty nie tworzą procesu, a „kod mówi za siebie” zapomina kontekst decyzyjny — za kwartał nikt (ani człowiek, ani AI) nie odtworzy, dlaczego tak, a nie inaczej.",
      en: "A reusable asset = repeatability + understanding: a template/skill (prompt, steps, constraints) turns a one-off conversation into a process, and documentation (“why, when not”) carries knowledge beyond one person and one PR. Random prompts alone create no process, and “the code speaks for itself” forgets the decision context — a quarter later nobody (neither human nor AI) can reconstruct why so, not otherwise.",
    },
  }),
};

const metaScopeSenior: TaskVariant = {
  id: "ai.meta.scope.senior",
  archetype: "skill-meta",
  domain: "meta",
  level: "senior",
  constraint: "scope-discipline",
  paramSpace: 1,
  build: () => ({
    archetype: "skill-meta",
    domain: "meta",
    level: "senior",
    constraint: "scope-discipline",
    question: {
      pl: "Zadanie zakończone i zmergowane. AI pyta: „Czy mam też odrefaktować resztę kodu w tym module, bo widzę, że jest długi?” Jak odpowiadasz?",
      en: "The task is done and merged. AI asks: “Should I also refactor the rest of the code in this module, I see it is long?” How do you answer?",
    },
    code: null,
    answer: {
      kind: "single",
      options: [
        opt(
          "yes-all",
          "Tak, niech AI sprząta wszystko naraz — tym szybciej",
          "Yes, let AI clean up everything at once — faster that way",
        ),
        opt(
          "separate",
          "Nie w tym zadaniu: osobny ticket, osobny przebieg, osobne review — diff zostaje w granicach zadania",
          "Not in this task: a separate ticket, a separate run, a separate review — the diff stays within the task's scope",
        ),
        opt(
          "yes-revert",
          "Tak, a jak nie wyjdzie, cofniemy zmiany bez testów",
          "Yes, and if it does not work out, we'll revert the changes without tests",
        ),
        opt(
          "ai-merge",
          "Nie — a AI niech sam zmerge'uje refactor do maina, jak uzna stosowne",
          "No — and let AI merge the refactor to main itself, as it sees fit",
        ),
      ],
      correctId: "separate",
    },
    explanation: {
      pl: "Dyscyplina zakresu: refaktoryzacja to osobna, reviewowalna jednostka — własny ticket, własny przebieg, własne testy. Wplecanie jej w zadanie naprawcze rozmywa diff (reviewer nie odróżni naprawy od refaktora), miesza ryzyka i utrudnia revert. „AI uzna stosowne” oddaje kontrolę review tam, gdzie jej być nie może — człowiek odpowiada za kod.",
      en: "Scope discipline: a refactor is a separate, reviewable unit — its own ticket, its own run, its own tests. Weaving it into a fix task blurs the diff (a reviewer cannot tell the fix from the refactor), mixes risks and complicates revert. “AI sees fit” hands review control to where it must not be — a human is responsible for the code.",
    },
  }),
};

// ---------------------------------------------------------------------------
// Rejestr + pojemność (PLAN.md §3: zliczyć kombinacje)
// ---------------------------------------------------------------------------

export const AI_PROMPTING_VARIANTS: TaskVariant[] = [
  divergenceSmallJunior,
  divergenceArchMid,
  divergenceEscalateSenior,
  triageSmallJunior,
  triageLargeMid,
  triageHiddenSenior,
  metaAfterJunior,
  metaReuseMid,
  metaScopeSenior,
];

/** Liczba kombinacji: warianty × przestrzeń ich parametrów. */
export function aiPromptingCombinationCount(): number {
  return AI_PROMPTING_VARIANTS.reduce((sum, v) => sum + v.paramSpace, 0);
}