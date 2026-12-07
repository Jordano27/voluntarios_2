import * as volunteerService from '../services/volunteerService.js';

/**
 * Lista voluntários com os filtros da query string.
 * @param {import('express').Request} req requisição HTTP com filtros em query
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar a lista de voluntários
 */
export async function list(req, res) {
  const data = await volunteerService.listVolunteers(req.query);
  res.locals.logMessage = 'Lista de voluntários consultada.';
  res.json({ data });
}

/**
 * Busca um voluntário pelo ID.
 * @param {import('express').Request} req requisição HTTP com o ID em params
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar o voluntário encontrado
 */
export async function getById(req, res) {
  const data = await volunteerService.getVolunteer(req.params.id);
  res.locals.logMessage = 'Dados do voluntário consultados.';
  res.json({ data });
}

/**
 * Busca o perfil do voluntário autenticado.
 * @param {import('express').Request} req requisição autenticada do voluntário
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar o perfil
 */
export async function getOwn(req, res) {
  const data = await volunteerService.getOwnVolunteer(req.user.volunteerId);
  res.locals.logMessage = 'Perfil do voluntário consultado.';
  res.json({ data });
}

/**
 * Cadastra um novo voluntário.
 * @param {import('express').Request} req requisição HTTP com dados do voluntário em body
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar o voluntário criado
 */
export async function create(req, res) {
  const data = await volunteerService.createVolunteer(req.body);
  res.locals.logMessage = 'Voluntário cadastrado com sucesso.';
  res.status(201).json({ data });
}

/**
 * Atualiza um voluntário existente.
 * @param {import('express').Request} req requisição HTTP com ID em params e campos em body
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar o voluntário atualizado
 */
export async function update(req, res) {
  const data = await volunteerService.updateVolunteer(req.params.id, req.body);
  res.locals.logMessage = 'Dados do voluntário atualizados.';
  res.json({ data });
}

/**
 * Atualiza o próprio perfil do voluntário autenticado.
 * @param {import('express').Request} req requisição autenticada com os dados do perfil
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após enviar o perfil atualizado
 */
export async function updateOwn(req, res) {
  const data = await volunteerService.updateOwnVolunteer(req.user.volunteerId, req.body);
  res.locals.logMessage = 'Perfil do voluntário atualizado.';
  res.json({ data });
}

/**
 * Exclui um voluntário.
 * @param {import('express').Request} req requisição HTTP com o ID em params
 * @param {import('express').Response} res resposta HTTP
 * @returns {Promise<void>} resolve após concluir a exclusão
 */
export async function remove(req, res) {
  await volunteerService.deleteVolunteer(req.params.id);
  res.locals.logMessage = 'Cadastro do voluntário removido.';
  res.status(204).send();
}
