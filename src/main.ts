import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`DB Patterns Demo running on http://localhost:${port}`);
}
bootstrap().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
