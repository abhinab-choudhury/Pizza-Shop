import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  REQUEST_ID_HEADER,
  type ErrorCode,
  type ErrorResponse,
} from '../dto/error.response.js';
import { getRequestContext } from '../request-context.js';

type HttpRequest = {
  method: string;
  path: string;
};

type HttpResponse = {
  getHeader(name: string): string | string[] | number | undefined;
  setHeader(name: string, value: string): void;
  status(status: number): { json(body: unknown): void };
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<HttpRequest>();
    const res = http.getResponse<HttpResponse>();

    const headerRequestId = res.getHeader(REQUEST_ID_HEADER);
    const requestId =
      getRequestContext()?.requestId ??
      (typeof headerRequestId === 'string' ? headerRequestId : randomUUID());

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const normalized = this.normalize(exception, status);

    const body: ErrorResponse = {
      error: {
        code: normalized.code,
        message: normalized.message,
        requestId,
        ...(normalized.details ? { details: normalized.details } : {}),
      },
    };

    res.setHeader(REQUEST_ID_HEADER, requestId);
    res.status(status).json(body);

    if (status >= 500) {
      this.logger.error(
        JSON.stringify({
          requestId,
          method: req.method,
          path: req.path,
          status,
          message: normalized.message,
          stack: exception instanceof Error ? exception.stack : undefined,
        }),
      );
    }
  }

  private normalize(
    exception: unknown,
    status: number,
  ): { code: ErrorCode; message: string; details?: unknown } {
    if (!(exception instanceof HttpException)) {
      return {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      };
    }

    const response = exception.getResponse();

    if (typeof response === 'string') {
      return { code: this.code(status), message: response };
    }

    const payload = response as { message?: string | string[] };
    const message = Array.isArray(payload.message)
      ? payload.message.join('; ')
      : (payload.message ?? exception.message);

    return {
      code: this.code(status),
      message,
      details: Array.isArray(payload.message) ? payload.message : undefined,
    };
  }

  private code(status: number): ErrorCode {
    if (status === 400 || status === 422) return 'VALIDATION_ERROR';
    if (status === 404) return 'NOT_FOUND';
    if (status === 409) return 'CONFLICT';
    return 'INTERNAL_ERROR';
  }
}
