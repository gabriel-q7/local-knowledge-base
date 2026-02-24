import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OllamaService } from '../ollama/ollama.service';
import { Chunk, ChunkDocument } from '../database/schemas/chunk.schema';
import { IngestTextDto, IngestResultDto } from './dto/ingest.dto';

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    @InjectModel(Chunk.name) private chunkModel: Model<ChunkDocument>,
    private readonly ollamaService: OllamaService,
  ) {}

  async ingestText(dto: IngestTextDto): Promise<IngestResultDto> {
    this.logger.log(`Ingesting text from source: ${dto.source}`);

    // Step 1: Chunk the text
    const chunks = this.chunkText(dto.text);
    this.logger.debug(`Created ${chunks.length} chunks`);

    // Step 2: Embed each chunk and save to MongoDB
    // TODO Milestone 2: Optimize this with Promise.all or batch processing
    // Currently sequential to keep things simple and debuggable
    const savedChunks: ChunkDocument[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const content = chunks[i];
      const embedding = await this.ollamaService.embed(content);

      const chunk = await this.chunkModel.create({
        content,
        source: dto.source,
        chunkIndex: i,
        embedding,
        metadata: dto.metadata,
      });

      savedChunks.push(chunk);
      this.logger.debug(`Saved chunk ${i + 1}/${chunks.length}`);
    }

    return {
      chunksCreated: savedChunks.length,
      source: dto.source,
      totalCharacters: dto.text.length,
    };
  }

  /**
   * Split text into overlapping chunks.
   *
   * TODO Milestone 2: Experiment with different strategies:
   *   - Fixed-size: current approach, simple but may break sentences
   *   - Sentence-aware: split on periods/newlines first
   *   - Recursive: try smaller splits until chunks fit the size
   *
   * Current: fixed size with overlap to preserve context at boundaries.
   */
  private chunkText(
    text: string,
    chunkSize = 500,
    overlap = 50,
  ): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      const chunk = text.slice(start, end).trim();

      if (chunk.length > 0) {
        chunks.push(chunk);
      }

      // Move forward by (chunkSize - overlap) so consecutive chunks share context
      start += chunkSize - overlap;
    }

    return chunks;
  }
}
