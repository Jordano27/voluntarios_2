import { prisma } from '../config/database.js';

const volunteerFields = ['name', 'email', 'phone', 'password_hash', 'status'];

const publicVolunteerFields = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  created_at: true,
  updated_at: true,
};

/**
 * Lista voluntários usando busca textual e status.
 * @param {Object} [filters={}] filtros de busca e status
 * @returns {Promise<Array<Object>>} voluntários persistidos
 */
export async function findAllVolunteers(filters = {}) {
  const where = {};
  if (filters.search) {
    where.OR = ['name', 'email', 'phone'].map((field) => ({ [field]: { contains: filters.search } }));
  }
  if (filters.status) where.status = filters.status;

  return prisma.volunteer.findMany({ where, select: publicVolunteerFields, orderBy: { name: 'asc' } });
}

/**
 * Busca um voluntário pelo identificador.
 * @param {number|string} id identificador do voluntário
 * @returns {Promise<Object|null>} voluntário encontrado ou null
 */
export async function findVolunteerById(id) {
  return prisma.volunteer.findUnique({ where: { id: Number(id) }, select: publicVolunteerFields });
}

/**
 * Busca um voluntário pelo e-mail usado no login.
 * @param {string} email e-mail normalizado do voluntário
 * @returns {Promise<Object|null>} voluntário encontrado ou null
 */
export async function findVolunteerByEmail(email) {
  return prisma.volunteer.findFirst({
    where: { email, status: 'active' },
    select: { id: true, name: true, email: true, phone: true, password_hash: true, status: true },
  });
}

/**
 * Cria um voluntário.
 * @param {Object} data dados do voluntário a persistir
 * @returns {Promise<Object|null>} voluntário criado
 */
export async function createVolunteer(data) {
  const volunteer = await prisma.volunteer.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      password_hash: data.password_hash,
      status: data.status || 'active',
    },
    select: { id: true },
  });
  return findVolunteerById(volunteer.id);
}

/**
 * Atualiza um voluntário.
 * @param {number|string} id identificador do voluntário
 * @param {Object} data campos a atualizar
 * @returns {Promise<Object|null>} voluntário atualizado
 */
export async function updateVolunteer(id, data) {
  const entries = Object.entries(data).filter(([key, value]) => volunteerFields.includes(key) && value !== undefined);
  if (entries.length === 0) return findVolunteerById(id);
  await prisma.volunteer.update({ where: { id: Number(id) }, data: Object.fromEntries(entries) });
  return findVolunteerById(id);
}

/**
 * Remove um voluntário e suas inscrições.
 * @param {number|string} id identificador do voluntário
 * @returns {Promise<boolean>} true quando algum registro foi removido
 */
export async function deleteVolunteer(id) {
  const result = await prisma.volunteer.deleteMany({ where: { id: Number(id) } });
  return result.count > 0;
}
