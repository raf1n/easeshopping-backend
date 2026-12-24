/** Accepts only the tokens a test has registered. */
export class FakeIdentityVerifier {
  private readonly emails = new Map<string, string>();

  accept(token: string, email: string) {
    this.emails.set(token, email);
  }

  async verifiedEmail(token: string) {
    return this.emails.get(token) ?? null;
  }
}

/** Tests decide what the payment gateway answers. */
export class FakeSslCommerzGateway {
  createSession = jest.fn();
  validate = jest.fn();
}
