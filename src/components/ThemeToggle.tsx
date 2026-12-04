import { copy } from "../copy";
import { THEME_KEY } from "../landing/tier";

function toggleTheme() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  try {
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
  } catch {
    /* private mode */
  }
}

export function ThemeToggle() {
  return (
    <button type="button" className="toggle" onClick={toggleTheme}>
      <span className="sr-only to-dark">{copy.mast.themeToDark}</span>
      <span className="sr-only to-light">{copy.mast.themeToLight}</span>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5Z" fill="currentColor" />
      </svg>
    </button>
  );
}
