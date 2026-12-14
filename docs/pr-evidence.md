# Pull request evidence

A pull request body has to show proof against its acceptance criteria before review. `scripts/check-pr-evidence.mjs` is the checker. `scripts/lib/pr-evidence.mjs` holds the rules and does no I/O.

GitHub copies `.github/pull_request_template.md` into the body when someone opens a pull request. It reads that file from the repository's default branch, so the template is what new pull requests show after this change is on `main`.

## How the checker works

Pass a file path, or pipe the body on stdin:

```bash
node scripts/check-pr-evidence.mjs pr-body.md
npm run check:pr-evidence -- pr-body.md
```

The body needs these headings. Order does not matter. The template in `.github/pull_request_template.md` lists them in this order:

1. `## Config or infra diffs`
2. `## Story link`
3. `## Acceptance criteria and evidence`
4. `## Preview URL`
5. `## Build and test output`

Fenced code blocks (a line of three or more backticks, or ~~~, with any info string), inline code spans, and HTML comments are removed before headings are parsed and before a section is checked for text, an image, or an https URL. A heading that appears twice fails. A section that is only a comment, a fence, or inline code is empty. The template keeps its guidance in comments so an unfilled body fails.

Rules:

- Config or infra diffs must contain text. `None` is valid text.
- Story link must contain text.
- Acceptance criteria and evidence must include at least one image or video link. Any of these counts: a markdown image (`![alt](url)`), an `<img>` tag with a non-empty `src`, a `github.com/user-attachments/` URL, or a link whose path ends in `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.mp4`, `.mov`, or `.webm`. Naming a file type in a sentence does not count.
- Preview URL must contain an `https://` URL with a host. `http://` does not count.
- Build and test output must contain text.

Success prints `pr-evidence: ok` and exits 0. Failure prints one `pr-evidence:` line per problem and exits non-zero. A missing file exits non-zero with `PR body file not found`.

## Step for Platform to add later

This repository does not ship that workflow. Platform adds it. It runs on `pull_request` types `opened`, `edited`, and `synchronize`.

The body is passed in the `PR_BODY` environment variable (`github.event.pull_request.body`). A Node process writes that variable to a file. The shell script never contains the body. GitHub substitutes `${{ }}` in a `run` script before the shell starts, so putting the body there would break on quotes and newlines.

```yaml
name: PR evidence

on:
  pull_request:
    types: [opened, edited, synchronize]

jobs:
  pr-evidence:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Write the pull request body
        env:
          PR_BODY: ${{ github.event.pull_request.body }}
        run: |
          node --input-type=module -e 'import fs from "node:fs"; fs.writeFileSync("pr-body.md", process.env.PR_BODY ?? "", "utf8")'
      - name: Check pull request evidence
        run: |
          node scripts/check-pr-evidence.mjs pr-body.md
```
