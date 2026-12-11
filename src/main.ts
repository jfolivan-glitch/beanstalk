
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // API PREFIX
  app.setGlobalPrefix('api', {
    exclude: ['/'],
  });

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

  await app.listen(port, '0.0.0.0');

  console.log('BEANSTALK BACKEND IS RUNNING!');
  console.log(`SERVER PORT: ${port}`);
  console.log(`API: /api`);
}

bootstrap();
