import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const volunteerModel = {
  findAllVolunteers: jest.fn(),
  findVolunteerById: jest.fn(),
  createVolunteer: jest.fn(),
  updateVolunteer: jest.fn(),
  deleteVolunteer: jest.fn(),
};
const password = { hashPassword: jest.fn((value) => `hashed:${value}`) };

jest.unstable_mockModule('../src/models/volunteerModel.js', () => volunteerModel);
jest.unstable_mockModule('../src/utils/password.js', () => password);

const { createVolunteer, getVolunteer, listVolunteers, updateOwnVolunteer, updateVolunteer } =
  await import('../src/services/volunteerService.js');

describe('volunteerService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lista voluntários usando os filtros recebidos', async () => {
    const rows = [{ id: 1, name: 'Ana Souza' }];
    volunteerModel.findAllVolunteers.mockResolvedValue(rows);

    await expect(listVolunteers({ status: 'active' })).resolves.toBe(rows);
    expect(volunteerModel.findAllVolunteers).toHaveBeenCalledWith({ status: 'active' });
  });

  it('retorna 404 ao buscar voluntário inexistente', async () => {
    volunteerModel.findVolunteerById.mockResolvedValue(null);

    await expect(getVolunteer(99)).rejects.toMatchObject({
      statusCode: 404,
      message: 'Voluntário não encontrado.',
    });
  });

  it('normaliza cadastro e persiste apenas o hash da senha', async () => {
    volunteerModel.createVolunteer.mockResolvedValue({ id: 8, name: 'Ana Souza' });

    await createVolunteer({
      name: ' Ana Souza ',
      email: ' ANA@EXAMPLE.COM ',
      phone: ' (51) 99999-1111 ',
      password: '123456',
    });

    expect(password.hashPassword).toHaveBeenCalledWith('123456');
    expect(volunteerModel.createVolunteer).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@example.com',
      phone: '(51) 99999-1111',
      password_hash: 'hashed:123456',
    });
  });

  it('não atualiza voluntário inexistente', async () => {
    volunteerModel.findVolunteerById.mockResolvedValue(null);

    await expect(updateVolunteer(99, { name: 'Novo Nome' })).rejects.toMatchObject({ statusCode: 404 });
    expect(volunteerModel.updateVolunteer).not.toHaveBeenCalled();
  });

  it('permite ao voluntário trocar a própria senha e salva somente o hash', async () => {
    volunteerModel.findVolunteerById.mockResolvedValue({ id: 8, name: 'Ana Souza' });
    volunteerModel.updateVolunteer.mockResolvedValue({ id: 8, email: 'ana@example.com' });

    await updateOwnVolunteer(8, { password: 'nova-senha' });

    expect(password.hashPassword).toHaveBeenCalledWith('nova-senha');
    expect(volunteerModel.updateVolunteer).toHaveBeenCalledWith(8, { password_hash: 'hashed:nova-senha' });
  });
});
