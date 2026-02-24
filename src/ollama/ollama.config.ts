export interface OllamaConfig {
  baseUrl: string;
  embedModel: string;
  chatModel: string;
}

export interface OllamaEmbedResponse {
  embedding: number[];
}

export interface OllamaChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface OllamaChatChunk {
  model: string;
  message: OllamaChatMessage;
  done: boolean;
}
