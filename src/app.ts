import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import routes from './routes';
import { swaggerSpec } from './config/swagger';
import { notFoundHandler } from './middleware/not-found';
import { errorHandler } from './middleware/error-handler';

const app = express();

// Full default CSP (and every other helmet header) applies to every route,
// including the JSON API, by default.
app.use(helmet());
app.use(cors());
app.use(express.json());

// Swagger UI's bundled assets need inline styles/scripts and data: URIs,
// which the default CSP blocks. Rather than disabling CSP globally, a
// second helmet pass re-sets a relaxed Content-Security-Policy header only
// for requests under /api-docs — every other route keeps the strict default.
app.use(
  '/api-docs',
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': ["'self'", "'unsafe-inline'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:'],
      },
    },
  }),
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec),
);

app.use('/api/v1', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
