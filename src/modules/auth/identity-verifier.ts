import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { FirebaseService } from './firebase.service';

export const TOKEN_TYPES = ['google', 'facebook', 'email'] as const;
export type TokenType = (typeof TOKEN_TYPES)[number];

export interface VerifiedIdentity {
  email: string;
}

const PROVIDER_TIMEOUT_MS = 5000;

/**
 * Asks the login provider who a token belongs to.
 * The email comes only from the provider, and only when the token was issued to this app.
 */
@Injectable()
export class IdentityVerifier {
  private readonly logger = new Logger(IdentityVerifier.name);

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly firebase: FirebaseService,
  ) {}

  async verify(tokenType: TokenType, token: string): Promise<VerifiedIdentity | null> {
    try {
      const email = await this.emailFor(tokenType, token);
      return email ? { email } : null;
    } catch (error) {
      // The message may contain the token, so only the error's type is logged.
      this.logger.warn(`${tokenType} login could not be verified: ${(error as Error).name}`);
      return null;
    }
  }

  private emailFor(tokenType: TokenType, token: string): Promise<string | undefined> {
    switch (tokenType) {
      case 'google':
        return this.googleEmail(token);
      case 'facebook':
        return this.facebookEmail(token);
      case 'email':
        return this.firebaseEmail(token);
    }
  }

  private async googleEmail(token: string) {
    const info = await this.getJson('https://oauth2.googleapis.com/tokeninfo', { access_token: token });
    const isOurs = info.aud === this.config.get('GOOGLE_CLIENT_ID', { infer: true });
    const isVerified = String(info.email_verified) === 'true';
    return isOurs && isVerified ? info.email : undefined;
  }

  private async facebookEmail(token: string) {
    const appId = this.config.get('FACEBOOK_APP_ID', { infer: true });
    const appSecret = this.config.get('FACEBOOK_APP_SECRET', { infer: true });
    const { data } = await this.getJson('https://graph.facebook.com/debug_token', {
      input_token: token,
      access_token: `${appId}|${appSecret}`,
    });
    if (!data?.is_valid || data.app_id !== appId) return undefined;

    const profile = await this.getJson('https://graph.facebook.com/me', {
      fields: 'email',
      access_token: token,
    });
    return profile.email;
  }

  private async firebaseEmail(token: string) {
    const decoded = await this.firebase.verifyIdToken(token);
    return decoded.email_verified ? decoded.email : undefined;
  }

  private async getJson(url: string, params: Record<string, string>) {
    const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Provider answered ${response.status}`);
    return response.json();
  }
}
