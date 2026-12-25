interface EmailLink {
  label: string;
  url: string;
}

export interface EmailContent {
  title: string;
  /** Plain words. An empty line starts a new paragraph. */
  message: string;
  /** Opens a page of the shop, which also serves the logo. */
  button: EmailLink;
  /** Small print under the button. */
  note: string;
  footerLink?: EmailLink;
}

const FONT = "font-family:'Anek Bangla','Segoe UI',Helvetica,Arial,sans-serif";
const INK = '#1f1f1c';
const MUTED = '#63635d';
const BRAND = '#ffbb38';
const SURFACE = '#f4f4f1';

/** The two bodies of an email: HTML in the shop's style, and plain text for programs that show no HTML. */
export function composeEmail(content: EmailContent): { text: string; html: string } {
  return { text: toText(content), html: toHtml(content) };
}

function toText({ message, button, note, footerLink }: EmailContent): string {
  const links = [button, footerLink].map((link) => link && `${link.label}: ${link.url}`);
  return [message, links[0], note, links[1]].filter(Boolean).join('\n\n');
}

/** Tables and inline styles, because Outlook and Gmail ignore most other CSS. */
function toHtml({ title, message, button, note, footerLink }: EmailContent): string {
  const logo = new URL('/images/logo.png', button.url).href;
  const paragraphs = message
    .split(/\n{2,}/)
    .map((part) => `<p style="margin:0 0 16px">${escapeHtml(part).replaceAll('\n', '<br>')}</p>`)
    .join('');
  const footer = footerLink
    ? `<tr><td style="${FONT};padding:20px 32px;font-size:14px;line-height:20px">
        <a href="${escapeHtml(footerLink.url)}" style="color:${MUTED}">${escapeHtml(footerLink.label)}</a>
      </td></tr>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${SURFACE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${SURFACE}">
  <tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left">
      <tr><td bgcolor="#ffffff" style="padding:20px 32px;border-radius:16px 16px 0 0">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="padding-right:10px"><img src="${escapeHtml(logo)}" width="53" height="44" alt="" style="display:block;border:0"></td>
          <td style="${FONT};font-size:22px;font-weight:700;color:${INK}">EaseShopping</td>
        </tr></table>
      </td></tr>
      <tr><td bgcolor="${BRAND}" style="padding:36px 32px">
        <h1 style="${FONT};margin:0;font-size:34px;line-height:38px;font-weight:700;color:${INK}">${escapeHtml(title)}</h1>
      </td></tr>
      <tr><td bgcolor="#ffffff" style="${FONT};padding:32px;border-radius:0 0 16px 16px;font-size:17px;line-height:26px;color:${INK}">
        ${paragraphs}
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr>
          <td bgcolor="${INK}" style="border-radius:12px">
            <a href="${escapeHtml(button.url)}" style="${FONT};display:inline-block;padding:14px 28px;font-size:17px;line-height:24px;font-weight:700;color:#ffffff;text-decoration:none">${escapeHtml(button.label)}</a>
          </td>
        </tr></table>
        <p style="margin:0;font-size:15px;line-height:22px;color:${MUTED}">${escapeHtml(note)}</p>
      </td></tr>
      ${footer}
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
