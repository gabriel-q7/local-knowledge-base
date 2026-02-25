import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ChunkDocument = HydratedDocument<Chunk>;

@Schema({ timestamps: true })
export class Chunk {
  @Prop({ required: true })
  content: string;

  @Prop({ required: true })
  source: string;

  @Prop({ required: true })
  chunkIndex: number;

  // TODO Milestone 2: This is the core field you'll populate with Ollama embeddings.
  // nomic-embed-text produces 768-dimensional vectors.
  // MongoDB will index this field for $vectorSearch.
  @Prop({ type: [Number], required: true })
  embedding: number[];

  @Prop({ type: Object })
  metadata?: Record<string, unknown>;
}

export const ChunkSchema = SchemaFactory.createForClass(Chunk);

// NOTE: The vector search index CANNOT be created via Mongoose schema options.
// You must create it manually via Atlas UI or the script in scripts/create-vector-index.js
// See MILESTONES.md Phase 2 for instructions.
