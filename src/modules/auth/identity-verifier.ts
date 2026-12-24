import { Injectable, Logger } from '@nestjs/common';
import { FirebaseService } from './firebase.service';

/** Finds out who a login token belongs to. Only email and password accounts can sign in. */
@Injectable()
export class IdentityVerifier {
  private readonly logger = new Logger(IdentityVerifier.name);

  constructor(private readonly firebase: FirebaseService) {}

  /** The token's email, or null when the token or the email is not verified. */
  async verifiedEmail(token: string): Promise<string | null> {
    try {
      const decoded = await this.firebase.verifyIdToken(token);
      const isPasswordLogin = decoded.firebase.sign_in_provider === 'password';
      return isPasswordLogin && decoded.email_verified ? (decoded.email ?? null) : null;
    } catch (error) {
      // The message may contain the token, so only the error's type is logged.
      this.logger.warn(`Login could not be verified: ${(error as Error).name}`);
      return null;
    }
  }
}
