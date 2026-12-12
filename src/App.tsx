import { useState } from "react";
import { CATEGORIES } from "./categories";
import { t } from "./i18n";
import type { Lang } from "./types";
import CategoryPage from "./pages/CategoryPage";
import OverallResult from "./pages/OverallResult";

type Tab = string; // id kategorii lub "overall"

export default function App() {
  const [lang, setLang] = useState<Lang>("pl");
  const [tab, setTab] = useState<Tab>("overall");
  const s = t(lang);

  const tabs: { id: Tab; label: string }[] = [
    ...CATEGORIES.map((c) => ({
      id: c.id,
      label: lang === "pl" ? c.namePl : c.nameEn,
    })),
    { id: "overall", label: s.tabOverall },
  ];

  const active = CATEGORIES.find((c) => c.id === tab);

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <h1 className="header-title">{s.appTitle}</h1>
          <div className="lang-switch" aria-label={s.langLabel}>
            {(["pl", "en"] as const).map((l) => (
              <button
                key={l}
                type="button"
                className={l === lang ? "lang-btn active" : "lang-btn"}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <p className="header-subtitle">{s.appSubtitle}</p>
      </header>

      <nav className="tabs">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === tab ? "tab active" : "tab"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <main className="content">
        {active ? (
          <CategoryPage category={active} lang={lang} />
        ) : (
          <OverallResult lang={lang} />
        )}
      </main>

      <footer className="footer">
        MVP: całość działa w przeglądarce — zero zapisu danych kandydata.
      </footer>
    </div>
  );
}