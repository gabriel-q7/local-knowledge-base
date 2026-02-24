import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type QueryLogDocument = HydratedDocument<QueryLog>;

@Schema({ timestamps: true })
export class QueryLog {
  @Prop({ required: true })
  question: string;

  @Prop({ required: true })
  latencyMs: number;

  // TODO Milestone 4: Add retrieved chunk IDs and similarity scores here
  @Prop({ type: [Types.ObjectId] })
  retrievedChunkIds: Types.ObjectId[];

  @Prop({ type: [Number] })
  similarityScores: number[];

  @Prop()
  promptTokens?: number;

  @Prop()
  responseSnippet?: string;
}

export const QueryLogSchema = SchemaFactory.createForClass(QueryLog);
