import { hasGenerator } from "../generator";
import TaskCard from "../components/TaskCard";
import { t } from "../i18n";
import type { Category, Lang } from "../types";

interface Props {
  category: Category;
  lang: Lang;
}

/**
 * Podstrona kategorii. Faza 2: kategorie z generatorem (na razie
 * „wielowątkowość”) renderują karty zadań; pozostałe zostają placeholderem
 * do Fazy 4 (Kontenery, Promptowanie AI).
 */
export default function CategoryPage({ category, lang }: Props) {
  const s = t(lang);
  return (
    <section>
      <h2>{lang === "pl" ? category.namePl : category.nameEn}</h2>
      {hasGenerator(category.id) ? (
        // key = reset stanu runnerra przy zmianie kategorii
        <TaskCard key={category.id} categoryId={category.id} lang={lang} />
      ) : (
        <div className="placeholder">
          <p className="placeholder-title">{s.categoryPlaceholderTitle}</p>
          <p>{s.categoryPlaceholderBody}</p>
        </div>
      )}
    </section>
  );
}