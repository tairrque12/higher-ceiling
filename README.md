# Higher Ceiling Foundation

Official repository for **Higher Ceiling** ([higherceiling.org](https://higherceiling.org)) — helping students in grades 10–12 find a path, build a skill, and take a real first step after high school, then staying with them for the first year.

## The site is gated

Right now higherceiling.org is one landing page (`src/launch/`) that invites guides to sign up. The full site (`src/site/`, `src/join/`) is kept in the code but is not built or published. `/`, `/join/`, and `/privacy/` are the published pages. Old links such as `/join?role=mentor` open the landing page at its form. Unknown addresses return HTTP 404.

- `npm run build` builds the landing page.
- `npm run build:full` builds and tests the full site.
- To reopen the full site, set `FULL_SITE=true` as a build variable in Cloudflare Pages and redeploy.
- Signups are saved in the same `INTEREST` KV namespace as before. Landing page signups have `involvement: "guide"`, and `field` holds what they do.

## Site

`higherceiling.org` is a static Vite + React app for Cloudflare Pages.

The site lives in `src/site` (home, privacy, header and footer) and `src/join` (the application form). All home page copy is in `src/site/content.ts`. The live look, and the rules for every new page, are in [DESIGN.md](DESIGN.md). `src/site` and `src/join` still have the earlier look and must move to it before they reopen.

`src/brain`, `src/components`, `src/copy.ts`, `src/styles` and `public/{brain,landing,images}` belong to the previous design, which was vendored from RIQMIND. Nothing on the site imports them any more.

- `npm run dev` — local preview, including `POST /api/interest`
- `npm run build` — typecheck, copy checks, static output in `dist/`
- `node scripts/measure-type.mjs` — regenerate letter widths if the headline font changes
- `npm run og` — regenerate the share card and touch icon from a running preview
- Pages output directory: `dist`. The founding-list endpoint is `functions/api/interest.ts`.
- Signups are written to Workers KV through the `INTEREST` binding, declared in `wrangler.toml` (the source of truth for Pages bindings): production uses `higher-ceiling-interest`, every preview deployment uses `higher-ceiling-interest-preview`. If the binding is missing or the write fails, `POST /api/interest` returns a 5xx with `{"stored":false}` and the form shows an error. It never reports a signup that was not saved.
- A guide can add their city, phone, a link, and what they could show a student after signing. The form sends back the random `id` from the first response as `update`, and the fuller record replaces the first. No second email is sent.
- `src/interest/handler.ts` holds the endpoint logic. After a successful write it calls `sendConfirmation` (`src/interest/confirmation.ts`), which emails the person through Resend, and `sendAlert` (`src/interest/alert.ts`), which emails info@higherceiling.org about the signup. Both need the `RESEND_API_KEY` secret. Signups from preview addresses arrive marked [Test].
- The records are a youth email and phone list. KV has no point-in-time backup, so treat export and backup as required follow-up work.

## Playbook & Engineering Docs
- [Company Bot Operating Standard](docs/COMPANY_STANDARD.md) — company-wide operating rules for bot teams (adopted 2026-12-04).
- [AI Software Factory Playbook](docs/AI_SOFTWARE_FACTORY_PLAYBOOK.md) — workflow, role boundaries, testing, security gates, and operations for building with AI coding agents.
- [Repo Text-to-Code Audit Prompt](docs/REPO_TEXT_AUDIT.md) — audit and blinded ablation prompt for replacing agent-facing prose with deterministic types, lints, and tests.
