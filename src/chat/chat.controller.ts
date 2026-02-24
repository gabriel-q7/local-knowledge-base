import { Body, Controller, MessageEvent, Post, Sse, UsePipes } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { ChatService } from './chat.service';
import { ChatDto, ChatSchema } from './dto/chat.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * POST /api/chat
   * Returns a Server-Sent Events stream of tokens.
   *
   * The @Sse() decorator tells NestJS to set Content-Type: text/event-stream
   * and keep the connection open, flushing each Observable emission as an SSE event.
   *
   * Client usage (fetch):
   * const response = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({question: '...'}) });
   * const reader = response.body.getReader();
   * // read tokens...
   *
   * Client usage (EventSource doesn't support POST, use eventsource-parser or similar)
   */
  @Post()
  @Sse()
  @UsePipes(new ZodValidationPipe(ChatSchema))
  chat(@Body() dto: ChatDto): Observable<MessageEvent> {
    return this.chatService.chat(dto).pipe(
      map((event) => ({ data: event.data }) as MessageEvent),
    );
  }
}
