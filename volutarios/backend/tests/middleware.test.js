import { describe, expect, it, jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';
import { authenticate, requireRole } from '../src/middleware/authMiddleware.js';
import { errorHandler } from '../src/middleware/errorMiddleware.js';
import { validate, validateId } from '../src/middleware/validate.js';
import { loginSchema } from '../src/validators/authSchemas.js';

function responseMock() {
  return {
    locals: {},
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
}

describe('middleware de autenticação e autorização', () => {
  it('responde 401 se não houver bearer token', () => {
    const next = jest.fn();
    authenticate({ headers: {} }, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejeita token inválido e aceita token assinado', () => {
    const invalidNext = jest.fn();
    authenticate({ headers: { authorization: 'Bearer token-invalido' } }, {}, invalidNext);
    expect(invalidNext).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));

    const token = jwt.sign({ id: 1, role: 'admin' }, env.jwtSecret);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const validNext = jest.fn();
    authenticate(req, {}, validNext);

    expect(req.user).toMatchObject({ id: 1, role: 'admin' });
    expect(validNext).toHaveBeenCalledWith();
  });

  it('permite papel autorizado e responde 403 para papel não autorizado', () => {
    const allowedNext = jest.fn();
    requireRole('admin')({ user: { role: 'admin' } }, {}, allowedNext);
    expect(allowedNext).toHaveBeenCalledWith();

    const deniedNext = jest.fn();
    requireRole('admin')({ user: { role: 'volunteer' } }, {}, deniedNext);
    expect(deniedNext).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });
});

describe('middleware de validação', () => {
  it('continua para a próxima etapa com dados válidos', () => {
    const next = jest.fn();
    validate(loginSchema)({ body: { email: 'ana@example.com', password: '123456' } }, {}, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('encaminha erro 422 para dados inválidos', () => {
    const next = jest.fn();
    validate(loginSchema)({ body: { email: 'invalido', password: '123' } }, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 422, details: expect.any(Array) }));
  });

  it('rejeita identificadores inválidos', () => {
    const next = jest.fn();
    validateId({ params: { id: 'abc' } }, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
  });
});

describe('errorHandler', () => {
  it('retorna erro de domínio com status e detalhes', () => {
    const res = responseMock();
    const error = Object.assign(new Error('Dados inválidos.'), {
      statusCode: 422,
      details: [{ field: 'email' }],
    });

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith({ error: 'Dados inválidos.', details: [{ field: 'email' }] });
  });

  it('converte e-mail duplicado em conflito 409', () => {
    const res = responseMock();
    const error = Object.assign(new Error('duplicate'), { code: 'ER_DUP_ENTRY' });

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'Já existe um registro com um dos valores informados.' });
  });

  it('converte conflito de unicidade do Prisma em 409', () => {
    const res = responseMock();
    const error = Object.assign(new Error('unique constraint'), { code: 'P2002' });

    errorHandler(error, { method: 'POST', path: '/volunteers', id: 'test-request-id' }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ error: 'Já existe um registro com um dos valores informados.' });
  });

  it('oculta detalhes de erros internos', () => {
    const res = responseMock();
    const error = new Error('informação interna');

    errorHandler(error, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Erro interno do servidor.' });
  });
});
