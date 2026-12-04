import { copy } from "@/copy";

function Icon({ d }: { d: string }) {
  return (
    <svg className="ld-foot-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function FooterColophon() {
  const mail = `mailto:${copy.footer.email}`;
  return (
    <footer className="ld-foot" id="colophon" aria-labelledby="h-colophon">
      <div className="ld-foot-pin">
        <p className="sr" id="h-colophon">
          {copy.footer.mottoLabel}
        </p>
        <div className="ld-mark-fallback" aria-hidden="true">
          <p className="ld-tier ld-tier-1">{copy.footer.wordmark}</p>
          <p className="ld-tier ld-tier-2">{copy.footer.think}</p>
          <p className="ld-tier ld-tier-3">{copy.footer.dream}</p>
        </div>
        <nav className="ld-elsewhere" aria-label={copy.footer.nav}>
          <ul className="ld-elsewhere-list">
            <li>
              <a className="ld-elsewhere-link" href="/join">
                <Icon d="M5 12.5l4.5 4.5L19 7" />
                <span className="ld-elsewhere-text">
                  Join The Higher Ceiling Fellowship <span aria-hidden="true">↑</span>
                </span>
              </a>
            </li>
            <li>
              <a className="ld-elsewhere-link" href={mail} aria-label={copy.footer.mentorLabel}>
                <Icon d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                <span className="ld-elsewhere-text">
                  {copy.footer.mentor} <span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
            <li>
              <a className="ld-elsewhere-link" href={mail} aria-label={copy.footer.emailLabel}>
                <Icon d="M3 5h18v14H3zM3 6l9 7 9-7" />
                <span className="ld-elsewhere-text">
                  {copy.footer.email} <span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
          </ul>
          <a className="ld-elsewhere-link ld-contact" href="mailto:hello@higherceiling.org">
            <span className="ld-elsewhere-text">Questions? hello@higherceiling.org</span>
          </a>
        </nav>
        <p className="ld-foot-legal">
          <span>{copy.footer.chapters}</span>
          <span>{copy.footer.credit}</span>
        </p>
      </div>
    </footer>
  );
}
