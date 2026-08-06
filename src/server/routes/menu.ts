import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { createOrGetDashboard } from '../core/dashboard';

export const menu = new Hono();

menu.post('/dashboard-create', async (c) => {
  try {
    const dashboard = await createOrGetDashboard();
    return c.json<UiResponse>({
      navigateTo: `https://www.reddit.com/r/Veydrift/comments/${dashboard.postId.slice(3)}`,
      showToast: dashboard.created
        ? 'Queen Raida Manager dashboard created'
        : 'Opening the existing Queen Raida Manager dashboard',
    });
  } catch (error) {
    console.error('Dashboard creation failed', error);
    return c.json<UiResponse>(
      { showToast: 'Could not create the dashboard post' },
      500
    );
  }
});
