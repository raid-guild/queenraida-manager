import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { context, createServer, getServerPort } from '@devvit/web/server';
import { api } from './routes/api';
import { external } from './routes/external';
import { menu } from './routes/menu';
import { ALLOWED_SUBREDDIT, isAllowedSubreddit } from './security/policy';

const app = new Hono();

app.use('*', async (c, next) => {
  if (!isAllowedSubreddit(context.subredditName)) {
    return c.json(
      {
        status: 'error',
        message: `This app is restricted to r/${ALLOWED_SUBREDDIT}`,
      },
      403
    );
  }

  await next();
});

app.route('/api', api);
app.route('/external', external);
app.route('/internal/menu', menu);

app.onError((error, c) => {
  console.error('Unhandled server error', error);
  return c.json(
    { status: 'error', message: 'The request could not be completed' },
    500
  );
});

serve({
  fetch: app.fetch,
  createServer,
  port: getServerPort(),
});
