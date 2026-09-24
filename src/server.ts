import 'reflect-metadata';
import app from './app';
import { env } from './config/env';
import { AppDataSource } from './config/data-source';

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    console.log('Database connection established');
  } catch (error) {
    console.error('Failed to connect to the database:', error);
  }

  app.listen(env.appPort, () => {
    console.log(`${env.appName} http://localhost:${env.appPort}`);
  });
}

bootstrap();
