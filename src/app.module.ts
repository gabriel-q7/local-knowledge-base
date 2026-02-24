import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { OllamaModule } from './ollama/ollama.module';
import { IngestModule } from './ingest/ingest.module';
import { ChatModule } from './chat/chat.module';
import { VectorSearchModule } from './vector-search/vector-search.module';

@Module({
  imports: [
    // Global config - reads from .env
    ConfigModule.forRoot({ isGlobal: true }),

    // Core infrastructure
    DatabaseModule,
    OllamaModule,

    // Feature modules
    VectorSearchModule,
    IngestModule,
    ChatModule,
  ],
})
export class AppModule {}
