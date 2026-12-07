import { prisma } from '../src/config/database.js';
import { logger } from '../src/config/logger.js';
import { hashPassword } from '../src/utils/password.js';

function nextOccurrence(monthIndex, day) {
  const today = new Date();
  const startOfTodayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  let year = today.getUTCFullYear();
  let date = new Date(Date.UTC(year, monthIndex, day));
  if (date.getTime() < startOfTodayUtc) {
    year += 1;
    date = new Date(Date.UTC(year, monthIndex, day));
  }
  return date;
}

async function upsertEvent(data) {
  const current = await prisma.event.findFirst({
    where: { title: data.title, location: data.location },
    select: { id: true },
  });
  if (current) return prisma.event.update({ where: { id: current.id }, data });
  return prisma.event.create({ data });
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('A seed de demonstração não pode ser executada em produção.');
  }

  const demoPassword = '123456';
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ifrs.edu.br' },
    update: { name: 'Administrador IFRS', role: 'admin' },
    create: {
      name: 'Administrador IFRS',
      email: 'admin@ifrs.edu.br',
      role: 'admin',
      password_hash: hashPassword(demoPassword),
    },
  });
  const staff = await prisma.user.upsert({
    where: { email: 'usuario@ifrs.edu.br' },
    update: { name: 'Usuário IFRS', role: 'user' },
    create: {
      name: 'Usuário IFRS',
      email: 'usuario@ifrs.edu.br',
      role: 'user',
      password_hash: hashPassword(demoPassword),
    },
  });

  const volunteerData = [
    { name: 'Ana Souza', email: 'ana.souza@example.com', phone: '(51) 99999-1111' },
    { name: 'Bruno Lima', email: 'bruno.lima@example.com', phone: '(51) 99999-2222' },
    { name: 'Carla Mendes', email: 'carla.mendes@example.com', phone: '(51) 99999-3333' },
  ];
  const volunteers = await Promise.all(
    volunteerData.map((volunteer) =>
      prisma.volunteer.upsert({
        where: { email: volunteer.email },
        update: { ...volunteer, status: 'active' },
        create: { ...volunteer, password_hash: hashPassword(demoPassword), status: 'active' },
      }),
    ),
  );

  const bloodDrive = await upsertEvent({
    title: 'Campanha de doação de sangue',
    description: 'Ação de conscientização e doação em parceria com o hemocentro regional.',
    event_date: nextOccurrence(10, 14),
    location: 'Campus IFRS - Bloco A',
    max_volunteers: 40,
    status: 'active',
  });
  const foodDrive = await upsertEvent({
    title: 'Arrecadação de alimentos',
    description: 'Coleta de alimentos não perecíveis para instituições da comunidade.',
    event_date: nextOccurrence(11, 5),
    location: 'Campus IFRS - Auditório',
    max_volunteers: 25,
    status: 'active',
  });

  const registrations = [
    { event_id: bloodDrive.id, volunteer_id: volunteers[0].id },
    { event_id: bloodDrive.id, volunteer_id: volunteers[1].id },
    { event_id: foodDrive.id, volunteer_id: volunteers[2].id },
  ];
  await Promise.all(
    registrations.map(({ event_id, volunteer_id }) =>
      prisma.eventVolunteer.upsert({
        where: { event_id_volunteer_id: { event_id, volunteer_id } },
        update: {},
        create: { event_id, volunteer_id },
      }),
    ),
  );

  logger.info('Dados de demonstração carregados com sucesso.', {
    adminId: admin.id,
    staffId: staff.id,
    volunteerCount: volunteers.length,
    eventCount: 2,
  });
}

try {
  await seed();
} catch (error) {
  logger.error('Falha ao carregar dados de demonstração.', { errorMessage: error.message, errorStack: error.stack });
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
