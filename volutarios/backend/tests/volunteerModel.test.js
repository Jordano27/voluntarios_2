import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const prisma = { volunteer: { update: jest.fn(), findUnique: jest.fn() } };
jest.unstable_mockModule('../src/config/database.js', () => ({ prisma }));

const { updateVolunteer } = await import('../src/models/volunteerModel.js');

describe('volunteerModel.updateVolunteer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('persiste o hash quando o voluntário atualiza a própria senha', async () => {
    prisma.volunteer.update.mockResolvedValue({ id: 8 });
    prisma.volunteer.findUnique.mockResolvedValue({ id: 8, email: 'ana@example.com' });

    await updateVolunteer(8, { password_hash: 'scrypt$salt$digest' });

    expect(prisma.volunteer.update).toHaveBeenCalledWith({
      where: { id: 8 },
      data: { password_hash: 'scrypt$salt$digest' },
    });
    expect(prisma.volunteer.findUnique).toHaveBeenCalledWith({
      where: { id: 8 },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        created_at: true,
        updated_at: true,
      },
    });
  });
});
