import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);

  app.setGlobalPrefix('api');
  app.enableCors();

  await app.listen(port);
  console.log(`🚀 Local Knowledge Base running on: http://localhost:${port}`);
  console.log(`📚 API prefix: /api`);
}

bootstrap();
