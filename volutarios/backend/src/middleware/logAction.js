/**
 * Associa uma descrição da ação à requisição para que erros nas etapas
 * de autenticação, validação ou execução sejam registrados com contexto.
 * @param {string} action descrição curta da ação em infinitivo
 * @returns {import('express').RequestHandler} middleware que registra a ação
 */
export function logAction(action) {
  return (_req, res, next) => {
    res.locals.logAction = action;
    next();
  };
}
