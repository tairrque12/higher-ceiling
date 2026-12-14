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

export function sectionBodies(markdown) {
  const sections = new Map();
  let title = null;
  let lines = [];
  const flush = () => {
    if (title !== null && !sections.has(title)) sections.set(title, lines.join("\n"));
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
  return sections;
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
  const sections = sectionBodies(stripHtmlComments(source));

  for (const title of REQUIRED_SECTIONS) {
    const heading = `## ${title}`;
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
