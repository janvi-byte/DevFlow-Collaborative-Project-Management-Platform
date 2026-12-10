
import { Router } from 'express';
import { createGetTasksController } from '../controllers/task.controller.js';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';
import { getTasksQuerySchema } from '../validators/task.validator.js';
import { prisma } from '../config/database.js';
import { getTasksByPriority } from '../services/task.service.js';

export function createTasksRouter({ db = prisma, authenticate = requireAuth } = {}) {
  const router = Router();

  router.get(
    '/',
    authenticate,
    validateRequest({ query: getTasksQuerySchema }),
    createGetTasksController({ getTasks: (projectId, userId) => getTasksByPriority(projectId, userId, db) })
  );

  return router;
}

const router = createTasksRouter();
export default router;
