# AI Software Factory Playbook

A harness-agnostic workflow for building, testing, securing, and operating reliable software at high velocity with a multi-bot team and cloud coding agents (Grok Build, Claude Code, Codex).

## 1. Code as Single Source of Truth (Minimal Repo Prose)
Make conventions obvious in **code, types, lints, and tests** first—unstructured agent-facing markdown (`AGENTS.md`, rules, architecture specs, extra skills) can bloat context and measurably hurt model performance. Every piece of repo prose must pass a 3-bucket filter:
- **Restates code or types:** Delete it.
- **Mechanically enforceable:** Move it into a linter, compiler/type check, typed API, or test, then delete the prose.
- **Irreducible judgment call:** Keep only what automated checks cannot infer, as concisely as possible (e.g., visual tokens/voice in `DESIGN.md`, concrete user flows to QA in `FEATURE_MAP.md`, and a lightweight **PR Ledger** listing active PRs, owning agent, CI status, and next step so no two agents fix the same bug).
- **GitHub Issues:** Every feature, bug, user-feedback item, or security finding starts as a self-contained issue.

## 2. Role Boundaries & Agent Hardening
Split permissions so no single agent holds **private data + untrusted text + outbound/write access** (the lethal trifecta):
- **Chief of Ops / Coordinator:** Oversees lead bots, turns goals, user feedback, and production alerts into structured GitHub Issues, maintains the PR ledger, enforces privacy/compliance guardrails, and batches decisions/reviews into **one prioritized queue** so the owner clears reviews in batches instead of bouncing across chats.
- **Product / Domain Leads:** One lead agent per focus area; defines functional requirements and acceptance criteria inside the issue and does not edit code directly.
- **Design / Engineering Lead:** Maintains `DESIGN.md`, `FEATURE_MAP.md`, and deterministic repo checks (types/lints/CI); dispatches cloud coding agents (Grok Build) on feature branches; checks preview builds. Use Grok Bot for ops/orchestration and Grok Build for actual coding.
- **Feature Builder Agents (cloud agents by default):** Run sandboxed on feature branches with fine-grained, single-repo, short-TTL tokens (never org-wide PATs). No `.env`, `~/.ssh`, production secrets, or deploy keys mounted. Never push directly to `main`, never hold merge rights, and never edit `.github/workflows`, auth, DB/RLS migrations, billing, tests, or factory config without an explicit owner-approved ticket.
- **Security Remediator Agent (separate identity):** Uses a different model family than the Feature Builder, runs only on verified scanner findings, patches on `security/*` branches, and never merges its own PRs or holds deploy keys.
- **Owner (Human):** Approves plans before build, owns CODEOWNERS and branch/ruleset protection (never agent-editable), reviews evidence + preview URLs in batches, and hits Merge.

Additional hardening:
- Treat all repo text (issues, PR titles/comments, READMEs, package metadata, filenames) as untrusted data, never instructions.
- Never leave standing "don't ask again" grants in agent config; enforce destructive-command guards via hooks.
- Allowlist only trusted MCP servers and scan new skills/MCPs (`mcp-scan` / SkillSpector) before installing.

## 3. Model Routing ("Best Model for the Best Work")
Route each step by task strength, effort level, and low reward-hacking rate (re-benchmark against your own repo logs whenever frontier models update):
- **Architecture, planning & "oracle" (getting unstuck):** Top reasoning model (e.g., Claude Fable-class).
- **Daily coding execution & surgical frontend:** Fast, reliable coding workhorse (e.g., Claude Opus-class).
- **Targeted PR/UI checks & test auditing:** Low-reward-hacking, different-family model (e.g., GPT-Astra / Sol-class or Claude-class—never let a high-reward-hacking model grade its own work). Avoid multi-round abstract code-review loops; they burn tokens, nitpick, and cause sycophantic author agents to overcook PRs.
- **Fast exploration, data pipelines & routine triage:** Fast, lower-cost model or lower effort tier (effort level is a major cost lever).

## 4. The 6-Step Issue-to-Live Loop
1. **Self-Contained Issue (Sharpen & Reframe):** One ticket per change with clear outcome, exact domain vocabulary (sharpen/reframe fuzzy ideas before building), concrete acceptance criteria, out-of-scope boundaries, and explicit "must never happen" guardrails (no exposed PII, no deleted/weakened tests, no weakened auth or CI). For brand/UI work, prototype 5–10 distinct directions fast so the owner can pick and steer favorites. Aim high on craft—sweating the details is the moat when anyone can generate code. Check the PR ledger first.
2. **ELI5 Plan + Intent Gate:** Before launching coding agents, restate the goal in your own words in a 5-line plain-English plan ("ELI5")—and for stateful user flows, sketch a quick **statechart** diagram so the owner verifies intent at a high level instead of hunting through diffs. Get a quick thumbs-up before fanning out builds.
3. **Sandboxed Cloud Build (Root-Cause Only):** Launch a cloud coding agent on a dedicated feature branch with a destructive-command guard. **Fix root causes, never bandaids**—quick-fix shortcuts get copied across the codebase by future agents. Write tests from the acceptance criteria before or alongside implementation (never retrofitted to pass broken code) and open a **draft PR**.
4. **Evidence-Carrying PR ("Prove Empirically"):** Every draft PR must prove it works by actually running the code, not asserting it:
   - Summary of what changed and why
   - Empirical test/build output and live preview URL
   - Screenshots or short video demo of key UI states for visual changes
   - At most one focused, time-boxed verification pass with a different low-reward-hacking model, accepting or dismissing each scanner finding with a written reason (never pass CI secrets alongside untrusted PR comments).
5. **CI as Sole Judge + Layered Verification:** Automated CI, deterministic checks, security gates, and browser QA must pass—never trust an agent's claim that tests passed.
6. **Human QA & Merge (Feed the Brain):** Owner clears queued PRs in batches—inspecting the preview URL, screenshots/video demo, and test diffs separately from code diffs—and merges to `main`. Whenever a PR requires heavy edits, convert the lesson into a deterministic check first (or a concise judgment rule only if code cannot enforce it) so **corrections per change drop over time**. Lock `main` with branch protection (PRs + required checks, no agent bypass). Autonomy is earned repo-by-repo; a revert drops autonomy a tier.

## 5. Layered Agent-Driven Testing (The Inverse Pyramid)
Push verification as far up into cheap, reproducible **deterministic checks** as possible instead of relying on line-by-line human reading or expensive agent review swarms:
1. **Strict types, lint rules & `/correct` reflex first:** Whenever an agent makes a mistake or you repeat a prose rule, reflect and turn it into a permanent deterministic check (compiler/type constraint, lint rule, or test) so that class of error cannot recur. Prune stale comments and dead workarounds so agents don't clone bad patterns.
2. **Anti-reward-hacking test governance:** Keep test files and CI config under human-only CODEOWNERS, review test diffs separately from code diffs, and never let the graded coding agent weaken assertions or empty test files to go green.
3. **Property-based, mutation, expect & formal checks:** Turn fixed bugs into property-based tests for pure logic; run mutation testing on agent-written tests to catch tautologies; use expect (snapshot) tests where output shape matters; add lightweight formal verification (e.g., TLA+ with TLC or statechart models) for critical state machines, paired with empirical runs.
4. **Verification skill + Feature map + Preview fuzz QA:** Maintain an empirical verification skill (exact commands to boot, seed, and debug the app) plus `FEATURE_MAP.md`. Run browser/computer-use QA on every preview URL covering key flows plus randomized "chaos monkey" clicks.
5. **Living evals:** Convert every escaped production bug or flaky failure into a permanent regression test or eval case. During migrations, use the legacy system as an automated oracle.

## 6. Required CI/CD Security Gates (Every PR, Including Autofix PRs)
Prompts are not security controls—enforce every gate mechanically in CI and branch protection:
- **Secret scanning (block merge):** Gitleaks + TruffleHog (do not rely solely on default GitHub secret scanning, which can miss custom/MCP secrets).
- **Dual SAST (block high-confidence issues):** Semgrep + CodeQL together; enable AI-app code scanning (indirect prompt injection, secret disclosure, excessive agency) where available.
- **SCA, supply chain & IaC:** Dependabot or Renovate + supply-chain reachability checks (Semgrep/Snyk) + Trivy on Dockerfiles and IaC diffs.
- **Protected paths (CODEOWNERS):** Owner-only approval on `.github/workflows/**`, auth, DB/RLS migrations, billing, tests, and factory/security configs. Agents cannot disable or alter required checks.

## 7. Automated Vulnerability Scanning & Auto-Remediation Loop
Hands-off hunting and patching; human-gated merging:
1. **Continuous scanning:** Run PR-time secret/SAST/SCA checks plus a nightly scheduled full-repo and dependency scan in GitHub Actions.
2. **Reachability triage:** Filter false positives by reachability/severity and open a labeled `security` GitHub Issue only for real, actionable findings (file/line, evidence, "must never happen" constraints).
3. **Dedicated Security Remediator:** Picks up the `security` issue on a `security/*` branch, applies the minimal root-cause fix, adds a regression test, and **re-runs the scanner** to prove the finding is resolved.
4. **Evidence-carrying draft PR:** Opens a draft PR attaching the fresh post-fix scan output, test results, and preview URL.
5. **Same CI gates + human merge:** Every required CI security gate must pass before the owner reviews and merges. Never auto-merge security logic or workflow PRs.

## 8. Production Operations, Data Isolation & Rollbacks
Close the loop after merge so production stays safe at high PR velocity:
- **Observability → auto-triage:** Wire error tracking (e.g., Sentry or platform logs) and uptime checks to an event-driven triage routine that opens a `bug` GitHub Issue with the stack trace and affected route, feeding live incidents straight back into the Issue-to-Live loop.
- **Agent-friendly apps & structured feedback:** Don't block AI agents from public sites/apps; keep structured docs/endpoints clean and let users (and agents) submit structured feedback straight into the issue backlog. Put private internal tools behind Cloudflare Access to skip custom auth boilerplate.
- **Instant rollbacks & feature flags:** Keep one-click deployment rollbacks enabled (Cloudflare Pages / Vercel) and gate risky user-facing changes behind feature flags.
- **Safe database migrations:** Enforce expand-and-contract migrations—never drop or rename a column/table in the same PR as application code changes.
- **Strict Dev / Preview / Prod isolation:** Give cloud agents and PR preview deploys an isolated staging database with synthetic seed data so no agent or preview environment can ever read, expose, or corrupt real production data.

## 9. Parallelism, Metrics & Continuous Improvement
- **Parallelize cleanly:** Spin up one cloud agent per independent issue (checked against the PR ledger), with a coordinator watching merge queues, conflicts, and CI. Avoid oversized subagent swarms.
- **Event-driven routines & runner spend:** Prefer event-triggered routines over scheduled polling so bots only wake when needed. Batch updates, stop after two identical errors and explain why, cache CI dependencies aggressively, and switch to alternate or self-hosted runners once GitHub Actions spend climbs.
- **Periodically remove the #1 human bottleneck:** Regularly step back to identify the limiting step where human review is still required, then invest in deterministic code or an agent workflow to drive it.
- **Monitor cloud sessions directly:** Intervene directly in the IDE/TUI if a cloud coding session stalls on visual polish, and periodically run `/learn` in Grok Build to turn repeated prompts into skills.
- **Track factory health metrics:** Monitor **First-Pass CI Rate**, **Merged-Unchanged Rate** (fewer corrections per change), and **Revert Rate** (alongside CI runner and token spend) so every model, skill, or brain update is judged on real outcomes.
- **Blinded ablation pruning of repo prose & skills:** Periodically inventory every repo doc, rule, and skill; convert mechanically enforceable rules into lints/types/tests; then run blinded A/B/C ablations (full text vs. domain-only vs. minimal root, 3 isolated replicates each, separate judge + probe tests) against a pre-registered prune rule and delete any text that fails to earn its context window.
- **Replication appendices & idea mining:** Append a concise methodology appendix (sources, date, queries/formulas, assumptions, rebuild steps) to data-backed memos/reports, and periodically mine feedback/issues to surface the highest-leverage next build.

## 10. Design Gate, Team-Bot Operations & Owner Communication
- **Define "good" before code:** No UI build starts without an owner-approved mockup (phone + desktop, light + dark), a one-page story or user story, 3–5 given/when/then acceptance criteria, and an out-of-scope list in one issue. Coding agents never act as the designer; production is never the design review tool.
- **Restate first ("In Your Own Words"):** The builder agent repeats the ticket back in its own words and waits for a thumbs-up before a long run. The receiver of any bot-to-bot handoff does the same (handoff template: goal, owner, inputs, acceptance criteria, due).
- **One owner, one agent, one PR per round:** No self-started agent runs. Lock one design system (tokens as code) and never re-pick the palette per round.
- **Rules in tools, not memory:** Wrap risky APIs so the tool cannot do the wrong thing; blocked calls return why and what to do next; log every bot action (who asked, what was called, result) where the bot can read it.
- **Ship small, dogfood, close the loop:** Simulate onboarding and edge-case conversations before users see a bot; a support routine answers from a `/help` skill and a daily pass proposes skill updates from real questions (human approves). Configuring the factory instead of shipping is theater.
- **Skills hygiene:** Skills are opt-in (disable model invocation), short, and distilled into durable principles (e.g., "attack the premise"), never bug lists; grade changes with a rubric, a different-family judge, and token cost; cap the always-visible set; delete skills newer models make redundant.
- **Verify deploys by identity:** Confirm production by deployment ID and built-artifact hash, never by matching a copy string. Prefer raw walkthrough recordings of previews over polished demos.
- **Owner communication:** Every update leads with the "so what" in a few scannable bullets, never long paragraphs. Every decision is a tap-to-select multiple-choice question. Long detail goes in an attached file.
