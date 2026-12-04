import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { createServer, getServerPort } from '@devvit/web/server';
import apiRouter from './routes/api.ts';
import menuRouter from './routes/menu.ts';
import triggersRouter from './routes/triggers.ts';
import schedulerRouter from './routes/scheduler.ts';

const app = new Hono();
app.route('/api', apiRouter);
app.route('/internal/menu', menuRouter);
app.route('/internal/triggers', triggersRouter);
app.route('/internal/scheduler', schedulerRouter);

// Devvit only routes requests to a server that is listening; exporting the app is not enough.
serve({ fetch: app.fetch, createServer, port: getServerPort() });
