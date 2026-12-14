/**
 * Testy logiki (Faza 5) — maszynka stanów biegu (run.ts), generator
 * (wszystkie 3 kategorie) i klienckie sprawdzanie odpowiedzi.
 *
 * Bez frameworka: kompilacja TS do CJS (tests/run.mjs, tsc z repo)
 * i asercje node:assert. Uruchamianie: `npm test`.
 */
import assert from "node:assert/strict";

import {
  LEVEL_ORDER,
  TASKS_PER_LEVEL,
  advanceFromGate,
  computeResult,
  createRun,
  isLevelPassed,
  overallRank,
  submitAnswer,
  sublevelOf,
  toCategoryResult,
  type RunState,
} from "../src/run";
import {
  checkAnswer,
  combinationCount,
  createRunner,
  hasGenerator,
  normalizeText,
} from "../src/generator";
import { STRINGS, sublevelText } from "../src/i18n";
import type { AnswerSpec, CategoryResult, Level, Rank } from "../src/types";

// --- miniharness -----------------------------------------------------------

let passed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  OK    ${name}`);
  } catch (err) {
    failures.push(name);
    console.error(`  FAIL  ${name}`);
    console.error(`        ${(err as Error).message.split("\n")[0]}`);
  }
}

function section(title: string): void {
  console.log(`\n${title}`);
}

// --- helpers ----------------------------------------------------------------

const CATEGORY_IDS = ["threads", "containers", "ai-prompting"];

function passedCounts(junior: number, mid: number, senior: number) {
  return { junior, mid, senior };
}

function categoryResult(rank: Rank): CategoryResult {
  return {
    categoryId: "x",
    rank,
    sublevel: null,
    passed: passedCounts(0, 0, 0),
    reached: "junior",
  };
}

/** Rozgrywa jeden poziom: `correctCount` pierwszych odpowiedzi poprawnych. */
function playLevel(state: RunState, correctCount: number): RunState {
  let s = state;
  for (let i = 0; i < TASKS_PER_LEVEL; i++) {
    assert.equal(s.phase, "running", "poziom bez fazy running");
    assert.ok(s.task !== null, "bieg w fazie running bez zadania");
    s = submitAnswer(s, i < correctCount);
  }
  return s;
}

/**
 * Pełny bieg kategorii wg planu: plan[i] = liczba poprawnych odpowiedzi
 * w i-tejm poziomie. Twarda bramka 3/3: nie zaliczony poziom kończy bieg.
 */
function runPlan(categoryId: string, plan: number[]): RunState {
  let s = createRun(categoryId);
  for (const correct of plan) {
    s = playLevel(s, correct);
    assert.equal(s.phase, "gate", "po 3 zadaniach poziomu oczekiwana bramka");
    s = advanceFromGate(s);
    if (s.phase === "finished") break;
  }
  return s;
}

function assertValidAnswer(answer: AnswerSpec, where: string): void {
  if (answer.kind === "single") {
    assert.ok(answer.options.length >= 2, `${where}: single z mniej niz 2 opcjami`);
    assert.ok(
      answer.options.some((o) => o.id === answer.correctId),
      `${where}: correctId spoza opcji`,
    );
  } else if (answer.kind === "multi") {
    assert.ok(answer.options.length >= 2, `${where}: multi z mniej niz 2 opcjami`);
    assert.ok(answer.correctIds.length >= 1, `${where}: pusty zestaw poprawnych`);
    for (const id of answer.correctIds) {
      assert.ok(
        answer.options.some((o) => o.id === id),
        `${where}: poprawne id spoza opcji`,
      );
    }
  } else if (answer.kind === "text") {
    assert.ok(answer.accepted.length >= 1, `${where}: text bez akceptowanych odpowiedzi`);
    for (const a of answer.accepted) {
      assert.ok(a.trim().length > 0, `${where}: pusta odpowiedź tekstowa`);
    }
  } else {
    // slots (drag & drop od 13.12.2026)
    assert.ok(answer.tokens.length >= 2, `${where}: slots z mniej niż 2 tokenami`);
    assert.ok(answer.slots.length >= 1, `${where}: slots bez pól`);
    const slotIds = answer.slots.map((s) => s.id);
    assert.equal(new Set(slotIds).size, slotIds.length, `${where}: zduplikowane id slotów`);
    for (const s of answer.slots) {
      assert.ok(
        answer.tokens.some((t) => t.id === s.correctTokenId),
        `${where}: correctTokenId spoza tokenów`,
      );
    }
  }
}

// --- run.ts: mapowania i bramki ---------------------------------------------

section("run.ts — mapowania i bramki");

test("sublevelOf: liniowo 1/2/3 (+0 i >3)", () => {
  assert.equal(sublevelOf(0), null);
  assert.equal(sublevelOf(1), "early");
  assert.equal(sublevelOf(2), "normal");
  assert.equal(sublevelOf(3), "advanced");
  assert.equal(sublevelOf(5), "advanced");
});

test("isLevelPassed: tylko 3/3 (twarda bramka)", () => {
  assert.equal(isLevelPassed(0), false);
  assert.equal(isLevelPassed(1), false);
  assert.equal(isLevelPassed(2), false);
  assert.equal(isLevelPassed(3), true);
});

test("computeResult: ranga = najwyżej zaliczony poziom", () => {
  assert.deepEqual(computeResult(passedCounts(0, 0, 0)), { rank: "intern", sublevel: null });
  assert.deepEqual(computeResult(passedCounts(1, 0, 0)), { rank: "intern", sublevel: null });
  assert.deepEqual(computeResult(passedCounts(2, 0, 0)), { rank: "intern", sublevel: null });
  assert.deepEqual(computeResult(passedCounts(3, 0, 0)), { rank: "junior", sublevel: "advanced" });
  assert.deepEqual(computeResult(passedCounts(3, 3, 0)), { rank: "mid", sublevel: "advanced" });
  assert.deepEqual(
    computeResult(passedCounts(3, 3, 3)),
    { rank: "senior", sublevel: "advanced" },
  );
});

test("overallRank: najniższa wspólna ranga (najsłabsze ogniwo)", () => {
  assert.equal(overallRank([]), null);
  assert.equal(overallRank([categoryResult("senior")]), "senior");
  assert.equal(overallRank([categoryResult("mid"), categoryResult("senior")]), "mid");
  assert.equal(
    overallRank([categoryResult("senior"), categoryResult("mid"), categoryResult("junior")]),
    "junior",
  );
});

test("sublevelText: etykiety PL i EN", () => {
  assert.equal(sublevelText("early", STRINGS.pl), "wczesny");
  assert.equal(sublevelText("normal", STRINGS.pl), "normalny");
  assert.equal(sublevelText("advanced", STRINGS.pl), "zaawansowany");
  assert.equal(sublevelText(null, STRINGS.pl), "—");
  assert.equal(sublevelText("early", STRINGS.en), "early");
  assert.equal(sublevelText("advanced", STRINGS.en), "advanced");
});

// --- run.ts: pelne biegi ------------------------------------------------------

section("run.ts — pełne biegi (wszystkie kategorie)");

for (const cat of CATEGORY_IDS) {
  test(`${cat}: perfect run junior→mid→senior = senior/zaawansowany`, () => {
    const s = runPlan(cat, [3, 3, 3]);
    assert.equal(s.phase, "finished");
    assert.equal(s.rank, "senior");
    assert.equal(s.sublevel, "advanced");
    assert.deepEqual(s.passed, passedCounts(3, 3, 3));
    assert.equal(s.level, "senior");
    assert.equal(s.task, null);
  });
}

test("bieg 0/3 na juniorze → intern, bez podpoziomu", () => {
  const s = runPlan("threads", [0]);
  assert.equal(s.phase, "finished");
  assert.equal(s.rank, "intern");
  assert.equal(s.sublevel, null);
  assert.equal(s.level, "junior");
  assert.deepEqual(s.passed, passedCounts(0, 0, 0));
});

test("bieg 2/3 na juniorze → intern (bramka 3/3 nie zaliczona)", () => {
  const s = runPlan("threads", [2]);
  assert.equal(s.rank, "intern");
  assert.equal(s.sublevel, null);
  assert.equal(s.passed.junior, 2);
});

test("bieg junior 3/3 + mid 1/3 → junior", () => {
  const s = runPlan("threads", [3, 1]);
  assert.equal(s.rank, "junior");
  assert.equal(s.sublevel, "advanced");
  assert.equal(s.level, "mid");
  assert.deepEqual(s.passed, passedCounts(3, 1, 0));
});

test("bieg junior+mid 3/3 + senior 2/3 → mid", () => {
  const s = runPlan("threads", [3, 3, 2]);
  assert.equal(s.rank, "mid");
  assert.equal(s.sublevel, "advanced");
  assert.deepEqual(s.passed, passedCounts(3, 3, 2));
});

test("createRun: fazę running z pierwszym zadaniem juniora", () => {
  const s = createRun("threads");
  assert.equal(s.phase, "running");
  assert.equal(s.level, "junior");
  assert.equal(s.taskIndex, 0);
  assert.ok(s.task !== null, "pierwsze zadanie wydane od razu");
  assert.equal(s.task?.level, "junior");
  assert.equal(s.runner.issuedCount(), 1);
});

test("createRun dla nieznanej kategorii: task = null bez awarii", () => {
  const s = createRun("nieznana-kategoria");
  assert.equal(s.phase, "running");
  assert.equal(s.task, null);
});

test("submitAnswer po zakończeniu biegu jest no-opem", () => {
  const finished = runPlan("threads", [0]);
  assert.equal(submitAnswer(finished, true), finished);
});

test("submitAnswer w bramce jest no-opem", () => {
  let s = createRun("threads");
  for (let i = 0; i < TASKS_PER_LEVEL; i++) s = submitAnswer(s, true);
  assert.equal(s.phase, "gate");
  assert.equal(submitAnswer(s, true), s);
});

test("toCategoryResult mapuje wynik biegu na wpis progresu", () => {
  const s = runPlan("containers", [3, 2]);
  const r = toCategoryResult(s);
  assert.equal(r.categoryId, "containers");
  assert.equal(r.rank, "junior");
  assert.equal(r.sublevel, "advanced");
  assert.equal(r.reached, "mid");
  assert.deepEqual(r.passed, passedCounts(3, 2, 0));
});

// --- generator: rejestr i pojemność -------------------------------------------

section("generator — rejestr kategorii i pojemność");

test("hasGenerator: wszystkie 3 kategorie MVP; nieznana = false", () => {
  for (const cat of CATEGORY_IDS) assert.equal(hasGenerator(cat), true, cat);
  assert.equal(hasGenerator("nieznana"), false);
});

test("combinationCount: pojemność puli wg PLAN §3 (58 + 61 + 13 = 132)", () => {
  assert.equal(combinationCount("threads"), 58);
  assert.equal(combinationCount("containers"), 61);
  assert.equal(combinationCount("ai-prompting"), 13);
  assert.equal(combinationCount("nieznana"), 0);
});

test("createRun: każdy bieg dostaje własne ziarno (kolejne biegi losują inne zadania)", () => {
  // Dawniej: jedno ziarno na załadowanie strony i restart odtwarzał
  // DOKŁADNIE ten sam ciąg (obserwacja Marka 14.12). Ziarna z crypto
  // nie kolidują w praktyce (2^-32).
  const a = createRun("threads");
  const b = createRun("threads");
  assert.notEqual(a.runner.seed, b.runner.seed);
});

// --- generator: runner -----------------------------------------------------------

section("generator — runner: determinizm, antypowtórki, spójność");

function idSequence(seed: number, cat: string, n: number): string[] {
  const runner = createRunner({ seed }, cat);
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const task = runner.next(LEVEL_ORDER[i % 3]);
    assert.ok(task !== null, `${cat}: brak zadania`);
    ids.push((task as { id: string }).id);
  }
  return ids;
}

test("determinizm: dwa runnery z tym samym ziarnem dają identyczny ciąg", () => {
  assert.deepEqual(idSequence(12345, "threads", 24), idSequence(12345, "threads", 24));
  assert.deepEqual(idSequence(777, "containers", 24), idSequence(777, "containers", 24));
});

test("różne ziarna dają różne ciągi (zależność od ziarna sesji)", () => {
  assert.notDeepEqual(idSequence(12345, "threads", 24), idSequence(54321, "threads", 24));
});

test("antypowtórki: pierwsze V wariantów poziomu są rozłączne", () => {
  // V = liczba wariantów na poziom (po poszerzeniach 14.12: threads 10,
  // containers 10, ai 3).
  const distinctFirst = (cat: string, level: Level, count: number): void => {
    const runner = createRunner({ seed: 999 }, cat);
    const seen = new Set<string>();
    for (let i = 0; i < count; i++) {
      const task = runner.next(level);
      assert.ok(task !== null, `${cat}: brak zadania`);
      seen.add((task as { variantId: string }).variantId);
    }
    assert.equal(seen.size, count, `${cat}/${level}: ${seen.size}/${count} rozłącznych`);
  };
  distinctFirst("threads", "junior", 10);
  distinctFirst("containers", "junior", 10);
  distinctFirst("ai-prompting", "junior", 3);
  distinctFirst("threads", "senior", 10);
  distinctFirst("containers", "senior", 10);
});

test("issuedCount rośnie z każdym wydaniem", () => {
  const runner = createRunner({ seed: 5 }, "threads");
  assert.equal(runner.issuedCount(), 0);
  runner.next("junior");
  runner.next("mid");
  assert.equal(runner.issuedCount(), 2);
});

test("spójność puli: 270 instance (3 kategorie × 90) — pełna ważność pól", () => {
  for (const cat of CATEGORY_IDS) {
    const runner = createRunner({ seed: 7 }, cat);
    for (let i = 0; i < 90; i++) {
      const level = LEVEL_ORDER[i % 3];
      const task = runner.next(level);
      assert.ok(task !== null, `${cat}: brak zadania`);
      const t = task as NonNullable<ReturnType<typeof runner.next>>;
      assert.ok(t.id.length > 0, `${cat}: puste id`);
      assert.ok(t.variantId.length > 0, `${cat}: pusty variantId`);
      assert.equal(t.level, level, `${cat} (${t.id}): zły poziom zadania`);
      assert.ok(t.question.pl.trim().length > 0, `${cat} (${t.id}): pytanie PL puste`);
      assert.ok(t.question.en.trim().length > 0, `${cat} (${t.id}): pytanie EN puste`);
      assert.ok(t.explanation.pl.trim().length > 0, `${cat} (${t.id}): wyjaśnienie PL puste`);
      assert.ok(t.explanation.en.trim().length > 0, `${cat} (${t.id}): wyjaśnienie EN puste`);
      if (t.code !== null) {
        assert.ok(t.code.trim().length > 0, `${cat} (${t.id}): pusty blok kodu`);
      }
      assertValidAnswer(t.answer, `${cat} (${t.id})`);
      if (t.answer.kind === "single" || t.answer.kind === "multi") {
        const ids = t.answer.options.map((o) => o.id);
        assert.equal(
          new Set(ids).size,
          ids.length,
          `${cat} (${t.id}): zduplikowane id opcji`,
        );
        for (const o of t.answer.options) {
          assert.ok(o.text.pl.trim().length > 0, `${cat} (${t.id}): opcja PL pusta`);
          assert.ok(o.text.en.trim().length > 0, `${cat} (${t.id}): opcja EN pusta`);
        }
      }
      if (t.answer.kind === "slots") {
        assert.ok(t.code !== null, `${cat} (${t.id}): slots bez kodu`);
        const tokenIds = t.answer.tokens.map((tk) => tk.id);
        assert.equal(
          new Set(tokenIds).size,
          tokenIds.length,
          `${cat} (${t.id}): zduplikowane id tokenów`,
        );
        for (const tk of t.answer.tokens) {
          assert.ok(tk.text.pl.trim().length > 0, `${cat} (${t.id}): token PL pusty`);
          assert.ok(tk.text.en.trim().length > 0, `${cat} (${t.id}): token EN pusty`);
        }
        for (const sl of t.answer.slots) {
          assert.ok(
            (t.code as string).includes(`@@${sl.id}@@`),
            `${cat} (${t.id}): brak markera @@${sl.id}@@ w kodzie`,
          );
        }
      }
    }
  }
});

// --- sprawdzanie odpowiedzi ------------------------------------------------------

section("generator — klienckie sprawdzanie odpowiedzi");

const optA = { id: "a", text: { pl: "A", en: "A" } };
const optB = { id: "b", text: { pl: "B", en: "B" } };
const optC = { id: "c", text: { pl: "C", en: "C" } };

const singleSpec: AnswerSpec = { kind: "single", options: [optA, optB], correctId: "b" };
const multiSpec: AnswerSpec = { kind: "multi", options: [optA, optB, optC], correctIds: ["a", "c"] };
const textSpec: AnswerSpec = { kind: "text", accepted: ["mutex", "mutual exclusion"] };

test("normalizeText: trim, lowercase, pojedyncze spacje", () => {
  assert.equal(normalizeText("  HELLO   world "), "hello world");
  assert.equal(normalizeText("Mutex"), "mutex");
});

test("single: trafienie, pudło, null, zły kształt selekcji", () => {
  assert.equal(checkAnswer(singleSpec, "b"), true);
  assert.equal(checkAnswer(singleSpec, "a"), false);
  assert.equal(checkAnswer(singleSpec, null), null);
  assert.equal(checkAnswer(singleSpec, ["b"]), false);
});

test("multi: bez znaczenia kolejności; podzbiór i nadzbiór = false", () => {
  assert.equal(checkAnswer(multiSpec, ["c", "a"]), true);
  assert.equal(checkAnswer(multiSpec, ["a"]), false);
  assert.equal(checkAnswer(multiSpec, ["a", "b", "c"]), false);
  assert.equal(checkAnswer(multiSpec, "a"), false);
  assert.equal(checkAnswer(multiSpec, null), null);
});

test("text: normalizacja (wielkość liter, spacje) i pudło", () => {
  assert.equal(checkAnswer(textSpec, "mutex"), true);
  assert.equal(checkAnswer(textSpec, "  MuTeX  "), true);
  assert.equal(checkAnswer(textSpec, "Mutex   Lock"), false);
  assert.equal(checkAnswer(textSpec, 42 as unknown as string), false);
  assert.equal(checkAnswer(textSpec, null), null);
});

const slotsSpec: AnswerSpec = {
  kind: "slots",
  tokens: [
    { id: "ta", text: { pl: "a.lock();", en: "a.lock();" } },
    { id: "tb", text: { pl: "b.lock();", en: "b.lock();" } },
  ],
  slots: [
    { id: "s1", correctTokenId: "ta" },
    { id: "s2", correctTokenId: "tb" },
  ],
};

test("slots: pełny poprawny / pomylony / częściowy / null / zły kształt", () => {
  assert.equal(checkAnswer(slotsSpec, { s1: "ta", s2: "tb" }), true);
  assert.equal(checkAnswer(slotsSpec, { s1: "tb", s2: "ta" }), false);
  assert.equal(checkAnswer(slotsSpec, { s1: "ta" }), false);
  assert.equal(checkAnswer(slotsSpec, null), null);
  assert.equal(checkAnswer(slotsSpec, "ta"), false);
  assert.equal(checkAnswer(slotsSpec, ["ta", "tb"]), false);
});

// --- podsumowanie -----------------------------------------------------------------

console.log(`\nWynik: ${passed} passed, ${failures.length} failed`);
if (failures.length > 0) {
  console.error(`Niezaliczone: ${failures.join(", ")}`);
  process.exitCode = 1;
}