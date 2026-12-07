import { prisma } from '../config/database.js';

/**
 * Busca um usuário pelo e-mail usado no login.
 * @param {string} email e-mail normalizado do usuário
 * @returns {Promise<Object|null>} usuário encontrado ou null
 */
export async function findUserByEmail(email) {
  return prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, role: true, password_hash: true },
  });
}
