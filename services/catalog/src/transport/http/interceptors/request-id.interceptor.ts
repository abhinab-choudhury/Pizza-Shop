import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Observable, type Subscription } from 'rxjs';
import { REQUEST_ID_HEADER } from '../dto/error.response.js';
import { runWithRequestContext } from '../request-context.js';

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();

    const req = http.getRequest<{
      headers: Record<string, string | string[] | undefined>;
      method: string;
      originalUrl: string;
    }>();

    const res = http.getResponse<{
      setHeader(name: string, value: string): void;
    }>();

    const raw = req.headers[REQUEST_ID_HEADER];
    const incoming = Array.isArray(raw) ? raw[0] : raw;
    const trimmed = incoming?.trim();

    const requestId =
      trimmed && /^[A-Za-z0-9._:-]{1,128}$/.test(trimmed)
        ? trimmed
        : randomUUID();

    res.setHeader(REQUEST_ID_HEADER, requestId);

    return new Observable((subscriber) => {
      let inner: Subscription | undefined;

      runWithRequestContext(
        {
          requestId,
          method: req.method,
          path: req.originalUrl.split('?')[0],
        },
        () => {
          inner = next.handle().subscribe({
            next: (value) => subscriber.next(value),
            error: (error) => subscriber.error(error),
            complete: () => subscriber.complete(),
          });
        },
      );

      return () => inner?.unsubscribe();
    });
  }
}
