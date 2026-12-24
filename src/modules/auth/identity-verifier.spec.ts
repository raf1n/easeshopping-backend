import { FirebaseService } from './firebase.service';
import { IdentityVerifier } from './identity-verifier';

describe('IdentityVerifier', () => {
  const firebase = { verifyIdToken: jest.fn() };
  const verifier = new IdentityVerifier(firebase as unknown as FirebaseService);
  const token = {
    email: 'a@example.com',
    email_verified: true,
    firebase: { sign_in_provider: 'password' },
  };

  it('returns the email of a verified email account', async () => {
    firebase.verifyIdToken.mockResolvedValueOnce(token);
    expect(await verifier.verifiedEmail('t')).toBe('a@example.com');
  });

  it.each([
    ['with an unverified email', { ...token, email_verified: false }],
    ['from Google sign-in', { ...token, firebase: { sign_in_provider: 'google.com' } }],
    ['from Facebook sign-in', { ...token, firebase: { sign_in_provider: 'facebook.com' } }],
    ['without an email', { ...token, email: undefined }],
  ])('rejects a token %s', async (_name, decoded) => {
    firebase.verifyIdToken.mockResolvedValueOnce(decoded);
    expect(await verifier.verifiedEmail('t')).toBeNull();
  });

  it('rejects the login when Firebase refuses the token', async () => {
    firebase.verifyIdToken.mockRejectedValueOnce(new Error('bad token'));
    expect(await verifier.verifiedEmail('t')).toBeNull();
  });
});
