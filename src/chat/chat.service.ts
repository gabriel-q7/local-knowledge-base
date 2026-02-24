import { Injectable, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { OllamaService } from '../ollama/ollama.service';
import { VectorSearchService } from '../vector-search/vector-search.service';
import { ChatDto } from './dto/chat.dto';

export interface ChatStreamEvent {
  data: string;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly ollamaService: OllamaService,
    private readonly vectorSearchService: VectorSearchService,
  ) {}

  /**
   * The RAG pipeline:
   *   1. Embed the user's question
   *   2. Find similar chunks via $vectorSearch
   *   3. Build a prompt with retrieved context
   *   4. Stream the LLM response as SSE events
   *
   * TODO Milestone 3: Implement this step by step.
   * Start by hardcoding a context and making sure streaming works,
   * then plug in the real retrieval.
   */
  chat(dto: ChatDto): Observable<ChatStreamEvent> {
    return new Observable((subscriber) => {
      (async () => {
        try {
          const start = Date.now();

          // Step 1: Embed the question
          this.logger.debug(`Embedding question: "${dto.question}"`);
          const queryEmbedding = await this.ollamaService.embed(dto.question);

          // Step 2: Retrieve relevant chunks
          const chunks = await this.vectorSearchService.findSimilar(
            queryEmbedding,
            dto.topK,
          );

          this.logger.debug(
            `Retrieved ${chunks.length} chunks in ${Date.now() - start}ms`,
          );

          // Step 3: Build the RAG prompt
          const context = chunks.map((c) => c.content).join('\n\n---\n\n');
          const messages = this.buildMessages(dto.question, context);

          // Step 4: Stream tokens back as SSE events
          for await (const token of this.ollamaService.streamChat(messages)) {
            subscriber.next({ data: token });
          }

          subscriber.complete();
        } catch (err) {
          subscriber.error(err);
        }
      })();
    });
  }

  /**
   * Build the prompt messages for the LLM.
   *
   * TODO Milestone 3: Experiment with this system prompt.
   * The quality of RAG responses is highly sensitive to prompt design.
   * Try: adding "cite your sources", "answer in the user's language",
   * or "if unsure, say so" instructions.
   */
  private buildMessages(question: string, context: string) {
    const systemPrompt = context.length > 0
      ? `You are a helpful assistant. Answer the user's question based ONLY on the provided context below.
If the context doesn't contain enough information, say so clearly instead of guessing.

CONTEXT:
${context}`
      : `You are a helpful assistant. Answer the user's question as best you can.
Note: No relevant context was found in the knowledge base for this question.`;

    return [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: question },
    ];
  }
}
