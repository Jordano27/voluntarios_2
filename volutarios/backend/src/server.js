import app from './app.js';
import { closeDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const server = app.listen(env.port, () => {
  logger.info('Servidor iniciado com sucesso.', { port: env.port, docsPath: '/docs' });
});

async function shutdown(signal) {
  logger.info('Encerrando o servidor.', { signal });
  server.close(async () => {
    try {
      await closeDatabase();
      logger.info('Servidor encerrado corretamente.', { signal });
      process.exit(0);
    } catch (error) {
      logger.error('Falha ao encerrar o servidor.', { signal, errorMessage: error.message, errorStack: error.stack });
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
