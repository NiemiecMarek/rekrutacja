import { combinationCount, getSession } from "../generator";
import {
  LEVEL_ORDER,
  TASKS_PER_LEVEL,
  advanceFromGate,
  isLevelPassed,
  sublevelOf,
  submitAnswer,
  type RunState,
} from "../run";
import { sublevelText, t } from "../i18n";
import type { Lang } from "../types";
import TaskCard from "./TaskCard";

interface Props {
  categoryId: string;
  lang: Lang;
  /** Stan biegu z Appa (ulotny; przeżywa zmianę zakładki). null = bieg jeszcze nie wystartował. */
  run: RunState | null;
  onStart: () => void;
  onRunChange: (run: RunState) => void;
  onRestart: () => void;
  onGoOverall: () => void;
}

/** Kropki postępu zadań poziomu: zielona = poprawna, czerwona = błędna, szara = przed nami. */
function Pips({ results }: { results: boolean[] }) {
  return (
    <span className="pips" aria-hidden="true">
      {Array.from({ length: TASKS_PER_LEVEL }, (_, i) => (
        <span
          key={i}
          className={i < results.length ? (results[i] ? "pip pip-ok" : "pip pip-bad") : "pip"}
        />
      ))}
    </span>
  );
}

/** Ekran startu — zasady biegu (twarda bramka 3/3, one-shot). */
function StartView({ lang, onStart }: { lang: Lang; onStart: () => void }) {
  const s = t(lang);
  return (
    <div className="placeholder">
      <p className="placeholder-title">{s.runRulesTitle}</p>
      <p>{s.runRulesBody}</p>
      <button type="button" className="btn btn-primary" onClick={onStart}>
        {s.btnStart}
      </button>
    </div>
  );
}

/** Bramka poziomu: wynik poziomu + decyzja (dalej / koniec biegu). */
function GateView({
  run,
  lang,
  onRunChange,
}: {
  run: RunState;
  lang: Lang;
  onRunChange: (run: RunState) => void;
}) {
  const s = t(lang);
  const count = run.passed[run.level];
  const passed = isLevelPassed(count);
  const isLastLevel = run.level === LEVEL_ORDER[LEVEL_ORDER.length - 1];
  const nextLevel = LEVEL_ORDER[LEVEL_ORDER.indexOf(run.level) + 1];
  return (
    <div className={passed ? "feedback feedback-ok" : "feedback feedback-bad"}>
      <strong>
        {passed ? s.levelPassedTitle : s.levelFailedTitle} — {run.level}
      </strong>
      <p className="feedback-explanation">
        {count} / {TASKS_PER_LEVEL} {s.correctWord} · {sublevelText(sublevelOf(count), s)}
      </p>
      <Pips results={run.levelResults} />
      <p className="feedback-explanation">
        {passed ? (isLastLevel ? s.gatePassedLast : s.gatePassedHint) : s.gateFailedHint}
      </p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => onRunChange(advanceFromGate(run))}
      >
        {passed && !isLastLevel ? `${s.btnContinuePrefix} ${nextLevel}` : s.btnSeeResult}
      </button>
    </div>
  );
}

/** Wynik kategorii po zakończeniu biegu: ranga + rozbicie per poziom + restart. */
function ResultView({
  run,
  lang,
  onRestart,
  onGoOverall,
}: {
  run: RunState;
  lang: Lang;
  onRestart: () => void;
  onGoOverall: () => void;
}) {
  const s = t(lang);
  const reachedIdx = LEVEL_ORDER.indexOf(run.level);
  return (
    <div>
      <h3>{s.resultTitle}</h3>
      <p className="result-rank">{run.rank ?? "intern"}</p>
      <p className="result-sub">
        {run.sublevel ? sublevelText(run.sublevel, s) : s.sublevelNone}
      </p>
      <div className="breakdown">
        {LEVEL_ORDER.map((lvl, i) => {
          const played = i <= reachedIdx;
          const count = run.passed[lvl];
          return (
            <div key={lvl} className="breakdown-row">
              <span className="chip chip-level">{lvl}</span>
              {played ? (
                <span>
                  {count} / {TASKS_PER_LEVEL} {s.correctWord} · {sublevelText(sublevelOf(count), s)}
                </span>
              ) : (
                <span>—</span>
              )}
            </div>
          );
        })}
      </div>
      <p className="overall-note">{s.sentToOverall}</p>
      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={onGoOverall}>
          {s.btnGoOverall}
        </button>
        <button type="button" className="btn" onClick={onRestart}>
          {s.btnRestart}
        </button>
      </div>
    </div>
  );
}

/**
 * Przebieg kategorii (Faza 3): start → zadania poziomu → bramy → wynik.
 * Trzyma tylko widoki; przejścia stanu są w `src/run.ts` (czyste funkcje).
 */
export default function CategoryRun({
  categoryId,
  lang,
  run,
  onStart,
  onRunChange,
  onRestart,
  onGoOverall,
}: Props) {
  const s = t(lang);

  if (!run) return <StartView lang={lang} onStart={onStart} />;
  if (run.phase === "gate") {
    return <GateView run={run} lang={lang} onRunChange={onRunChange} />;
  }
  if (run.phase === "finished") {
    return (
      <ResultView run={run} lang={lang} onRestart={onRestart} onGoOverall={onGoOverall} />
    );
  }
  if (!run.task) return null;

  return (
    <div>
      <div className="run-header">
        <span className="chip chip-level">{run.level}</span>
        <span className="run-progress-label">
          {s.taskWord} {run.taskIndex + 1} {s.taskOfSuffix}
        </span>
        <Pips results={run.levelResults} />
        <button type="button" className="btn-ghost" onClick={onRestart}>
          {s.btnRestartShort}
        </button>
      </div>
      <TaskCard
        key={run.task.id}
        task={run.task}
        lang={lang}
        isLastTask={run.taskIndex === TASKS_PER_LEVEL - 1}
        onResolved={(correct) => onRunChange(submitAnswer(run, correct))}
      />
      <p className="task-footer-note">
        {s.taskSpacePrefix} {combinationCount(categoryId)} {s.taskSpaceSuffix} ·{" "}
        {s.issuedPrefix} {run.runner.issuedCount()} · {s.sessionPrefix} #{getSession().seed}
      </p>
    </div>
  );
}