import { z } from 'zod';

export const ChatSchema = z.object({
  question: z.string().min(3, 'Question must be at least 3 characters'),
  topK: z.number().int().min(1).max(20).optional().default(5),
});

export type ChatDto = z.infer<typeof ChatSchema>;
