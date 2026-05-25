import { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';

const swaggerDocument = YAML.load(
  path.resolve(process.cwd(), 'api/docs/openapi.yaml')
);

export const setupSwagger = (app: Application): void => {
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: '书籍交换俱乐部 API 文档',
    })
  );

  app.get('/api/docs.json', (req, res) => {
    res.json(swaggerDocument);
  });
};
