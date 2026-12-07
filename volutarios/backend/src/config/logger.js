import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  defaultMeta: {
    service: 'voluntariado-ifrs-api',
    environment: process.env.NODE_ENV || 'development',
  },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console({ silent: process.env.NODE_ENV === 'test' })],
});
