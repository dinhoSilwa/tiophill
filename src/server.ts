import './env';
import { createApp } from './index';

const bundle = createApp();
const port = Number(process.env.PORT ?? 3000);

const server = bundle.app.listen(port, () => {
  console.log(`Tiophill API ouvindo em http://localhost:${port} (docs em /docs)`);
});

const shutdown = (): void => {
  server.close(() => {
    bundle.close();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
