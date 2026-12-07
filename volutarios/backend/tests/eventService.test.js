import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const eventModel = {
  findAllEvents: jest.fn(),
  findEventById: jest.fn(),
  createEvent: jest.fn(),
  updateEvent: jest.fn(),
  deleteEvent: jest.fn(),
  registerVolunteer: jest.fn(),
  unregisterVolunteer: jest.fn(),
  findEventVolunteers: jest.fn(),
};

jest.unstable_mockModule('../src/models/eventModel.js', () => eventModel);

const { createEvent, deleteEvent, getEvent, listEvents, registerVolunteer, unregisterVolunteer, updateEvent } =
  await import('../src/services/eventService.js');

describe('eventService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('encaminha filtros e usuário ao listar eventos', async () => {
    const rows = [{ id: 1, title: 'Ação' }];
    eventModel.findAllEvents.mockResolvedValue(rows);

    await expect(listEvents({ status: 'active' }, { role: 'admin' })).resolves.toBe(rows);
    expect(eventModel.findAllEvents).toHaveBeenCalledWith({ status: 'active' }, { role: 'admin' });
  });

  it('retorna evento existente e responde 404 quando não existe', async () => {
    eventModel.findEventById.mockResolvedValueOnce({ id: 3, title: 'Ação' }).mockResolvedValueOnce(null);

    await expect(getEvent(3)).resolves.toMatchObject({ id: 3, title: 'Ação' });
    await expect(getEvent(99)).rejects.toMatchObject({ statusCode: 404, message: 'Evento não encontrado.' });
  });

  it('normaliza textos antes de criar um evento', async () => {
    const input = {
      title: '  Ação comunitária  ',
      description: '  Mutirão local  ',
      location: '  Campus IFRS  ',
      event_date: '2026-12-12',
      max_volunteers: 20,
    };
    eventModel.createEvent.mockResolvedValue({ id: 5, title: 'Ação comunitária' });

    await createEvent(input);

    expect(eventModel.createEvent).toHaveBeenCalledWith({
      ...input,
      title: 'Ação comunitária',
      description: 'Mutirão local',
      location: 'Campus IFRS',
    });
  });

  it('impede reduzir capacidade abaixo das inscrições existentes', async () => {
    eventModel.findEventById.mockResolvedValue({ id: 4, volunteer_count: 8 });

    await expect(updateEvent(4, { max_volunteers: 7 })).rejects.toMatchObject({
      statusCode: 422,
      message: 'O limite não pode ser menor que o número de voluntários já inscritos.',
    });
    expect(eventModel.updateEvent).not.toHaveBeenCalled();
  });

  it('atualiza evento quando a nova capacidade é válida', async () => {
    eventModel.findEventById.mockResolvedValue({ id: 4, volunteer_count: 3 });
    eventModel.updateEvent.mockResolvedValue({ id: 4, max_volunteers: 5 });

    await updateEvent(4, { max_volunteers: 5 });

    expect(eventModel.updateEvent).toHaveBeenCalledWith(4, {
      max_volunteers: 5,
      title: undefined,
      description: undefined,
      location: undefined,
    });
  });

  it('mapeia falhas de inscrição para erros de domínio', async () => {
    const cases = [
      ['event-not-found', 404, 'Evento não encontrado.'],
      ['event-closed', 422, 'As inscrições estão encerradas para este evento.'],
      ['volunteer-not-found', 404, 'Voluntário ativo não encontrado.'],
      ['capacity', 422, 'O evento atingiu o limite máximo de voluntários.'],
    ];

    for (const [type, statusCode, message] of cases) {
      eventModel.registerVolunteer.mockResolvedValueOnce({ type });
      await expect(registerVolunteer(2, 9)).rejects.toMatchObject({ statusCode, message });
    }
  });

  it('aceita inscrição e exclusão bem-sucedidas', async () => {
    eventModel.registerVolunteer.mockResolvedValue({ type: 'ok' });
    eventModel.findEventById.mockResolvedValue({ id: 2 });
    eventModel.unregisterVolunteer.mockResolvedValue(true);

    await expect(registerVolunteer(2, 9)).resolves.toBeUndefined();
    await expect(unregisterVolunteer(2, 9)).resolves.toBeUndefined();
  });

  it('retorna 404 ao excluir inscrição inexistente ou de evento inexistente', async () => {
    eventModel.findEventById.mockResolvedValueOnce({ id: 2 });
    eventModel.unregisterVolunteer.mockResolvedValueOnce(false);
    await expect(unregisterVolunteer(2, 9)).rejects.toMatchObject({ statusCode: 404 });

    eventModel.findEventById.mockResolvedValueOnce(null);
    await expect(unregisterVolunteer(99, 9)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('exclui evento existente após confirmar que ele existe', async () => {
    eventModel.findEventById.mockResolvedValue({ id: 2 });
    eventModel.deleteEvent.mockResolvedValue(true);

    await expect(deleteEvent(2)).resolves.toBeUndefined();
    expect(eventModel.deleteEvent).toHaveBeenCalledWith(2);
  });
});
