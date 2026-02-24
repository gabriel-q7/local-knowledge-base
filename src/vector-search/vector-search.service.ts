import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Chunk, ChunkDocument } from '../database/schemas/chunk.schema';

export interface ScoredChunk {
  _id: string;
  content: string;
  source: string;
  score: number;
}

@Injectable()
export class VectorSearchService {
  private readonly logger = new Logger(VectorSearchService.name);

  constructor(
    @InjectModel(Chunk.name) private chunkModel: Model<ChunkDocument>,
  ) {}

  /**
   * Find the top-K most semantically similar chunks to a query embedding.
   *
   * This uses MongoDB's $vectorSearch aggregation stage which requires:
   *   1. A vector search index named 'embedding_index' on the 'embedding' field
   *   2. MongoDB Atlas OR local MongoDB 7.0+ with vector search enabled
   *
   * TODO Milestone 3: Run the script in scripts/create-vector-index.js first.
   * TODO Milestone 4: Tune numCandidates and limit for quality vs speed tradeoff.
   */
  async findSimilar(
    queryEmbedding: number[],
    topK = 5,
  ): Promise<ScoredChunk[]> {
    this.logger.debug(`Running $vectorSearch for top ${topK} chunks`);

    const results = await this.chunkModel.aggregate<ScoredChunk>([
      {
        $vectorSearch: {
          index: 'embedding_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: topK * 20, // cast a wide net, then narrow
          limit: topK,
        },
      },
      {
        $project: {
          content: 1,
          source: 1,
          // $meta: 'vectorSearchScore' is the cosine similarity score (0-1)
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);

    this.logger.debug(
      `Found ${results.length} chunks, top score: ${results[0]?.score?.toFixed(4) ?? 'none'}`,
    );

    return results;
  }

  /**
   * TODO Milestone 5 (Stretch): Add score threshold filtering.
   * Chunks below a minimum similarity score are likely irrelevant
   * and including them can degrade LLM response quality.
   */
  async findSimilarAboveThreshold(
    queryEmbedding: number[],
    topK = 5,
    minScore = 0.7,
  ): Promise<ScoredChunk[]> {
    const results = await this.findSimilar(queryEmbedding, topK * 2);
    return results.filter((r) => r.score >= minScore).slice(0, topK);
  }
}
