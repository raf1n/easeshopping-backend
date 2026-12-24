import { ConsoleLogger } from '@nestjs/common';
import { currentRequestId } from './request-context';

/**
 * Prints readable text while developing, and one JSON record per line in production.
 * Records carry the ID of their request, so that an error can be matched with the answer a visitor got.
 */
export class AppLogger extends ConsoleLogger {
  constructor(json: boolean) {
    super({ json });
  }

  protected getJsonLogObject(...args: Parameters<ConsoleLogger['getJsonLogObject']>) {
    const requestId = currentRequestId();
    return { ...super.getJsonLogObject(...args), ...(requestId && { requestId }) };
  }
}
