import { AsyncLocalStorage } from 'node:async_hooks';

const requestIds = new AsyncLocalStorage<string>();

/** Everything that `run` starts belongs to this request. */
export const runAsRequest = <T>(requestId: string, run: () => T): T => requestIds.run(requestId, run);

export const currentRequestId = (): string | undefined => requestIds.getStore();
