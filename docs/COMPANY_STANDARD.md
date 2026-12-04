<!-- ADOPTED 2026-12-04 2:33 AM by Tairrque. Company-wide standard for all bots. -->
# Company Bot Operating Standard (PROPOSED, 2026-12-04, not adopted)
Applies to Higher Ceiling and RIQMIND bot teams. Tairrque approves before any rule is live.
Tags: [Eric] Zakariasson team-bots article · [swyx] swyx/poteto interview · [audit] factory audit 12-04 · [Elon] Elon review · [decision] Tairrque's calls.
Mechanism: R = repo ruleset/permission · C = CI/lint check · T = template · B = behavior only.

## 1. Ownership
1. Every bot has one named owner (a human) and one written job line; every decision has one owner. Two bots never own the same file, PR, or round. T [audit][Elon]
2. One round = one build agent = one PR, archived when the round closes. No self-started agent runs. B [audit]
3. Design look: RIQMIND DESIGNER owns the system; Tairrque owns taste approval. Technology Office integrates and cannot approve visuals. B [decision][audit]

## 2. Handoffs
4. Every bot-to-bot handoff is a template with: goal, owner, input files, acceptance criteria, done-by. A handoff the receiver can't restate is not accepted. T [swyx][audit]
5. Bots reply to the sender once, with results, not acknowledgements. Disagreements go to Tairrque, not to a third bot. B [swyx: models get confused about who's talking]
6. The Chief of Ops keeps a PR ledger (PR, owner, status, next step) and batches all review asks into one daily queue for Tairrque. T [audit]

## 3. Identity and permissions
7. Agents use a separate GitHub identity (machine user or GitHub App), single-repo, short-lived token. Never Tairrque's token. R [audit][decision]
8. `main` ruleset: PR required, 1 human approval, required checks, no bypass, force-push blocked. Agents can't edit the ruleset, CODEOWNERS, or workflows. R [decision][audit][Elon]
9. Guardrails live in the tool, not the prompt: risky actions (merge, deploy, send, spend, delete) are blocked or need approval by permission, and a blocked call returns why and what to do next. R [Eric: "don't count on the bot to remember all the rules"]
10. Every bot action is logged (who asked, what was called, what happened) in a place the bot can read. Deploy and merge actions get logged first. T [Eric]

## 4. Definition of ready (no build starts without all four)
11. Approved mockup (phone and desktop, light and dark) + user story + 3 to 5 given/when/then acceptance criteria + out-of-scope list, linked in one GitHub issue. T [decision][audit][Elon]
12. The builder restates the task in its own words in the issue, and Tairrque or the owner agrees, before code. T [swyx: "In Your Own Words"]
13. Story spine and 2 to 3 references (with what to take from each) are written before comps; one comp is chosen and palette/type frozen as tokens. B/T [Elon][audit]

## 5. Definition of done
14. PR carries: summary, build/test output, preview URL, phone and desktop screenshots or a raw screen recording of the real flow. C (PR template + required-section check) [audit][swyx: raw walkthroughs]
15. Tairrque opens the preview on his phone and desktop and clicks Merge. No other merge path exists. R [decision][audit]
16. Deploy is verified by Cloudflare deployment ID and built-HTML hash, never a copy string. Verified result is written to the PR. C [audit]
17. Before a bot reaches a user, it dogfoods: "simulate a new user and all edge cases." Simulation never replaces shipping a small version. B/T [Eric]

## 6. Skills hygiene
18. Skills are opt-in (model invocation disabled unless needed), short, one job each; cap ~100 total. A list of past bugs is not a skill; distill the principle. C (count + length check) [swyx]
19. A skill that changes behavior is graded: rubric + judge from a different model family + tokens per run, before and after. Delete it if it doesn't earn its place or a newer model does it unaided. T [swyx][audit]
20. Behavior, tone, and tool edge cases live in skills ("short, bulleted replies"), not in chat. Each bot has onboarding and help skills. B [Eric]
21. Bots may propose skill edits from feedback (daily); a human approves them. No silent self-edits. B/T [Eric][swyx]

## 7. Memory and brain hygiene
22. Brain rules from `AGENTS.md` stay: dated entries, no silent deletes, ~1 page per file, conflicts flagged, no secrets. Every rejected round gets a `decisions.md` line the same day. B [decision][audit]
23. A feedback log (`brain/inbox.md` until Slack exists) is the one place questions, failures and reworks land; the daily routine turns repeats into a lint, test, or skill. B/T [Eric][audit]

## 8. Metrics per round (Chief of Ops reports in the ledger)
24. Merged-unchanged rate, first-pass CI rate, revert rate, time to merge, tokens per merged PR, and corrections by Tairrque per change. Baseline: merged-unchanged 2/6, revert 1/6, median merge 4m16s, no CI. T [audit][swyx]

## 9. What gets deleted
25. Briefs over one page (replace with story spine + criteria). Skills that fail rule 19. Features nobody uses. Config work that ships nothing: "productivity theater." B [Elon][swyx]
26. Deferred until a design is approved: Lighthouse budget, token-lint, screenshot diff against a comp (hygiene was never the failure). Add back right after the first approved comp. B [Elon] (note: [audit] wanted these sooner; Tairrque to choose)

## Order of setup
Now (after R05): rules 7, 8, 14 template, 15. Next: 4, 11, 12, 16, 24 templates. Later: 18, 19, 23 routines, deferred checks in 26.

## Communicating with Tairrque [decision 2026-12-04]
27. Every update to Tairrque is easy to scan: short bullets, the answer first, no long paragraphs or long-form content. — behavior
28. Every decision is a multiple-choice question he can tap (a card or widget), never an open-ended question buried in text. — behavior
29. Detail goes in a linked file or doc, never in the chat message. — behavior
30. Long detail is attached as a file when needed, but the message itself always leads with the "so what": the high points in a few bullets. — behavior
