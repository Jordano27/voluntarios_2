import { describe, expect, it } from '@jest/globals';
import { loginSchema } from '../src/validators/authSchemas.js';
import { createEventSchema, eventQuerySchema, updateEventSchema } from '../src/validators/eventSchemas.js';
import {
  createVolunteerSchema,
  updateOwnVolunteerSchema,
  updateVolunteerSchema,
  volunteerQuerySchema,
} from '../src/validators/volunteerSchemas.js';

describe('loginSchema', () => {
  it('aceita credenciais com formato válido', () => {
    expect(loginSchema({ email: 'ana@example.com', password: '123456' })).toEqual([]);
  });

  it('rejeita e-mail e senha inválidos', () => {
    const errors = loginSchema({ email: 'invalido', password: '123' });
    expect(errors.map(({ field }) => field)).toEqual(['email', 'password']);
  });
});

describe('schemas de eventos', () => {
  const validEvent = {
    title: 'Ação comunitária',
    description: 'Mutirão de apoio à comunidade local.',
    event_date: '2026-12-12',
    location: 'Campus IFRS',
    max_volunteers: 20,
    status: 'active',
  };

  it('aceita um evento válido', () => {
    expect(createEventSchema(validEvent)).toEqual([]);
  });

  it('rejeita data impossível, capacidade inválida e status desconhecido', () => {
    const errors = createEventSchema({
      ...validEvent,
      event_date: '2026-02-30',
      max_volunteers: 0,
      status: 'open',
    });
    expect(errors.map(({ field }) => field)).toEqual(['event_date', 'max_volunteers', 'status']);
  });

  it('exige ao menos um campo válido na atualização', () => {
    expect(updateEventSchema({})).toEqual([{ field: 'body', message: 'Informe ao menos um campo para atualização.' }]);
    expect(updateEventSchema({ status: 'finished' })).toEqual([]);
  });

  it('valida filtros de status e período', () => {
    expect(eventQuerySchema({ status: 'active', from: '2026-12-01', to: '2026-12-31' })).toEqual([]);
    expect(eventQuerySchema({ status: 'open', from: 'ontem' })).toHaveLength(2);
  });
});

describe('schemas de voluntários', () => {
  const validVolunteer = {
    name: 'Ana Souza',
    email: 'ana@example.com',
    phone: '(51) 99999-1111',
    password: '123456',
    status: 'active',
  };

  it('aceita um voluntário válido', () => {
    expect(createVolunteerSchema(validVolunteer)).toEqual([]);
  });

  it('rejeita dados de cadastro inválidos', () => {
    const errors = createVolunteerSchema({ ...validVolunteer, email: 'inválido', password: '123' });
    expect(errors.map(({ field }) => field)).toEqual(['email', 'password']);
  });

  it('não permite ao administrador alterar senha', () => {
    expect(updateVolunteerSchema({ password: 'nova-senha' })).toEqual([
      { field: 'body', message: 'Informe ao menos um campo para atualização.' },
      { field: 'password', message: 'A senha não pode ser alterada pelo administrador.' },
    ]);
    expect(updateVolunteerSchema({ status: 'inactive' })).toEqual([]);
  });

  it('permite senha opcional no perfil próprio, mas exige tamanho mínimo', () => {
    expect(updateOwnVolunteerSchema({ password: 'senha-nova' })).toEqual([]);
    expect(updateOwnVolunteerSchema({ password: '123' })).toEqual([
      { field: 'password', message: 'A senha deve ter pelo menos 6 caracteres.' },
    ]);
  });

  it('valida filtro de status', () => {
    expect(volunteerQuerySchema({ status: 'active' })).toEqual([]);
    expect(volunteerQuerySchema({ status: 'pending' })).toEqual([
      { field: 'status', message: 'Status de voluntário inválido.' },
    ]);
  });
});
