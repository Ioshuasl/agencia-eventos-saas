import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Express, Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import { parse as parseYaml } from 'yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAPI_FILE = path.join(__dirname, '../../docs/openapi.yaml');

function loadOpenApiSpec(): Record<string, unknown> {
  const raw = readFileSync(OPENAPI_FILE, 'utf8');
  return parseYaml(raw) as Record<string, unknown>;
}

export function setupSwagger(app: Express): void {
  const spec = loadOpenApiSpec();

  app.get('/api/docs/openapi.yaml', (_req: Request, res: Response) => {
    res.type('application/yaml').sendFile(OPENAPI_FILE);
  });

  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(spec, {
      customSiteTitle: 'Oppus API — Swagger',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
      },
    }),
  );
}
