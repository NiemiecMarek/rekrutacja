import { useState } from "react";
import {
  checkAnswer,
  combinationCount,
  createRunner,
  getSession,
  type AnswerSelection,
} from "../generator";
import { t } from "../i18n";
import type { Lang, Level, TaskInstance } from "../types";

interface Props {
  categoryId: string;
  lang: Lang;
}

const LEVELS: Level[] = ["junior", "mid", "senior"];

interface RunnerState {
  runner: ReturnType<typeof createRunner>;
  task: TaskInstance | null;
}

/**
 * Karta zadania (Faza 2): generuje zadania z puli kategorii, obsługuje
 * odpowiedź (single/multi/text) i natychmiastową weryfikację kliencką
 * (decyzja 12.12.2026). Pełna logika przejść poziomów i rang to Faza 3.
 */
export default function TaskCard({ categoryId, lang }: Props) {
  const s = t(lang);
  const [state, setState] = useState<RunnerState>(() => {
    const runner = createRunner(getSession(), categoryId);
    return { runner, task: runner.next("junior") };
  });
  const [level, setLevel] = useState<Level>("junior");
  const [selection, setSelection] = useState<AnswerSelection>(null);
  const [checked, setChecked] = useState(false);

  const task = state.task;
  const answer = task?.answer ?? null;
  const result = task && checked ? checkAnswer(task.answer, selection) : null;

  const canCheck =
    answer !== null &&
    ((answer.kind === "single" && typeof selection === "string") ||
      (answer.kind === "multi" && Array.isArray(selection) && selection.length > 0) ||
      (answer.kind === "text" && typeof selection === "string" && selection.trim() !== ""));

  const draw = (lvl: Level) => {
    const next = state.runner.next(lvl);
    setState({ runner: state.runner, task: next });
    setLevel(lvl);
    setSelection(null);
    setChecked(false);
  };

  const onSingle = (id: string) => {
    if (!checked) setSelection(id);
  };

  const onMultiToggle = (id: string) => {
    if (checked) return;
    // aktualizacja funkcyjna — inaczej dwa szybkie kliknięcia są batchowane
    // i drugie czyta stare domknięcie `selection` (gubi pierwszy wybór)
    setSelection((cur) => {
      const list = Array.isArray(cur) ? cur : [];
      return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    });
  };

  const space = combinationCount(categoryId);

  return (
    <div className="task-card">
      <div className="task-toolbar">
        <div className="level-switch" role="group" aria-label={s.taskLevelLabel}>
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className={l === level ? "level-btn active" : "level-btn"}
              onClick={() => draw(l)}
            >
              {l}
            </button>
          ))}
        </div>
        <button type="button" className="btn" onClick={() => draw(level)}>
          {s.btnNext}
        </button>
      </div>

      {task && answer ? (
        <>
          <div className="task-meta">
            <span className="chip chip-level">{task.level}</span>
            <span className="chip">{task.archetype}</span>
            <span className="chip">{task.constraint}</span>
            <span className="task-variant-id">{task.variantId}</span>
          </div>

          <p className="task-question">{task.question[lang]}</p>
          {task.code && (
            <pre className="code-block">
              <code>{task.code}</code>
            </pre>
          )}
          {answer.kind === "multi" && <p className="task-hint">{s.multiHint}</p>}

          {answer.kind === "text" ? (
            <input
              className="text-answer"
              type="text"
              value={typeof selection === "string" ? selection : ""}
              placeholder={s.textPlaceholder}
              disabled={checked}
              onChange={(e) => setSelection(e.target.value)}
            />
          ) : (
            <div className="options">
              {answer.options.map((o) => {
                const selected =
                  answer.kind === "single"
                    ? selection === o.id
                    : Array.isArray(selection) && selection.includes(o.id);
                const isCorrect =
                  answer.kind === "single"
                    ? o.id === answer.correctId
                    : answer.correctIds.includes(o.id);
                let cls = "option";
                if (checked && isCorrect) cls += " option-correct";
                else if (checked && selected && !isCorrect) cls += " option-wrong";
                else if (selected) cls += " option-selected";
                return (
                  <button
                    key={o.id}
                    type="button"
                    className={cls}
                    disabled={checked}
                    onClick={() =>
                      answer.kind === "single" ? onSingle(o.id) : onMultiToggle(o.id)
                    }
                  >
                    <span className="option-mark">
                      {answer.kind === "multi"
                        ? selected
                          ? "☑"
                          : "☐"
                        : selected
                          ? "◉"
                          : "○"}
                    </span>
                    <span>{o.text[lang]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {!checked ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canCheck}
              onClick={() => setChecked(true)}
            >
              {s.btnCheck}
            </button>
          ) : (
            <div className={result ? "feedback feedback-ok" : "feedback feedback-bad"}>
              <strong>{result ? s.resultCorrect : s.resultIncorrect}</strong>
              <p className="feedback-explanation">
                <em>{s.explanationLabel}:</em> {task.explanation[lang]}
              </p>
            </div>
          )}
        </>
      ) : (
        <p>{s.noTaskForLevel}</p>
      )}

      <p className="task-footer-note">
        {s.taskSpacePrefix} {space} {s.taskSpaceSuffix} · {s.issuedPrefix}{" "}
        {state.runner.issuedCount()} · {s.sessionPrefix} #{getSession().seed}
      </p>
    </div>
  );
}