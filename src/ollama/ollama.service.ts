import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import {
  OllamaEmbedResponse,
  OllamaChatMessage,
  OllamaChatChunk,
} from './ollama.config';

@Injectable()
export class OllamaService {
  private readonly logger = new Logger(OllamaService.name);
  private readonly baseUrl: string;
  private readonly embedModel: string;
  private readonly chatModel: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.baseUrl = config.getOrThrow<string>('OLLAMA_BASE_URL');
    this.embedModel = config.get<string>('OLLAMA_EMBED_MODEL', 'nomic-embed-text');
    this.chatModel = config.get<string>('OLLAMA_CHAT_MODEL', 'ministral-3:3b');
  }

  /**
   * Generate an embedding vector for a given text.
   * Uses nomic-embed-text which produces 768-dimensional vectors.
   *
   * TODO Milestone 1: Test this method first with a simple text string.
   * Log the embedding length to confirm it's 768 dimensions.
   */
  async embed(text: string): Promise<number[]> {
    this.logger.debug(`Embedding text (${text.length} chars) with ${this.embedModel}`);

    const { data } = await firstValueFrom(
      this.http.post<OllamaEmbedResponse>(`${this.baseUrl}/api/embeddings`, {
        model: this.embedModel,
        prompt: text,
      }),
    );

    return data.embedding;
  }

  /**
   * Stream a chat completion from Ollama.
   * Returns an AsyncGenerator that yields string tokens as they arrive.
   *
   * TODO Milestone 3: This is where SSE streaming begins.
   * Each yielded token will be sent to the client as an SSE event.
   */
  async *streamChat(
    messages: OllamaChatMessage[],
  ): AsyncGenerator<string> {
    this.logger.debug(`Streaming chat with ${this.chatModel}`);

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.chatModel,
        messages,
        stream: true,
      }),
    });

    if (!response.body) {
      throw new Error('Ollama returned no response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const lines = decoder.decode(value).split('\n').filter(Boolean);
      for (const line of lines) {
        const chunk: OllamaChatChunk = JSON.parse(line);
        if (chunk.message?.content) {
          yield chunk.message.content;
        }
      }
    }
  }

  /**
   * Check if Ollama is running and the required models are available.
   * Useful for health checks.
   */
  async healthCheck(): Promise<{ ok: boolean; models: string[] }> {
    try {
      const { data } = await firstValueFrom(
        this.http.get<{ models: { name: string }[] }>(`${this.baseUrl}/api/tags`),
      );
      return {
        ok: true,
        models: data.models.map((m) => m.name),
      };
    } catch {
      return { ok: false, models: [] };
    }
  }
}
