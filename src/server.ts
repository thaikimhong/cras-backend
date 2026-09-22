import 'reflect-metadata';
import app from './app';
import { env } from './config/env';
import { AppDataSource } from './config/data-source';

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    // eslint-disable-next-line no-console
    console.log('Database connection established');
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to connect to the database:', error);
  }

  app.listen(env.appPort, () => {
    // eslint-disable-next-line no-console
    console.log(`${env.appName} listening on port ${env.appPort}`);
  });
}

bootstrap();
