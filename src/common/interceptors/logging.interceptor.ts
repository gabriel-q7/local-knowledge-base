import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request } from 'express';

/**
 * Global interceptor that logs method, path, and response time for every request.
 *
 * TODO Milestone 4: Extend this to capture AI-specific metrics:
 *   - Number of chunks retrieved
 *   - Similarity scores
 *   - Prompt token count
 *   - Time to first token (TTFT) for streaming
 *   - Total streaming duration
 *
 * These metrics are critical for evaluating RAG quality in production.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const { method, url } = req;
    const start = Date.now();

    return next.handle().pipe(
      tap(() => {
        this.logger.log(`${method} ${url} — ${Date.now() - start}ms`);
      }),
    );
  }
}
