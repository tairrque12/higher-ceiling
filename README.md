# Higher Ceiling Foundation

Official repository for **Higher Ceiling** ([higherceiling.org](https://higherceiling.org)) — helping rising high school seniors discover what they're good at through firsthand exposure, then decide what to do after graduation with a mentor who's taken the path they're considering.

## Site

`higherceiling.org` is a static Vite + React app for Cloudflare Pages.

Brain engine and tokens vendored from tairrque12/RIQMIND @ 42f534d.

- `npm run dev` — local preview, including `POST /api/interest`
- `npm run build` — typecheck, copy checks, static output in `dist/`
- The founder section is off by default. Set the build environment variable `VITE_SHOW_FOUNDER=true` and rebuild to show it; unset it or set it to `false` and rebuild to hide it again. The setting applies to both prerendered and client-rendered pages.
- Pages output directory: `dist`. The founding-list endpoint is `functions/api/interest.ts`.
- Signups are written to Workers KV through the `INTEREST` binding, declared in `wrangler.toml` (the source of truth for Pages bindings): production uses `higher-ceiling-interest`, every preview deployment uses `higher-ceiling-interest-preview`. If the binding is missing or the write fails, `POST /api/interest` returns a 5xx with `{"stored":false}` and the form shows an error. It never reports a signup that was not saved.
- `src/interest/handler.ts` holds the endpoint logic. After a successful write it calls `sendConfirmation` (`src/interest/confirmation.ts`), currently a no-op placeholder for the confirmation email.
- The records are a youth email and phone list. KV has no point-in-time backup, so treat export and backup as required follow-up work.

## Playbook & Engineering Docs
- [Company Bot Operating Standard](docs/COMPANY_STANDARD.md) — company-wide operating rules for bot teams (adopted 2026-12-04).
- [AI Software Factory Playbook](docs/AI_SOFTWARE_FACTORY_PLAYBOOK.md) — workflow, role boundaries, testing, security gates, and operations for building with AI coding agents.
- [Repo Text-to-Code Audit Prompt](docs/REPO_TEXT_AUDIT.md) — audit and blinded ablation prompt for replacing agent-facing prose with deterministic types, lints, and tests.
