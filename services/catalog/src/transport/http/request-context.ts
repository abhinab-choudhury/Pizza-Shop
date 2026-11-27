import { AsyncLocalStorage } from 'node:async_hooks';

interface RequestContext {
  requestId: string;
  method: string;
  path: string;
}

const storage = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext(ctx: RequestContext, next: () => void): void {
  storage.run(ctx, next);
}

export function getRequestContext(): RequestContext | undefined {
  return storage.getStore();
}
