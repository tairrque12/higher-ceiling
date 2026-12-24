/**
 * The look shared by the emails: the dark room, brass and light of the landing page, built from
 * tables and inline styles because mail apps drop almost everything else. Every email still reads
 * well with pictures and fonts turned off.
 */
export const SITE = "https://higherceiling.org";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "\u2019": "&#8217;" };
export const escapeHtml = (value: string): string => value.replace(/[&<>"'\u2019]/g, (char) => ESCAPES[char]!);

export const TALL = "'Higher Gothic','Avenir Next Condensed','Arial Narrow',Arial,sans-serif";
export const READ = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const ROOM = "#23201e", NIGHT = "#151210", LIGHT = "#ffca75", WHITE = "#ffffff", SOFT = "#d9d2c9";

/** Text goes in escaped. */
export const heading = (text: string, size = 50): string =>
  `<h1 class="big" style="margin:0;font-family:${TALL};font-weight:400;font-size:${size}px;line-height:1;letter-spacing:.3px;text-transform:uppercase;color:${WHITE};overflow-wrap:anywhere;">${escapeHtml(text)}</h1>`;
export const label = (text: string, color = LIGHT): string =>
  `<p style="margin:0 0 10px;font-family:${TALL};font-size:24px;line-height:1.1;letter-spacing:.5px;text-transform:uppercase;color:${color};">${escapeHtml(text)}</p>`;
export const paragraph = (text: string, size = 17): string =>
  `<p style="margin:0;font-family:${READ};font-size:${size}px;line-height:1.55;color:${size < 16 ? SOFT : WHITE};">${escapeHtml(text)}</p>`;
export const link = (href: string, text: string): string => `<a href="${escapeHtml(href)}" style="color:${LIGHT};text-decoration:underline;overflow-wrap:anywhere;">${escapeHtml(text)}</a>`;
export const row = (html: string, top = 0): string => `<tr><td class="side" style="padding:${top}px 40px 0;">${html}</td></tr>\n`;

/** The brass nameplate from the door. */
export const plate = (text: string): string =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#dca853" style="padding:10px 20px 8px;background-color:#dca853;background-image:linear-gradient(105deg,#b07a2c,#f0c777 30%,#c89143 55%,#f3cf86 75%,#b5802f);border-top:1px solid #ffe9b8;border-bottom:2px solid #6b430d;font-family:${TALL};font-size:25px;line-height:1.1;letter-spacing:1.4px;text-transform:uppercase;color:#2c1804;overflow-wrap:anywhere;">${escapeHtml(text)}</td></tr></table>`;

/** A door standing ajar: light at its edge, the leaf beside it. */
export const button = (href: string, text: string): string =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #ffdc9d;"><tr><td bgcolor="#3a3430" style="background-color:#3a3430;border-left:12px solid #fff3d6;"><a href="${escapeHtml(href)}" style="display:block;padding:15px 26px 13px 22px;font-family:${TALL};font-size:27px;line-height:1;letter-spacing:.8px;text-transform:uppercase;text-decoration:none;color:${WHITE};">${escapeHtml(text)}</a></td></tr></table>`;

/** The page around the rows. `site` is where the pictures are served from. */
export function shell({ title, preheader, rows, footer, site = SITE }: { title: string; preheader: string; rows: string; footer: string; site?: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(title)}</title>
<style>
@font-face { font-family: 'Higher Gothic'; font-weight: 400; src: url('${site}/email/gothic.woff2') format('woff2'); }
@media (max-width: 520px) { .side { padding-left: 24px !important; padding-right: 24px !important; } .big { font-size: 44px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background-color:${NIGHT};" bgcolor="${NIGHT}">
${preheader ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}${"&#8199;&#847;".repeat(40)}</div>\n` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${NIGHT}" style="background-color:${NIGHT};"><tr><td align="center" style="padding:20px 10px 36px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${ROOM}" style="max-width:600px;background-color:${ROOM};text-align:left;">
${row(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="4" bgcolor="${LIGHT}" style="width:4px;background-color:${LIGHT};font-size:0;">&nbsp;</td><td style="padding:2px 0 0 10px;font-family:${TALL};font-size:21px;line-height:.98;letter-spacing:.8px;color:${WHITE};">HIGHER<br>CEILING</td></tr></table>`, 28)}${rows}<tr><td style="height:40px;font-size:0;line-height:0;">&nbsp;</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;text-align:left;">${row(`<p style="margin:0;font-family:${READ};font-size:13px;line-height:1.5;color:#b3aba1;">${footer}</p>`, 20)}</table>
</td></tr></table>
</body>
</html>
`;
}
