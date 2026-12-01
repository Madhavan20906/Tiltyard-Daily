import { Hono } from 'hono';
import apiRouter from './routes/api.ts';
import menuRouter from './routes/menu.ts';
import triggersRouter from './routes/triggers.ts';
import schedulerRouter from './routes/scheduler.ts';

const app = new Hono();
app.route('/api', apiRouter);
app.route('/internal/menu', menuRouter);
app.route('/internal/triggers', triggersRouter);
app.route('/internal/scheduler', schedulerRouter);

export default app;
