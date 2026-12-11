
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // API PREFIX
  app.setGlobalPrefix('api');

  // GLOBAL VALIDATION
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // ENABLE CORS
  app.enableCors();

  // START SERVER
  const port = process.env.PORT || 3000;

  await app.listen(port);

  console.log('BEANSTALK BACKEND IS RUNNING!');
  console.log(`SERVER: http://localhost:${port}`);
  console.log(`API: http://localhost:${port}/api`);
}

bootstrap();
