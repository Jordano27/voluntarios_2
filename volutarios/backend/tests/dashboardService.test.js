import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const prisma = {
  event: { count: jest.fn() },
  volunteer: { count: jest.fn() },
  eventVolunteer: { count: jest.fn() },
};
jest.unstable_mockModule('../src/config/database.js', () => ({ prisma }));

const { getDashboardSummary } = await import('../src/services/dashboardService.js');

describe('dashboardService.getDashboardSummary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('retorna os indicadores agregados do banco', async () => {
    const summary = {
      total_events: 4,
      upcoming_events: 2,
      active_volunteers: 13,
      total_registrations: 21,
    };
    prisma.event.count.mockResolvedValueOnce(summary.total_events).mockResolvedValueOnce(summary.upcoming_events);
    prisma.volunteer.count.mockResolvedValue(summary.active_volunteers);
    prisma.eventVolunteer.count.mockResolvedValue(summary.total_registrations);

    await expect(getDashboardSummary()).resolves.toEqual(summary);
    expect(prisma.event.count).toHaveBeenNthCalledWith(1);
    expect(prisma.event.count).toHaveBeenNthCalledWith(2, { where: { status: 'active' } });
    expect(prisma.volunteer.count).toHaveBeenCalledWith({ where: { status: 'active' } });
    expect(prisma.eventVolunteer.count).toHaveBeenCalledWith();
  });

  it('propaga falha de banco para o tratamento global de erros', async () => {
    prisma.event.count.mockRejectedValue(new Error('falha de banco'));

    await expect(getDashboardSummary()).rejects.toThrow('falha de banco');
  });
});
