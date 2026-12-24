import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth, type DecodedIdToken } from 'firebase-admin/auth';
import type { Env } from '../../config/env';

@Injectable()
export class FirebaseService {
  private readonly logger = new Logger(FirebaseService.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  verifyIdToken(token: string): Promise<DecodedIdToken> {
    return this.auth().verifyIdToken(token);
  }

  /** Removes the login account. A missing account is not an error. */
  async deleteUserByEmail(email: string): Promise<void> {
    try {
      const { uid } = await this.auth().getUserByEmail(email);
      await this.auth().deleteUser(uid);
    } catch (error) {
      this.logger.warn(`Firebase account was not deleted: ${(error as { code?: string }).code ?? 'unknown'}`);
    }
  }

  private auth(): Auth {
    const [app] = getApps();
    if (app) return getAuth(app);
    return getAuth(
      initializeApp({
        credential: cert({
          projectId: this.config.get('FIREBASE_PROJECT_ID', { infer: true }),
          clientEmail: this.config.get('FIREBASE_CLIENT_EMAIL', { infer: true }),
          privateKey: this.config.get('FIREBASE_PRIVATE_KEY', { infer: true }),
        }),
      }),
    );
  }
}
