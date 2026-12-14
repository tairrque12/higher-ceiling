// Pure checks for a pull request body. No I/O.
// HTML comments are guidance only: they never count as section content.

export const REQUIRED_SECTIONS = [
  "Config or infra diffs",
  "Story link",
  "Acceptance criteria and evidence",
  "Preview URL",
  "Build and test output",
];

const EVIDENCE_SECTION = "Acceptance criteria and evidence";
const PREVIEW_SECTION = "Preview URL";

const MEDIA_EXT = "png|jpe?g|webp|gif|mp4|mov|webm";

export function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, "");
}

function fenceOpen(line) {
  const tick = /^[ \t]*(`{3,})([^`]*)$/.exec(line);
  if (tick) return { char: "`", len: tick[1].length };
  const tilde = /^[ \t]*(~{3,})(.*)$/.exec(line);
  if (tilde) return { char: "~", len: tilde[1].length };
  return null;
}

function fenceClose(line, open) {
  const match = /^[ \t]*([`~]+)\s*$/.exec(line);
  if (!match) return false;
  const marker = match[1];
  return marker[0] === open.char && marker.length >= open.len;
}

export function stripFencedCode(text) {
  const lines = String(text).split(/\r?\n/);
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    const open = fenceOpen(lines[i]);
    if (!open) {
      kept.push(lines[i]);
      continue;
    }
    i += 1;
    while (i < lines.length && !fenceClose(lines[i], open)) i += 1;
    kept.push("");
  }
  return kept.join("\n");
}

export function stripInlineCode(text) {
  const source = String(text);
  let out = "";
  let i = 0;
  while (i < source.length) {
    if (source[i] !== "`") {
      out += source[i];
      i += 1;
      continue;
    }
    let width = 0;
    while (source[i + width] === "`") width += 1;
    let search = i + width;
    let found = -1;
    while (search < source.length) {
      if (source[search] !== "`") {
        search += 1;
        continue;
      }
      let run = 0;
      while (source[search + run] === "`") run += 1;
      if (run === width) {
        found = search;
        break;
      }
      search += run;
    }
    if (found === -1) {
      out += source.slice(i, i + width);
      i += width;
      continue;
    }
    out += " ";
    i = found + width;
  }
  return out;
}

export function preparePrBody(text) {
  return stripHtmlComments(stripInlineCode(stripFencedCode(text)));
}

export function sectionBodies(markdown) {
  const sections = new Map();
  const duplicates = new Set();
  let title = null;
  let lines = [];
  const flush = () => {
    if (title === null) return;
    if (sections.has(title)) duplicates.add(title);
    else sections.set(title, lines.join("\n"));
  };
  for (const line of markdown.split(/\r?\n/)) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) {
      flush();
      title = match[1];
      lines = [];
      continue;
    }
    if (title !== null) lines.push(line);
  }
  flush();
  return { sections, duplicates };
}

function visibleText(section) {
  return stripHtmlComments(section).replace(/[^\S\n]+/g, " ").trim();
}

function hasMarkdownImage(text) {
  return /!\[[^\]]*\]\(\s*<?\s*[^)\s>][^)]*\)/.test(text);
}

function hasImgTag(text) {
  for (const tag of text.matchAll(/<img\b[^>]*>/gi)) {
    const el = tag[0];
    const quoted = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(el);
    const bare = quoted ? null : /\bsrc\s*=\s*([^\s"'=<>`]+)/i.exec(el);
    const src = (quoted ? quoted[1] ?? quoted[2] : bare?.[1]) ?? "";
    if (src.trim()) return true;
  }
  return false;
}

function hasUserAttachment(text) {
  return /https?:\/\/github\.com\/user-attachments\/[^\s)>"']+/i.test(text);
}

function hasMediaExtensionLink(text) {
  const ext = MEDIA_EXT;
  const end = String.raw`(?=$|[\s)>"']|[?#])`;
  const bare = new RegExp(String.raw`https?:\/\/[^\s)>"']+\.(?:${ext})${end}`, "i");
  const linked = new RegExp(
    String.raw`\[[^\]]*\]\(\s*<?[^\s)>]+\.(?:${ext})${end}`,
    "i",
  );
  const src = new RegExp(
    String.raw`\bsrc\s*=\s*["'][^"']+\.(?:${ext})${end}`,
    "i",
  );
  return bare.test(text) || linked.test(text) || src.test(text);
}

export function hasEvidenceMedia(text) {
  return hasMarkdownImage(text) || hasImgTag(text) || hasUserAttachment(text) || hasMediaExtensionLink(text);
}

export function hasHttpsUrl(text) {
  return /https:\/\/[^\s<>)\]"']+/i.test(text);
}

export function checkPrEvidence(body) {
  const errors = [];
  const source = typeof body === "string" ? body : "";
  const { sections, duplicates } = sectionBodies(preparePrBody(source));

  for (const title of REQUIRED_SECTIONS) {
    const heading = `## ${title}`;
    if (duplicates.has(title)) {
      errors.push(`Duplicate section: ${heading}`);
      continue;
    }
    if (!sections.has(title)) {
      errors.push(`Missing section: ${heading}`);
      continue;
    }
    const visible = visibleText(sections.get(title));
    if (!visible) {
      errors.push(`Empty section: ${heading}`);
      continue;
    }
    if (title === EVIDENCE_SECTION && !hasEvidenceMedia(visible)) {
      errors.push(
        `${heading} must include an image or video link (markdown image, <img>, GitHub user-attachments URL, or a .png/.jpg/.webp/.gif/.mp4/.mov/.webm link)`,
      );
    }
    if (title === PREVIEW_SECTION && !hasHttpsUrl(visible)) {
      errors.push(`${heading} must contain an https URL`);
    }
  }

  return { ok: errors.length === 0, errors };
}
