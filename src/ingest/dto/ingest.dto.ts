import { z } from 'zod';

export const IngestTextSchema = z.object({
  text: z.string().min(10, 'Text must be at least 10 characters'),
  source: z.string().min(1, 'Source identifier is required'),
  metadata: z.record(z.unknown()).optional(),
});

export type IngestTextDto = z.infer<typeof IngestTextSchema>;

export const IngestResultSchema = z.object({
  chunksCreated: z.number(),
  source: z.string(),
  totalCharacters: z.number(),
});

export type IngestResultDto = z.infer<typeof IngestResultSchema>;
