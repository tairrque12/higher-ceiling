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
    <button type="button" className="icon-btn" onClick={toggleTheme}>
      <span className="sr-only to-dark">{copy.mast.themeToDark}</span>
      <span className="sr-only to-light">{copy.mast.themeToLight}</span>
      <svg className="icon-moon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.5 3.2a8.2 8.2 0 1 0 6.3 12.4A7.2 7.2 0 0 1 14.5 3.2Z" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
      <svg className="icon-sun" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
        <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      </svg>
    </button>
  );
}
