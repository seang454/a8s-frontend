const localeScript = `
  (function () {
    try {
      var storageKey = "autonomous-locale";
      var storedLocale = window.localStorage.getItem(storageKey);
      var locale = storedLocale === "KH" ? "KH" : "EN";
      document.documentElement.lang = locale === "KH" ? "km" : "en";
      document.documentElement.dataset.locale = locale;
    } catch (error) {
      document.documentElement.lang = "en";
      document.documentElement.dataset.locale = "EN";
    }
  })();
`;

export function LocaleScript() {
  return <script dangerouslySetInnerHTML={{ __html: localeScript }} />;
}
