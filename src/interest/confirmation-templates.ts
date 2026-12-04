/**
 * Approved confirmation email templates (DESIGN TEAM handoff, Dec 4 2026).
 * Placeholders are {{name}}. Two small differences from the handoff files:
 * the hidden preheader <div> became {{preheader_block}} so it can be omitted
 * until Tairrque approves a preheader, and the preview-only "Subject:" first
 * line was dropped from the plain-text part (the subject is a header).
 */
export const HTML_TEMPLATE = `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>{{subject}}</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  body, table, td, p, a, h1 { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  a { text-decoration: underline; }
  @media (max-width: 480px) {
    .em-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .em-h1 { font-size: 28px !important; line-height: 34px !important; }
    .em-lede { font-size: 18px !important; line-height: 27px !important; }
    .em-k { display: block !important; width: 100% !important; padding-bottom: 2px !important; }
    .em-v { display: block !important; width: 100% !important; padding-top: 0 !important; }
  }
  /* Dark mode: Apple Mail, iOS Mail, Outlook for Mac/iOS, Thunderbird. Same HC dark tokens as the site. */
  @media (prefers-color-scheme: dark) {
    .em-bg { background-color: #1B1917 !important; }
    .em-ink { color: #EDE7DC !important; }
    .em-read { color: #DED7CB !important; }
    .em-mute { color: #A39A8D !important; }
    .em-ok { color: #8AC293 !important; }
    .em-link { color: #A8BAE0 !important; }
    .em-rule { border-color: #2F2B27 !important; }
  }
  /* Outlook.com / Outlook app dark mode hooks */
  [data-ogsc] .em-ink { color: #EDE7DC !important; }
  [data-ogsc] .em-read { color: #DED7CB !important; }
  [data-ogsc] .em-mute { color: #A39A8D !important; }
  [data-ogsc] .em-ok { color: #8AC293 !important; }
  [data-ogsc] .em-link { color: #A8BAE0 !important; }
  [data-ogsb] .em-bg { background-color: #1B1917 !important; }
</style>
</head>
<body class="em-bg" style="margin:0;padding:0;background-color:#F7F4EE;">
{{preheader_block}}
<table role="presentation" class="em-bg" bgcolor="#F7F4EE" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F4EE;">
<tr><td align="center" style="padding:0;">
  <table role="presentation" class="em-bg" bgcolor="#F7F4EE" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#F7F4EE;">

    <!-- wordmark -->
    <tr><td class="em-pad em-rule" style="padding:28px 32px 18px 32px;border-bottom:1px solid #E4DED3;">
      <span class="em-ink" style="font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:24px;font-weight:bold;letter-spacing:2.4px;text-transform:uppercase;color:#1F1C18;">Higher Ceiling</span>
    </td></tr>

    <!-- message -->
    <tr><td class="em-pad" style="padding:36px 32px 8px 32px;">
      <p class="em-ok" style="margin:0 0 10px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:18px;font-weight:600;letter-spacing:1.6px;text-transform:uppercase;color:#2E6A3B;">You&#8217;re in</p>
      <h1 class="em-h1 em-ink" style="margin:0 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:40px;font-weight:normal;letter-spacing:-0.5px;color:#1F1C18;">Thanks, {{first_name}}.</h1>
      <p class="em-lede em-read" style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:30px;color:#2B2723;">You&#8217;re on the founding list. {{role_line}}</p>
    </td></tr>

    <!-- what happens next -->
    <tr><td class="em-pad" style="padding:28px 32px 8px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="em-rule" style="padding:20px 0 0 0;border-top:1px solid #E4DED3;">
        <p class="em-mute" style="margin:0 0 8px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:12px;line-height:20px;letter-spacing:1px;text-transform:uppercase;color:#625B51;">What happens next</p>
        <p class="em-read" style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:26px;color:#2B2723;">{{next_step}}</p>
      </td></tr></table>
    </td></tr>

    <!-- what you sent -->
    <tr><td class="em-pad" style="padding:20px 32px 8px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="em-rule" style="padding:20px 0 6px 0;border-top:1px solid #E4DED3;">
        <p class="em-mute" style="margin:0 0 8px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:12px;line-height:20px;letter-spacing:1px;text-transform:uppercase;color:#625B51;">What you sent</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="em-k em-mute" width="96" valign="top" style="padding:6px 12px 6px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:12px;line-height:22px;letter-spacing:0.6px;text-transform:uppercase;color:#625B51;">Role</td>
              <td class="em-v em-ink" valign="top" style="padding:6px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:22px;color:#1F1C18;">{{role_label}}</td></tr>
          <tr><td class="em-k em-mute" width="96" valign="top" style="padding:6px 12px 6px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:12px;line-height:22px;letter-spacing:0.6px;text-transform:uppercase;color:#625B51;">Interests</td>
              <td class="em-v em-ink" valign="top" style="padding:6px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:22px;color:#1F1C18;">{{interests}}</td></tr>
          <tr><td class="em-k em-mute" width="96" valign="top" style="padding:6px 12px 6px 0;font-family:Menlo,Consolas,'Courier New',monospace;font-size:12px;line-height:22px;letter-spacing:0.6px;text-transform:uppercase;color:#625B51;">Email</td>
              <td class="em-v em-ink" valign="top" style="padding:6px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:22px;color:#1F1C18;word-break:break-all;">{{email}}</td></tr>
        </table>
      </td></tr></table>
    </td></tr>

    <!-- help + return -->
    <tr><td class="em-pad" style="padding:16px 32px 8px 32px;">
      <p class="em-read" style="margin:0 0 6px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:23px;color:#2B2723;">If you need us sooner, or this isn&#8217;t you, write <a class="em-link" href="mailto:{{contact_email}}" style="color:#33507F;text-decoration:underline;">{{contact_email}}</a>.</p>
      <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:23px;"><a class="em-link" href="{{story_url}}" style="display:inline-block;padding:11px 0;color:#33507F;text-decoration:underline;">Return to the story &#8599;</a></p>
    </td></tr>

    <!-- lockup sign-off -->
    <tr><td class="em-pad" align="center" style="padding:36px 32px 12px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="em-rule" align="center" style="padding:32px 0 0 0;border-top:1px solid #E4DED3;">
        <div class="em-ink" style="font-family:Georgia,'Times New Roman',serif;font-weight:bold;font-size:30px;line-height:30px;letter-spacing:-1.5px;text-transform:uppercase;color:#1F1C18;">Higher Ceiling</div>
        <div class="em-ink" style="font-family:Georgia,'Times New Roman',serif;font-weight:bold;font-size:18.75px;line-height:22px;letter-spacing:-0.94px;text-transform:uppercase;color:#1F1C18;">Think Bigger.</div>
        <div class="em-ink" style="font-family:Georgia,'Times New Roman',serif;font-weight:bold;font-size:15.5px;line-height:20px;letter-spacing:-0.77px;text-transform:uppercase;color:#1F1C18;">Dream Bigger.</div>
      </td></tr></table>
    </td></tr>

    <tr><td class="em-pad" style="padding:20px 32px 40px 32px;">
      <p class="em-mute" style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:20px;color:#625B51;text-align:center;">You&#8217;re getting this because you joined the Higher Ceiling Fellowship interest list. This is an interest registration, not a fellowship application.</p>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>
`;

export const TEXT_TEMPLATE = `YOU'RE IN

Thanks, {{first_name}}.

You're on the founding list. {{role_line}}

WHAT HAPPENS NEXT
{{next_step}}

WHAT YOU SENT
Role:      {{role_label}}
Interests: {{interests}}
Email:     {{email}}

If you need us sooner, or this isn't you, write {{contact_email}}.

Return to the story: {{story_url}}

--
HIGHER CEILING
THINK BIGGER.
DREAM BIGGER.

You're getting this because you joined the Higher Ceiling Fellowship interest list. This is an interest registration, not a fellowship application.
`;
