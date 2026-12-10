import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import { createTasksRouter } from '../src/routes/tasks.routes.js';
import { createRequireAuth } from '../src/middleware/require-auth.js';
import { errorHandler } from '../src/middleware/error-handler.js';
import app from '../src/app.js';

const secret = 'test-only-secret-with-enough-entropy-123456';
const activeId = '9b4e3cf7-9b31-4b0b-965c-336834a21b26';
const projectId = 'c3258e21-ec6e-4569-95d8-123c989d739c';
const otherProjectId = 'e3405b0e-2af4-468d-8e37-0f8a85fd010e';

function token(userId) {
  return jwt.sign({}, secret, { algorithm: 'HS256', subject: userId, expiresIn: '5m' });
}

async function withServer({ users, memberships = new Map([[activeId, [projectId]]]), tasks = [] }, run) {
  const db = {
    user: { findUnique: async ({ where }) => users.get(where.id) ?? null },
    task: {
      findMany: async (query) => {
        const userId = query.where.project.organization.memberships.some.userId;
        const allowedProjects = memberships.get(userId) ?? [];
        return allowedProjects.includes(query.where.projectId) ? tasks : [];
      }
    }
  };
  const app = express();
  app.use('/api/v1/tasks', createTasksRouter({
    db,
    authenticate: createRequireAuth({ db, getSecret: () => secret })
  }));
  app.use(errorHandler);
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/tasks`;
  try {
    await run(baseUrl);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

function activeUser(id = activeId) {
  return { id, name: 'Ada', email: 'ada@example.test', isActive: true };
}

test('GET /api/v1/tasks rejects requests without a token', async () => {
  await withServer({ users: new Map() }, async (url) => {
    const response = await fetch(`${url}?projectId=${projectId}`);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'UNAUTHENTICATED');
  });
});

test('GET /api/v1/tasks rejects a deactivated user', async () => {
  const userId = '204af824-8293-471c-b21b-94655511d0a8';
  await withServer({ users: new Map([[userId, { ...activeUser(userId), isActive: false }]]) }, async (url) => {
    const response = await fetch(`${url}?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${token(userId)}` }
    });
    assert.equal(response.status, 401);
    assert.match((await response.json()).message, /deactivated/i);
  });
});

test('GET /api/v1/tasks rejects a token for a missing user', async () => {
  const responseUserId = '7dc69c56-bcb5-47fb-9f15-541d70fc8be2';
  await withServer({ users: new Map() }, async (url) => {
    const response = await fetch(`${url}?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${token(responseUserId)}` }
    });
    assert.equal(response.status, 401);
  });
});

test('GET /api/v1/tasks validates projectId as a UUID using shared validation', async () => {
  await withServer({ users: new Map([[activeId, activeUser()]]) }, async (url) => {
    const response = await fetch(`${url}?projectId=bad`, {
      headers: { Authorization: `Bearer ${token(activeId)}` }
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.equal(body.errors[0].field, 'query.projectId');
  });
});

test('GET /api/v1/tasks never returns tasks from another organization', async () => {
  const foreignTask = { id: 'foreign-task', priority: 'HIGH' };
  await withServer({
    users: new Map([[activeId, activeUser()]]),
    memberships: new Map([[activeId, [projectId]]]),
    tasks: [foreignTask]
  }, async (url) => {
    const response = await fetch(`${url}?projectId=${otherProjectId}`, {
      headers: { Authorization: `Bearer ${token(activeId)}` }
    });
    const body = await response.json();
    assert.deepEqual(body.data.tasks, []);
    assert.equal(JSON.stringify(body).includes(foreignTask.id), false);
  });
});

test('GET /api/v1/tasks returns tasks for valid project membership in priority order', async () => {
  const tasks = [
    { id: 'low', priority: 'LOW', createdAt: '2026-12-10T00:00:00.000Z' },
    { id: 'medium', priority: 'MEDIUM', createdAt: '2026-12-08T00:00:00.000Z' },
    { id: 'high-later', priority: 'HIGH', createdAt: '2026-12-09T00:00:00.000Z' },
    { id: 'high-first', priority: 'HIGH', createdAt: '2026-12-08T00:00:00.000Z' }
  ];
  await withServer({
    users: new Map([[activeId, activeUser()]]),
    tasks
  }, async (url) => {
    const response = await fetch(`${url}?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${token(activeId)}` }
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(body.data.tasks.map((task) => task.id), [
      'high-first', 'high-later', 'medium', 'low'
    ]);
  });
});

test('app mounts versioned tasks and preserves the health route', async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const taskResponse = await fetch(`${baseUrl}/api/v1/tasks?projectId=${projectId}`);
    assert.equal(taskResponse.status, 401);

    const versionedHealthResponse = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(versionedHealthResponse.status, 200);
    assert.equal((await versionedHealthResponse.json()).data.status, 'healthy');

    const legacyHealthResponse = await fetch(`${baseUrl}/api/health`);
    assert.equal(legacyHealthResponse.status, 200);
    assert.equal((await legacyHealthResponse.json()).data.status, 'healthy');

    const oldTaskResponse = await fetch(`${baseUrl}/api/tasks?projectId=${projectId}`);
    assert.equal(oldTaskResponse.status, 404);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
