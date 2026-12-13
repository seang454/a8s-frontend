const themeScript = `
  (function () {
    try {
      var storageKey = "autonomous-theme";
      var storedTheme = window.localStorage.getItem(storageKey);
      var docTheme = document.documentElement.dataset.theme;
      var theme = storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : (docTheme === "light" || docTheme === "dark" ? docTheme : "light");
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      document.cookie = storageKey + "=" + theme + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch (error) {
      document.documentElement.dataset.theme = "light";
      document.documentElement.style.colorScheme = "light";
      document.documentElement.classList.remove("dark");
    }
  })();
`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
