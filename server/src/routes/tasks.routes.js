
import { Router } from 'express';
import { getTasks } from '../controllers/task.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getTasksQuerySchema } from '../validators/task.validator.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(getTasksQuerySchema),
  getTasks
);

export default router;
