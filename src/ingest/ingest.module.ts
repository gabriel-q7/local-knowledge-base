import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IngestController } from './ingest.controller';
import { IngestService } from './ingest.service';
import { Chunk, ChunkSchema } from '../database/schemas/chunk.schema';
import { OllamaModule } from '../ollama/ollama.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Chunk.name, schema: ChunkSchema }]),
    OllamaModule,
  ],
  controllers: [IngestController],
  providers: [IngestService],
})
export class IngestModule {}
