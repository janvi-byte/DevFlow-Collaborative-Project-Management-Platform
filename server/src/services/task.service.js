
import { prisma } from '../config/database.js';
import { sortTasksByPriority } from '../utils/task-sort.js';

export async function getTasksByPriority(projectId, userId, db = prisma) {
  // Fetch tasks only from projects belonging to an
  // organization where the logged-in user is a member.
  const tasks = await db.task.findMany({
    where: {
      projectId,
      project: {
        organization: {
          memberships: {
            some: {
              userId
            }
          }
        }
      }
    },
    orderBy: [
      { createdAt: 'asc' },
      { id: 'asc' }
    ]
  });

  // Apply priority sorting to the fetched tasks.
  return sortTasksByPriority(tasks);
}
