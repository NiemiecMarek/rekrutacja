import CategoryRun from "../components/CategoryRun";
import { hasGenerator } from "../generator";
import { t } from "../i18n";
import type { RunState } from "../run";
import type { Category, Lang } from "../types";

interface Props {
  category: Category;
  lang: Lang;
  run: RunState | null;
  onStart: () => void;
  onRunChange: (run: RunState) => void;
  onRestart: () => void;
  onGoOverall: () => void;
}

/**
 * Podstrona kategorii. Faza 3: kategorie z generatorem (na razie
 * „wielowątkowość”) prowadzą przebieg poziomów; pozostałe zostają
 * placeholderem do Fazy 4 (Kontenery, Promptowanie AI).
 */
export default function CategoryPage({
  category,
  lang,
  run,
  onStart,
  onRunChange,
  onRestart,
  onGoOverall,
}: Props) {
  const s = t(lang);
  return (
    <section>
      <h2>{lang === "pl" ? category.namePl : category.nameEn}</h2>
      {hasGenerator(category.id) ? (
        <CategoryRun
          categoryId={category.id}
          lang={lang}
          run={run}
          onStart={onStart}
          onRunChange={onRunChange}
          onRestart={onRestart}
          onGoOverall={onGoOverall}
        />
      ) : (
        <div className="placeholder">
          <p className="placeholder-title">{s.categoryPlaceholderTitle}</p>
          <p>{s.categoryPlaceholderBody}</p>
        </div>
      )}
    </section>
  );
}