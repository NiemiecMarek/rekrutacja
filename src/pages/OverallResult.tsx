import { CATEGORIES } from "../categories";
import { LEVEL_ORDER, TASKS_PER_LEVEL, overallRank } from "../run";
import { sublevelText, t } from "../i18n";
import type { CategoryResult, Lang } from "../types";

interface Props {
  lang: Lang;
  /** Wyniki ukończonych biegów (ulotne, trzymane w Appie). */
  progress: Record<string, CategoryResult>;
}

/** Rozbicie per poziom: „3/3 · 1/3 · —” (— = poziom nie zagrania w biegu). */
function levelsCell(result: CategoryResult): string {
  const reachedIdx = LEVEL_ORDER.indexOf(result.reached);
  return LEVEL_ORDER.map((lvl, i) =>
    i <= reachedIdx ? `${result.passed[lvl]}/${TASKS_PER_LEVEL}` : "—",
  ).join(" · ");
}

/**
 * Wynik ogólny (Faza 3): per kategoria (ranga + podpoziom + rozbicie poziomów)
 * oraz najniższa wspólna ranga jako wynik syntetyczny (decyzja 12.12.2026).
 */
export default function OverallResult({ lang, progress }: Props) {
  const s = t(lang);
  const done = CATEGORIES.map((c) => progress[c.id]).filter(
    (r): r is CategoryResult => r !== undefined,
  );
  const overall = overallRank(done);

  return (
    <section>
      <h2>{s.overallTitle}</h2>
      <p className="overall-intro">{s.overallIntro}</p>
      <table className="results-table">
        <thead>
          <tr>
            <th>{s.colCategory}</th>
            <th>{s.colRank}</th>
            <th>{s.colSublevel}</th>
            <th>{s.colLevels}</th>
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((c) => {
            const r = progress[c.id];
            return (
              <tr key={c.id}>
                <td>{lang === "pl" ? c.namePl : c.nameEn}</td>
                <td>
                  {r ? <span className={`rank-text rank-${r.rank}`}>{r.rank}</span> : s.rankNone}
                </td>
                <td>{r ? sublevelText(r.sublevel, s) : "—"}</td>
                <td>{r ? levelsCell(r) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="overall-note">
        {s.overallRankLabel}:{" "}
        <strong className={overall ? `rank-${overall}` : undefined}>
          {overall ?? s.rankNone}
        </strong>
      </p>
      {done.length === 0 && <p className="overall-note">{s.overallNoData}</p>}
    </section>
  );
}