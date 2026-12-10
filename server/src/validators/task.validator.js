
import { z } from 'zod';

export const getTasksQuerySchema = z.object({
  projectId: z.string().uuid('Invalid project ID')
});
