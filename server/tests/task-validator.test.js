
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTasksQuerySchema } from '../src/validators/task.validator.js';

test('accepts a valid UUID project ID', () => {
  const result = getTasksQuerySchema.safeParse({
    projectId: '550e8400-e29b-41d4-a716-446655440000'
  });

  assert.equal(result.success, true);
});

test('rejects an invalid project ID', () => {
  const result = getTasksQuerySchema.safeParse({
    projectId: 'invalid-id'
  });

  assert.equal(result.success, false);
});

test('rejects a missing project ID', () => {
  const result = getTasksQuerySchema.safeParse({});

  assert.equal(result.success, false);
});
