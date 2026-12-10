
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTasksByPriority } from '../src/services/task.service.js';

test('queries only tasks from projects accessible to the user', async () => {
  const tasks = [
    {
      id: '2',
      priority: 'LOW',
      createdAt: new Date('2026-12-10')
    },
    {
      id: '1',
      priority: 'HIGH',
      createdAt: new Date('2026-12-09')
    }
  ];

  let receivedQuery;

  const fakeDb = {
    task: {
      findMany: async (query) => {
        receivedQuery = query;
        return tasks;
      }
    }
  };

  const result = await getTasksByPriority(
    'project-123',
    'user-456',
    fakeDb
  );

  assert.equal(receivedQuery.where.projectId, 'project-123');

  assert.deepEqual(
    receivedQuery.where.project.organization.memberships.some,
    { userId: 'user-456' }
  );

  assert.deepEqual(receivedQuery.orderBy, [
    { createdAt: 'asc' },
    { id: 'asc' }
  ]);

  assert.deepEqual(
    result.map(task => task.priority),
    ['HIGH', 'LOW']
  );
});


test('returns no tasks when the user is not a member of the organization', async () => {
  const fakeDb = {
    task: {
      findMany: async (query) => {
        assert.deepEqual(
          query.where.project.organization.memberships.some,
          { userId: 'user-outsider' }
        );

        // Simulate Prisma finding no accessible tasks.
        return [];
      }
    }
  };

  const result = await getTasksByPriority(
    'project-123',
    'user-outsider',
    fakeDb
  );

  assert.deepEqual(result, []);
});
