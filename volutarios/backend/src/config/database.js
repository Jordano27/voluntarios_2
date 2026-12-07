import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const databaseUrl = new URL(env.databaseUrl);
const adapter = new PrismaMariaDb({
  host: databaseUrl.hostname,
  port: Number(databaseUrl.port || 3306),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database: decodeURIComponent(databaseUrl.pathname.slice(1)),
  connectionLimit: Number(databaseUrl.searchParams.get('connection_limit') || 10),
});

export const prisma = new PrismaClient({ adapter });

export async function closeDatabase() {
  await prisma.$disconnect();
}
