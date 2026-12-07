import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import dotenv from 'dotenv';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { hashPassword } from '../../src/utils/password.js';

dotenv.config();

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('Defina TEST_DATABASE_URL para executar os testes de integração.');
}

const databaseName = decodeURIComponent(new URL(testDatabaseUrl).pathname.replace(/^\/+/, ''));
if (!databaseName.toLowerCase().endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL precisa apontar para um banco cujo nome termine em _test.');
}

process.env.DATABASE_URL = testDatabaseUrl;

const { default: app } = await import('../../src/app.js');
const { prisma } = await import('../../src/config/database.js');

const testId = randomUUID().replaceAll('-', '');
const adminEmail = 'admin@ifrs.edu.br';
const adminPassword = '123456';
const staffEmail = `staff-${testId}@example.test`;
const staffPassword = `Integration-${testId.slice(0, 10)}`;
const eventTitle = `Evento integração ${testId.slice(0, 10)}`;
let adminToken;
let fixturesCreated = false;
let originalAdmin;

describe('API HTTP com banco MySQL de teste', () => {
  beforeAll(async () => {
    originalAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        name: 'Administrador IFRS',
        role: 'admin',
        password_hash: hashPassword(adminPassword),
      },
      create: {
        name: 'Administrador IFRS',
        email: adminEmail,
        role: 'admin',
        password_hash: hashPassword(adminPassword),
      },
    });
    fixturesCreated = true;
    await prisma.user.create({
      data: {
        name: 'Usuário de integração',
        email: staffEmail,
        role: 'user',
        password_hash: hashPassword(staffPassword),
      },
    });
  });

  afterAll(async () => {
    if (fixturesCreated) {
      await prisma.event.deleteMany({ where: { title: eventTitle } });
      await prisma.user.deleteMany({ where: { email: staffEmail } });
      if (originalAdmin) {
        await prisma.user.update({
          where: { email: adminEmail },
          data: {
            name: originalAdmin.name,
            role: originalAdmin.role,
            password_hash: originalAdmin.password_hash,
          },
        });
      } else {
        await prisma.user.deleteMany({ where: { email: adminEmail } });
      }
    }
    await prisma.$disconnect();
  });

  it('faz login válido e devolve um bearer token', async () => {
    const response = await request(app).post('/auth/login').send({ email: adminEmail, password: adminPassword });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ user: { email: adminEmail, role: 'admin' } });
    expect(response.body.token).toEqual(expect.any(String));
    adminToken = response.body.token;
  });

  it('rejeita credenciais inválidas', async () => {
    const response = await request(app).post('/auth/login').send({ email: adminEmail, password: 'senha-errada' });

    expect(response.status).toBe(401);
    expect(response.body.error).toMatch(/inválidos/i);
  });

  it('lista eventos autenticados e recusa a mesma chamada sem token', async () => {
    const authorized = await request(app).get('/events').set('Authorization', `Bearer ${adminToken}`);
    const unauthorized = await request(app).get('/events');

    expect(authorized.status).toBe(200);
    expect(authorized.body.data).toEqual(expect.any(Array));
    expect(unauthorized.status).toBe(401);
  });

  it('cria evento válido e rejeita entrada inválida', async () => {
    const eventDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const created = await request(app).post('/events').set('Authorization', `Bearer ${adminToken}`).send({
      title: eventTitle,
      description: 'Evento usado pelo teste de integração.',
      event_date: eventDate,
      location: 'Campus de teste',
      max_volunteers: 5,
    });

    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ title: eventTitle, event_date: eventDate, volunteer_count: 0 });

    const invalid = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'x' });
    expect(invalid.status).toBe(422);
  });

  it('impede usuário sem papel admin de criar evento', async () => {
    const login = await request(app).post('/auth/login').send({ email: staffEmail, password: staffPassword });
    const response = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ title: eventTitle });

    expect(login.status).toBe(200);
    expect(response.status).toBe(403);
  });
});
