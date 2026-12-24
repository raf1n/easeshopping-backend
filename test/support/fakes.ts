/** Accepts only the tokens a test has registered. */
export class FakeIdentityVerifier {
  private readonly emails = new Map<string, string>();

  accept(token: string, email: string) {
    this.emails.set(token, email);
  }

  async verify(_tokenType: string, token: string) {
    const email = this.emails.get(token);
    return email ? { email } : null;
  }
}
