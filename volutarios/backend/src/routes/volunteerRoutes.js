import { Router } from 'express';
import * as controller from '../controllers/volunteerController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { logAction } from '../middleware/logAction.js';
import { validate, validateId } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createVolunteerSchema,
  updateOwnVolunteerSchema,
  updateVolunteerSchema,
  volunteerQuerySchema,
} from '../validators/volunteerSchemas.js';

const router = Router();

router.get(
  '/',
  logAction('consultar a lista de voluntários'),
  authenticate,
  requireRole('admin', 'user'),
  validate(volunteerQuerySchema, 'query'),
  asyncHandler(controller.list),
);
router.get(
  '/me',
  logAction('consultar o próprio perfil do voluntário'),
  authenticate,
  requireRole('volunteer'),
  asyncHandler(controller.getOwn),
);
router.get(
  '/:id',
  logAction('consultar os dados do voluntário'),
  authenticate,
  requireRole('admin', 'user'),
  validateId,
  asyncHandler(controller.getById),
);
router.post(
  '/',
  logAction('cadastrar o voluntário'),
  authenticate,
  requireRole('admin'),
  validate(createVolunteerSchema),
  asyncHandler(controller.create),
);
router.put(
  '/me',
  logAction('atualizar o próprio perfil do voluntário'),
  authenticate,
  requireRole('volunteer'),
  validate(updateOwnVolunteerSchema),
  asyncHandler(controller.updateOwn),
);
router.put(
  '/:id',
  logAction('atualizar os dados do voluntário'),
  authenticate,
  requireRole('admin'),
  validateId,
  validate(updateVolunteerSchema),
  asyncHandler(controller.update),
);
router.delete(
  '/:id',
  logAction('remover o cadastro do voluntário'),
  authenticate,
  requireRole('admin'),
  validateId,
  asyncHandler(controller.remove),
);

export default router;
