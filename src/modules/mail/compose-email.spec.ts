import { composeEmail } from './compose-email';

describe('composeEmail', () => {
  const button = { label: 'Confirm', url: 'https://shop.example.com/verify-email?token=abc' };
  const content = {
    title: 'Welcome',
    message: 'First line\nsecond line\n\nNext part',
    button,
    note: 'Works once.',
  };

  it('writes the same email as plain text and as HTML', () => {
    const { text, html } = composeEmail(content);
    expect(text).toBe(`First line\nsecond line\n\nNext part\n\nConfirm: ${button.url}\n\nWorks once.`);
    for (const part of [
      'Welcome',
      'First line<br>second line',
      'Next part',
      'Works once.',
      `href="${button.url}"`,
    ])
      expect(html).toContain(part);
  });

  it('takes the logo from the shop that the button opens', () => {
    expect(composeEmail(content).html).toContain('src="https://shop.example.com/images/logo.png"');
  });

  it('shows markup in the words as words', () => {
    const { html } = composeEmail({ ...content, title: '<b>Sale</b>', message: '<img src=x> & "more"' });
    expect(html).toContain('&lt;b&gt;Sale&lt;/b&gt;');
    expect(html).toContain('&lt;img src=x&gt; &amp; &quot;more&quot;');
  });

  it('ends with a link when one is given', () => {
    const footerLink = { label: 'Stop these emails', url: 'https://shop.example.com/unsubscribe?token=1' };
    const { text, html } = composeEmail({ ...content, footerLink });
    expect(text).toMatch(/Stop these emails: https:\/\/shop\.example\.com\/unsubscribe\?token=1$/);
    expect(html).toContain(`href="${footerLink.url}"`);
  });
});
