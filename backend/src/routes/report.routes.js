import { Router } from 'express';
import { getReport } from '../controllers/report.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/daily', getReport('daily'));
router.get('/month-to-date', getReport('month-to-date'));
router.get('/monthly', getReport('monthly'));

export default router;
