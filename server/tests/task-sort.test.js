
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortTasksByPriority } from '../src/utils/task-sort.js';

test('sorts tasks by HIGH, MEDIUM, LOW priority', () => {
  const tasks = [
    { id: '3', priority: 'LOW', createdAt: '2026-12-10' },
    { id: '2', priority: 'MEDIUM', createdAt: '2026-12-10' },
    { id: '1', priority: 'HIGH', createdAt: '2026-12-10' }
  ];

  const result = sortTasksByPriority(tasks);

  assert.deepEqual(
    result.map(task => task.priority),
    ['HIGH', 'MEDIUM', 'LOW']
  );
});

test('sorts equal-priority tasks by oldest creation date first', () => {
  const tasks = [
    { id: '2', priority: 'HIGH', createdAt: '2026-12-10' },
    { id: '1', priority: 'HIGH', createdAt: '2026-12-08' }
  ];

  const result = sortTasksByPriority(tasks);

  assert.deepEqual(
    result.map(task => task.id),
    ['1', '2']
  );
});

test('uses task ID when priority and creation date are equal', () => {
  const tasks = [
    { id: 'b', priority: 'HIGH', createdAt: '2026-12-10' },
    { id: 'a', priority: 'HIGH', createdAt: '2026-12-10' }
  ];

  const result = sortTasksByPriority(tasks);

  assert.deepEqual(
    result.map(task => task.id),
    ['a', 'b']
  );
});


test('returns an empty array when there are no tasks', () => {
  const result = sortTasksByPriority([]);

  assert.deepEqual(result, []);
});

test('does not modify the original task array', () => {
  const tasks = [
    { id: '2', priority: 'LOW', createdAt: '2026-12-10' },
    { id: '1', priority: 'HIGH', createdAt: '2026-12-09' }
  ];

  const originalTasks = [...tasks];

  sortTasksByPriority(tasks);

  assert.deepEqual(tasks, originalTasks);
});
