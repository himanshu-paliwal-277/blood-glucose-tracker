import { Router } from 'express';
import {
  getReading,
  getReadings,
  postReading,
  putReading,
  removeReading,
} from '../controllers/reading.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', getReadings);
router.post('/', postReading);
router.get('/:id', getReading);
router.put('/:id', putReading);
router.delete('/:id', removeReading);

export default router;
