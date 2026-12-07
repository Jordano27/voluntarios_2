import { prisma } from '../config/database.js';

/**
 * Retorna indicadores resumidos para o dashboard.
 * @returns {Promise<{total_events: number, upcoming_events: number, active_volunteers: number, total_registrations: number}>} indicadores agregados
 */
export async function getDashboardSummary() {
  const [total_events, upcoming_events, active_volunteers, total_registrations] = await Promise.all([
    prisma.event.count(),
    prisma.event.count({ where: { status: 'active' } }),
    prisma.volunteer.count({ where: { status: 'active' } }),
    prisma.eventVolunteer.count(),
  ]);
  return { total_events, upcoming_events, active_volunteers, total_registrations };
}
