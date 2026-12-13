import { useState, type ReactNode } from "react";
import { checkAnswer, type AnswerSelection } from "../generator";
import { t } from "../i18n";
import type { AnswerSpec, Lang, TaskInstance } from "../types";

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
 *
 * Od 13.12.2026 obsługuje też odpowiedzi `slots` — drag & drop tokenów
 * (fragmentów kodu) w pola `@@id@@` osadzone w kodzie zadania (korekta Marka:
 * układanie blokad ma być przeciąganiem, nie quizem ABCD). Fallback: kliknięcie
 * tokena, potem pola (wygodne na dotyku). Kliknięcie wypełnionego pola go czyści.
 */
export default function TaskCard({ task, lang, isLastTask, onResolved }: Props) {
  const s = t(lang);
  const [selection, setSelection] = useState<AnswerSelection>(null);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const answer = task.answer;
  const slotsAnswer: Extract<AnswerSpec, { kind: "slots" }> | null =
    answer.kind === "slots" ? answer : null;
  const result = checked
    ? checkAnswer(answer, slotsAnswer ? placements : selection)
    : null;

  const slotsComplete =
    slotsAnswer !== null && slotsAnswer.slots.every((sl) => placements[sl.id]);
  const canCheck =
    (answer.kind === "single" && typeof selection === "string") ||
    (answer.kind === "multi" && Array.isArray(selection) && selection.length > 0) ||
    (answer.kind === "text" && typeof selection === "string" && selection.trim() !== "") ||
    (slotsAnswer !== null && slotsComplete);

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

  const placeToken = (slotId: string, tokenId: string) => {
    if (checked) return;
    setPlacements((cur) => ({ ...cur, [slotId]: tokenId }));
  };

  const clearSlot = (slotId: string) => {
    if (checked) return;
    setPlacements((cur) => {
      const next = { ...cur };
      delete next[slotId];
      return next;
    });
  };

  const tokenLabel = (tokenId: string): string =>
    slotsAnswer?.tokens.find((tk) => tk.id === tokenId)?.text[lang] ?? tokenId;

  /** Kod z markerami @@id@@ renderowany jako pola zrzutu (drag & drop). */
  const renderCodeWithSlots = (): ReactNode[] => {
    if (!slotsAnswer || task.code === null) return [];
    const parts = task.code.split(/@@(\w+)@@/);
    return parts.map((part, i) => {
      if (i % 2 === 0) return <span key={i}>{part}</span>;
      const slotId = part;
      const slot = slotsAnswer.slots.find((sl) => sl.id === slotId);
      const placed = placements[slotId];
      let cls = "slot";
      if (checked && slot) {
        cls += placed === slot.correctTokenId ? " slot-correct" : " slot-wrong";
      } else if (placed) {
        cls += " slot-filled";
      }
      const wrong = checked && slot !== undefined && placed !== slot.correctTokenId;
      return (
        <span
          key={i}
          className={cls}
          onDragOver={(e) => {
            if (!checked) e.preventDefault();
          }}
          onDrop={(e) => {
            if (checked) return;
            e.preventDefault();
            const tid = e.dataTransfer.getData("text/plain");
            if (slotsAnswer.tokens.some((tk) => tk.id === tid)) {
              placeToken(slotId, tid);
              setActiveToken(null);
            }
          }}
          onClick={() => {
            if (checked) return;
            if (activeToken) {
              placeToken(slotId, activeToken);
              setActiveToken(null);
            } else if (placed) {
              clearSlot(slotId);
            }
          }}
        >
          {placed ? (
            tokenLabel(placed)
          ) : (
            <span className="slot-empty">{s.slotEmpty}</span>
          )}
          {wrong && slot !== undefined && (
            <span className="slot-fix">
              {" "}
              {s.slotsShouldBe} {tokenLabel(slot.correctTokenId)}
            </span>
          )}
        </span>
      );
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

      {slotsAnswer && <p className="task-hint">{s.slotsHint}</p>}

      {slotsAnswer && (
        <div className="token-pool">
          {slotsAnswer.tokens.map((tok) => (
            <button
              key={tok.id}
              type="button"
              className={`token${activeToken === tok.id ? " token-active" : ""}`}
              disabled={checked}
              draggable={!checked}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", tok.id);
                e.dataTransfer.effectAllowed = "copy";
                setActiveToken(tok.id);
              }}
              onClick={() => setActiveToken(activeToken === tok.id ? null : tok.id)}
            >
              {tok.text[lang]}
            </button>
          ))}
        </div>
      )}

      {task.code &&
        (slotsAnswer ? (
          <pre className="code-block">
            <code>{renderCodeWithSlots()}</code>
          </pre>
        ) : (
          <pre className="code-block">
            <code>{task.code}</code>
          </pre>
        ))}

      {slotsAnswer && Object.keys(placements).length > 0 && !checked && (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setPlacements({});
            setActiveToken(null);
          }}
        >
          {s.btnClearSlots}
        </button>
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
        answer.kind !== "slots" && (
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
        )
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