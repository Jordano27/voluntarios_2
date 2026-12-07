import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { logAction } from '../middleware/logAction.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.get(
  '/',
  logAction('consultar os indicadores do painel'),
  authenticate,
  requireRole('admin', 'user'),
  asyncHandler(getDashboard),
);

export default router;
