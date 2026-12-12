import { useState } from "react";
import { checkAnswer, type AnswerSelection } from "../generator";
import { t } from "../i18n";
import type { Lang, TaskInstance } from "../types";

interface Props {
  task: TaskInstance;
  lang: Lang;
  /** Prawda dla trzeciego zadania poziomu — przycisk prowadzi do bramy poziomu. */
  isLastTask: boolean;
  /** Wołane po feedbacku, gdy kandydat potwierdza przejście dalej (z wynikiem zadania). */
  onResolved: (correct: boolean) => void;
}

/**
 * Karta zadania (Faza 3 — komponent kontrolowany). Przebieg (poziom, numer
 * zadania, bramy) należy do CategoryRun; karta obsługuje odpowiedź,
 * natychmiastową weryfikację kliencką (decyzja 12.12.2026) i oddaje wynik do góry.
 */
export default function TaskCard({ task, lang, isLastTask, onResolved }: Props) {
  const s = t(lang);
  const [selection, setSelection] = useState<AnswerSelection>(null);
  const [checked, setChecked] = useState(false);

  const answer = task.answer;
  const result = checked ? checkAnswer(answer, selection) : null;

  const canCheck =
    (answer.kind === "single" && typeof selection === "string") ||
    (answer.kind === "multi" && Array.isArray(selection) && selection.length > 0) ||
    (answer.kind === "text" && typeof selection === "string" && selection.trim() !== "");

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

  return (
    <div className="task-card">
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
        <>
          <div className={result ? "feedback feedback-ok" : "feedback feedback-bad"}>
            <strong>{result ? s.resultCorrect : s.resultIncorrect}</strong>
            <p className="feedback-explanation">
              <em>{s.explanationLabel}:</em> {task.explanation[lang]}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onResolved(result === true)}
          >
            {isLastTask ? s.btnGateResult : s.btnNext}
          </button>
        </>
      )}
    </div>
  );
}