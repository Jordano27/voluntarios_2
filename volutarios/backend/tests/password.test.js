import { describe, expect, it } from '@jest/globals';
import { hashPassword, verifyPassword } from '../src/utils/password.js';

describe('utilitários de senha', () => {
  it('gera um hash que valida a senha original', () => {
    const hash = hashPassword('senha-segura');

    expect(hash).toMatch(/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
    expect(verifyPassword('senha-segura', hash)).toBe(true);
  });

  it('rejeita senha incorreta e hash malformado', () => {
    const hash = hashPassword('senha-segura');

    expect(verifyPassword('outra-senha', hash)).toBe(false);
    expect(verifyPassword('senha-segura', 'hash-inválido')).toBe(false);
  });
});
