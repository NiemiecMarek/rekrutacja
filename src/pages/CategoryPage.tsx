import { t } from "../i18n";
import type { Category, Lang } from "../types";

interface Props {
  category: Category;
  lang: Lang;
}

/**
 * Podstrona kategorii. Faza 1: pusta karta — zadania i poziomy dojdą
 * w Fazie 2 (generator) i Fazie 3 (logika przejść poziomów).
 */
export default function CategoryPage({ category, lang }: Props) {
  const s = t(lang);
  return (
    <section>
      <h2>{lang === "pl" ? category.namePl : category.nameEn}</h2>
      <div className="placeholder">
        <p className="placeholder-title">{s.categoryPlaceholderTitle}</p>
        <p>{s.categoryPlaceholderBody}</p>
      </div>
    </section>
  );
}