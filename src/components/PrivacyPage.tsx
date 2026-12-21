import { privacyCopy } from "@/analytics/privacy";

export function PrivacyPage() {
  return (
    <div className="privacy-page">
      <header className="privacy-header">
        <a href="/" className="privacy-wordmark">
          HIGHER CEILING
        </a>
        <a href="/" className="privacy-return">
          Return home <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main className="privacy-main">
        <p className="privacy-eyebrow">{privacyCopy.eyebrow}</p>
        <h1>{privacyCopy.title}</h1>
        <p>{privacyCopy.summary}</p>
        <p>{privacyCopy.masking}</p>
        <p>{privacyCopy.sale}</p>
        <p className="privacy-contact">{privacyCopy.contact}</p>
      </main>
    </div>
  );
}
