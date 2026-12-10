import { getTasksByPriority } from '../services/task.service.js';

export async function getTasks(req, res, next) {
  try {
    const { projectId } = req.validatedQuery;

    // We'll obtain this from authenticated user information.
    const userId = req.user.id;

    const tasks = await getTasksByPriority(projectId, userId);

    res.status(200).json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    next(error);
  }
}