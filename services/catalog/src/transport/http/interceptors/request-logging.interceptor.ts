import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { getRequestContext } from '../request-context.js';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<{ method: string; originalUrl: string }>();
    const startedAt = Date.now();
    const requestContext = getRequestContext();

    const log = (status: number, error?: unknown): void => {
      const line = {
        type: 'http_request',
        requestId: requestContext?.requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status,
        durationMs: Date.now() - startedAt,
        ...(error
          ? { error: error instanceof Error ? error.message : String(error) }
          : {}),
      };

      process.stdout.write(`${JSON.stringify(line)}\n`);
    };

    return next.handle().pipe(
      tap(() => log(http.getResponse<{ statusCode: number }>().statusCode)),
      catchError((error: unknown) => {
        const status =
          error instanceof HttpException ? error.getStatus() : 500;

        log(status, error);

        return throwError(() => error);
      }),
    );
  }
}
