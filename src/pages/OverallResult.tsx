import { CATEGORIES } from "../categories";
import { t } from "../i18n";
import type { Lang } from "../types";

interface Props {
  lang: Lang;
}

/**
 * Wynik ogólny. Faza 1: placeholder — lista kategorii bez wyników.
 * Faza 5: agregacja — per kategoria (ranga + podpoziom) oraz
 * najniższa wspólna ranga jako wynik syntetyczny (decyzja 12.12.2026).
 */
export default function OverallResult({ lang }: Props) {
  const s = t(lang);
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
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((c) => (
            <tr key={c.id}>
              <td>{lang === "pl" ? c.namePl : c.nameEn}</td>
              <td>{s.rankNone}</td>
              <td>—</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="overall-note">{s.overallNoData}</p>
    </section>
  );
}