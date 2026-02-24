import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { OllamaModule } from '../ollama/ollama.module';
import { VectorSearchModule } from '../vector-search/vector-search.module';

@Module({
  imports: [OllamaModule, VectorSearchModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
