import { getTasksByPriority } from '../services/task.service.js';

export function createGetTasksController({ getTasks = getTasksByPriority } = {}) {
  return async function getTasksController(req, res, next) {
    try {
      const { projectId } = req.validated.query;

      const userId = req.user.id;

      const tasks = await getTasks(projectId, userId);

      res.status(200).json({
        success: true,
        data: { tasks }
      });
    } catch (error) {
      next(error);
    }
  };
}
