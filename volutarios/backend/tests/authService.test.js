import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env.js';

const userModel = { findUserByEmail: jest.fn() };
const volunteerModel = { findVolunteerByEmail: jest.fn() };
const password = { verifyPassword: jest.fn() };

jest.unstable_mockModule('../src/models/userModel.js', () => userModel);
jest.unstable_mockModule('../src/models/volunteerModel.js', () => volunteerModel);
jest.unstable_mockModule('../src/utils/password.js', () => password);

const { login } = await import('../src/services/authService.js');

describe('authService.login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('autentica usuário e emite token com o perfil correto', async () => {
    userModel.findUserByEmail.mockResolvedValue({
      id: 7,
      name: 'Admin IFRS',
      email: 'admin@ifrs.edu.br',
      role: 'admin',
      password_hash: 'hash-admin',
    });
    password.verifyPassword.mockReturnValue(true);

    const result = await login(' ADMIN@ifrs.edu.br ', '123456');
    const claims = jwt.verify(result.token, env.jwtSecret);

    expect(userModel.findUserByEmail).toHaveBeenCalledWith('admin@ifrs.edu.br');
    expect(volunteerModel.findVolunteerByEmail).not.toHaveBeenCalled();
    expect(password.verifyPassword).toHaveBeenCalledWith('123456', 'hash-admin');
    expect(claims).toMatchObject({ email: 'admin@ifrs.edu.br', role: 'admin' });
    expect(result.user).toEqual({ id: 7, name: 'Admin IFRS', email: 'admin@ifrs.edu.br', role: 'admin' });
  });

  it('autentica voluntário e inclui volunteerId no token', async () => {
    userModel.findUserByEmail.mockResolvedValue(null);
    volunteerModel.findVolunteerByEmail.mockResolvedValue({
      id: 12,
      name: 'Ana Souza',
      email: 'ana@example.com',
      password_hash: 'hash-voluntaria',
    });
    password.verifyPassword.mockReturnValue(true);

    const result = await login('ana@example.com', '123456');
    const claims = jwt.verify(result.token, env.jwtSecret);

    expect(claims).toMatchObject({ email: 'ana@example.com', role: 'volunteer', volunteerId: 12 });
    expect(result.user).toMatchObject({ id: 12, name: 'Ana Souza', role: 'volunteer' });
  });

  it('retorna erro 401 para credenciais inexistentes', async () => {
    userModel.findUserByEmail.mockResolvedValue(null);
    volunteerModel.findVolunteerByEmail.mockResolvedValue(null);

    await expect(login('nao-existe@example.com', '123456')).rejects.toMatchObject({
      statusCode: 401,
      message: 'E-mail ou senha inválidos.',
    });
  });

  it('retorna erro 401 quando a senha não confere', async () => {
    userModel.findUserByEmail.mockResolvedValue({
      email: 'admin@example.com',
      password_hash: 'hash-incorreto',
    });
    volunteerModel.findVolunteerByEmail.mockResolvedValue(null);
    password.verifyPassword.mockReturnValue(false);

    await expect(login('admin@example.com', 'senha-errada')).rejects.toMatchObject({ statusCode: 401 });
  });
});
