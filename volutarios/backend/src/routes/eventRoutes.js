import { Router } from 'express';
import * as controller from '../controllers/eventController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { logAction } from '../middleware/logAction.js';
import { validate, validateId } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createEventSchema, eventQuerySchema, updateEventSchema } from '../validators/eventSchemas.js';

const router = Router();

router.get(
  '/',
  logAction('consultar a lista de eventos'),
  authenticate,
  validate(eventQuerySchema, 'query'),
  asyncHandler(controller.list),
);
router.get(
  '/:id/volunteers',
  logAction('consultar as inscrições do evento'),
  authenticate,
  requireRole('admin', 'user'),
  validateId,
  asyncHandler(controller.listVolunteers),
);
router.post(
  '/:id/register',
  logAction('realizar a inscrição do voluntário no evento'),
  authenticate,
  requireRole('volunteer'),
  validateId,
  asyncHandler(controller.registerSelf),
);
router.delete(
  '/:id/register',
  logAction('cancelar a inscrição do voluntário no evento'),
  authenticate,
  requireRole('volunteer'),
  validateId,
  asyncHandler(controller.unregisterSelf),
);
router.post(
  '/:id/volunteers/:volunteerId',
  logAction('inscrever voluntário no evento pelo administrador'),
  authenticate,
  requireRole('admin'),
  validateId,
  asyncHandler(controller.registerVolunteer),
);
router.delete(
  '/:id/volunteers/:volunteerId',
  logAction('remover a inscrição do voluntário pelo administrador'),
  authenticate,
  requireRole('admin'),
  validateId,
  asyncHandler(controller.unregisterVolunteer),
);
router.get(
  '/:id',
  logAction('consultar os detalhes do evento'),
  authenticate,
  validateId,
  asyncHandler(controller.getById),
);
router.post(
  '/',
  logAction('criar o evento'),
  authenticate,
  requireRole('admin'),
  validate(createEventSchema),
  asyncHandler(controller.create),
);
router.put(
  '/:id',
  logAction('atualizar o evento'),
  authenticate,
  requireRole('admin'),
  validateId,
  validate(updateEventSchema),
  asyncHandler(controller.update),
);
router.delete(
  '/:id',
  logAction('remover o evento'),
  authenticate,
  requireRole('admin'),
  validateId,
  asyncHandler(controller.remove),
);

export default router;
