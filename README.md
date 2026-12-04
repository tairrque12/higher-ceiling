# Higher Ceiling Foundation

Official repository for **Higher Ceiling** ([higherceiling.org](https://higherceiling.org)) — helping rising high school seniors discover what they're good at through firsthand exposure, then decide what to do after graduation with a mentor who's taken the path they're considering.

## Site

`higherceiling.org` is a static Vite + React app for Cloudflare Pages.

Brain engine and tokens vendored from tairrque12/RIQMIND @ 42f534d.

- `npm run dev` — local preview, including `POST /api/interest`
- `npm run build` — typecheck, copy checks, static output in `dist/`
- Pages output directory: `dist`. The founding-list endpoint is `functions/api/interest.ts`.
- Bind a KV namespace named `INTEREST` when you want submissions kept. Until then the endpoint validates and confirms, and `hello@higherceiling.org` is the backup.

## Playbook & Engineering Docs
- [Company Bot Operating Standard](docs/COMPANY_STANDARD.md) — company-wide operating rules for bot teams (adopted 2026-12-04).
- [AI Software Factory Playbook](docs/AI_SOFTWARE_FACTORY_PLAYBOOK.md) — workflow, role boundaries, testing, security gates, and operations for building with AI coding agents.
- [Repo Text-to-Code Audit Prompt](docs/REPO_TEXT_AUDIT.md) — audit and blinded ablation prompt for replacing agent-facing prose with deterministic types, lints, and tests.
