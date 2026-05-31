import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AigcResourceGallery } from "./aigc-react";
import { createDemoResourceRegistry } from "./demoResourceRegistry";
import { normalizeLanguage } from "./i18n";

export function App() {
  const { i18n, t } = useTranslation();
  const language = normalizeLanguage(i18n.language);
  const registry = useMemo(() => createDemoResourceRegistry(language), [language]);
  const resourceHandles = registry.listHandles();

  return (
    <main>
      <header className="gallery-hero">
        <div className="hero-row">
          <p className="eyebrow">{t("app.eyebrow")}</p>
          <label className="language-switch">
            <span>{t("app.language")}</span>
            <select value={language} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
              <option value="en">English</option>
              <option value="zh">中文</option>
            </select>
          </label>
        </div>
        <h1>{t("app.title")}</h1>
        <p>{t("app.description")}</p>
      </header>

      <AigcResourceGallery handles={resourceHandles} />
    </main>
  );
}
