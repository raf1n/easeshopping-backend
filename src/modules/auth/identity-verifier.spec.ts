import { ConfigService } from '@nestjs/config';
import { FirebaseService } from './firebase.service';
import { IdentityVerifier } from './identity-verifier';

const settings = { GOOGLE_CLIENT_ID: 'our-google', FACEBOOK_APP_ID: 'our-fb', FACEBOOK_APP_SECRET: 's' };
const google = { aud: 'our-google', email: 'a@example.com', email_verified: 'true' };

describe('IdentityVerifier', () => {
  const firebase = { verifyIdToken: jest.fn() };
  const verifier = new IdentityVerifier(
    new ConfigService(settings) as never,
    firebase as unknown as FirebaseService,
  );
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const replies = (...bodies: object[]) =>
    bodies.forEach((body) => fetchMock.mockResolvedValueOnce(Response.json(body)));

  beforeEach(() => {
    fetchMock.mockReset();
    firebase.verifyIdToken.mockReset();
  });
  afterAll(() => fetchMock.mockRestore());

  it('accepts a verified Google token issued to this app', async () => {
    replies(google);
    expect(await verifier.verify('google', 't')).toEqual({ email: 'a@example.com' });
  });

  it.each([
    ['issued to another app', { ...google, aud: 'other-app' }],
    ['with an unverified email', { ...google, email_verified: 'false' }],
    ['without an email', { aud: 'our-google' }],
  ])('rejects a Google token %s', async (_name, body) => {
    replies(body);
    expect(await verifier.verify('google', 't')).toBeNull();
  });

  it('accepts a Facebook token issued to this app', async () => {
    replies({ data: { is_valid: true, app_id: 'our-fb' } }, { email: 'b@example.com' });
    expect(await verifier.verify('facebook', 't')).toEqual({ email: 'b@example.com' });
  });

  it.each([
    ['issued to another app', { is_valid: true, app_id: 'other' }, { email: 'b@example.com' }],
    ['that is not valid', { is_valid: false, app_id: 'our-fb' }, { email: 'b@example.com' }],
    ['for a profile without an email', { is_valid: true, app_id: 'our-fb' }, { id: '1' }],
  ])('rejects a Facebook token %s', async (_name, data, profile) => {
    replies({ data }, profile);
    expect(await verifier.verify('facebook', 't')).toBeNull();
  });

  it('accepts only verified Firebase emails', async () => {
    firebase.verifyIdToken.mockResolvedValueOnce({ email: 'c@example.com', email_verified: true });
    expect(await verifier.verify('email', 't')).toEqual({ email: 'c@example.com' });
    firebase.verifyIdToken.mockResolvedValueOnce({ email: 'c@example.com', email_verified: false });
    expect(await verifier.verify('email', 't')).toBeNull();
  });

  it('rejects the login when a provider fails or times out', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('timed out', 'TimeoutError'));
    expect(await verifier.verify('google', 't')).toBeNull();
    fetchMock.mockResolvedValueOnce(new Response('oops', { status: 500 }));
    expect(await verifier.verify('google', 't')).toBeNull();
    firebase.verifyIdToken.mockRejectedValueOnce(new Error('bad token'));
    expect(await verifier.verify('email', 't')).toBeNull();
  });
});
