import { Body, Controller, Post, UsePipes } from '@nestjs/common';
import { IngestService } from './ingest.service';
import { IngestTextDto, IngestTextSchema, IngestResultDto } from './dto/ingest.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('ingest')
export class IngestController {
  constructor(private readonly ingestService: IngestService) {}

  /**
   * POST /api/ingest
   * Accepts raw text, chunks it, embeds each chunk, stores in MongoDB.
   *
   * Example body:
   * {
   *   "text": "Your document content here...",
   *   "source": "my-document.txt",
   *   "metadata": { "author": "John" }
   * }
   */
  @Post()
  @UsePipes(new ZodValidationPipe(IngestTextSchema))
  async ingest(@Body() dto: IngestTextDto): Promise<IngestResultDto> {
    return this.ingestService.ingestText(dto);
  }
}
