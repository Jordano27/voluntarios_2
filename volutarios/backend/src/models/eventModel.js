import { prisma } from '../config/database.js';

const eventFields = ['title', 'description', 'event_date', 'location', 'max_volunteers', 'status'];

function asDatabaseDate(value) {
  return value instanceof Date ? value : new Date(`${value}T00:00:00.000Z`);
}

function asDateString(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

function eventInclude(viewerId) {
  return {
    _count: { select: { registrations: true } },
    registrations: {
      where: { volunteer_id: viewerId },
      select: { volunteer_id: true },
      take: 1,
    },
  };
}

function toEventResponse(event) {
  if (!event) return null;
  const { _count, registrations, ...fields } = event;
  return {
    ...fields,
    event_date: asDateString(event.event_date),
    volunteer_count: _count.registrations,
    is_registered: registrations.length > 0,
  };
}

/**
 * Lista eventos com filtros e inclui contagem e inscrição do usuário atual.
 * @param {Object} [filters={}] filtros de busca, status e período
 * @param {Object} [viewer={}] usuário autenticado que consulta os eventos
 * @returns {Promise<Array<Object>>} eventos encontrados
 */
export async function findAllEvents(filters = {}, viewer = {}) {
  const where = {};
  const viewerId = viewer.role === 'volunteer' ? Number(viewer.volunteerId) || 0 : 0;

  if (filters.search) {
    where.OR = ['title', 'description', 'location'].map((field) => ({ [field]: { contains: filters.search } }));
  }
  if (filters.status) where.status = filters.status;
  if (filters.from || filters.to) {
    where.event_date = {
      ...(filters.from ? { gte: asDatabaseDate(filters.from) } : {}),
      ...(filters.to ? { lte: asDatabaseDate(filters.to) } : {}),
    };
  }

  const events = await prisma.event.findMany({
    where,
    include: eventInclude(viewerId),
    orderBy: [{ event_date: 'asc' }, { id: 'desc' }],
  });
  return events.map(toEventResponse);
}

/**
 * Busca um evento pelo identificador.
 * @param {number|string} id identificador do evento
 * @param {Object} [viewer={}] usuário autenticado que consulta o evento
 * @returns {Promise<Object|null>} evento encontrado ou null
 */
export async function findEventById(id, viewer = {}) {
  const viewerId = viewer.role === 'volunteer' ? Number(viewer.volunteerId) || 0 : 0;
  const event = await prisma.event.findUnique({
    where: { id: Number(id) },
    include: eventInclude(viewerId),
  });
  return toEventResponse(event);
}

/**
 * Insere um evento no banco.
 * @param {Object} data dados do evento a persistir
 * @returns {Promise<Object|null>} evento criado
 */
export async function createEvent(data) {
  const event = await prisma.event.create({
    data: {
      ...data,
      event_date: asDatabaseDate(data.event_date),
      status: data.status || 'active',
    },
    select: { id: true },
  });
  return findEventById(event.id);
}

/**
 * Atualiza apenas campos permitidos de um evento.
 * @param {number|string} id identificador do evento
 * @param {Object} data campos a atualizar
 * @returns {Promise<Object|null>} evento atualizado
 */
export async function updateEvent(id, data) {
  const updateData = Object.fromEntries(
    Object.entries(data).filter(([key, value]) => eventFields.includes(key) && value !== undefined),
  );
  if (updateData.event_date !== undefined) updateData.event_date = asDatabaseDate(updateData.event_date);
  if (Object.keys(updateData).length === 0) return findEventById(id);

  await prisma.event.update({ where: { id: Number(id) }, data: updateData });
  return findEventById(id);
}

/**
 * Remove um evento e suas inscrições relacionadas.
 * @param {number|string} id identificador do evento
 * @returns {Promise<boolean>} true quando algum registro foi removido
 */
export async function deleteEvent(id) {
  const result = await prisma.event.deleteMany({ where: { id: Number(id) } });
  return result.count > 0;
}

/**
 * Lista os voluntários inscritos em um evento.
 * @param {number|string} eventId identificador do evento
 * @returns {Promise<Array<Object>>} voluntários inscritos
 */
export async function findEventVolunteers(eventId) {
  const registrations = await prisma.eventVolunteer.findMany({
    where: { event_id: Number(eventId) },
    select: {
      registered_at: true,
      volunteer: { select: { id: true, name: true, email: true, phone: true, status: true } },
    },
    orderBy: { volunteer: { name: 'asc' } },
  });
  return registrations.map(({ volunteer, registered_at }) => ({ ...volunteer, registered_at }));
}

/**
 * Inscreve um voluntário respeitando status e capacidade em uma transação.
 * @param {number|string} eventId identificador do evento
 * @param {number|string} volunteerId identificador do voluntário
 * @returns {Promise<{type: string}>} resultado da operação
 */
export async function registerVolunteer(eventId, volunteerId) {
  return prisma.$transaction(async (transaction) => {
    const numericEventId = Number(eventId);
    const numericVolunteerId = Number(volunteerId);
    const eventRows = await transaction.$queryRaw`
      SELECT status, max_volunteers
        FROM events
       WHERE id = ${numericEventId}
       FOR UPDATE
    `;

    if (!eventRows[0]) return { type: 'event-not-found' };
    if (eventRows[0].status !== 'active') return { type: 'event-closed' };

    const volunteerCount = await transaction.eventVolunteer.count({ where: { event_id: numericEventId } });
    if (volunteerCount >= Number(eventRows[0].max_volunteers)) return { type: 'capacity' };

    const volunteer = await transaction.volunteer.findFirst({
      where: { id: numericVolunteerId, status: 'active' },
      select: { id: true },
    });
    if (!volunteer) return { type: 'volunteer-not-found' };

    await transaction.eventVolunteer.create({
      data: { event_id: numericEventId, volunteer_id: numericVolunteerId },
    });
    return { type: 'ok' };
  });
}

/**
 * Remove uma inscrição de evento.
 * @param {number|string} eventId identificador do evento
 * @param {number|string} volunteerId identificador do voluntário
 * @returns {Promise<boolean>} true quando algum vínculo foi removido
 */
export async function unregisterVolunteer(eventId, volunteerId) {
  const result = await prisma.eventVolunteer.deleteMany({
    where: { event_id: Number(eventId), volunteer_id: Number(volunteerId) },
  });
  return result.count > 0;
}
