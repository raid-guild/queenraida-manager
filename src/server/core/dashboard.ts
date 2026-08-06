import { redis, reddit } from '@devvit/web/server';
import { ALLOWED_SUBREDDIT } from '../security/policy';

type PostId = `t3_${string}`;

type DashboardResult = {
  postId: PostId;
  created: boolean;
};

const DASHBOARD_KEY = 'dashboard:post-id';
const CREATION_LOCK = 'creating';
const LOCK_DURATION_MS = 10 * 60 * 1000;

const isPostId = (value: string): value is PostId =>
  /^t3_[a-z0-9]+$/.test(value);

export const createOrGetDashboard = async (): Promise<DashboardResult> => {
  const existing = await redis.get(DASHBOARD_KEY);
  if (existing && isPostId(existing)) {
    return { postId: existing, created: false };
  }

  const lockResult = await redis.set(DASHBOARD_KEY, CREATION_LOCK, {
    nx: true,
    expiration: new Date(Date.now() + LOCK_DURATION_MS),
  });
  if (lockResult !== 'OK') {
    const current = await redis.get(DASHBOARD_KEY);
    if (current && isPostId(current)) {
      return { postId: current, created: false };
    }
    throw new Error('Dashboard creation is already in progress');
  }

  try {
    const post = await reddit.submitCustomPost({
      subredditName: ALLOWED_SUBREDDIT,
      title: 'Queen Raida Manager',
      entry: 'default',
      runAs: 'APP',
      textFallback: {
        text: 'Queen Raida Manager agent gateway status dashboard.',
      },
      postData: { type: 'queenraida-manager-dashboard' },
    });
    await redis.set(DASHBOARD_KEY, post.id);
    return { postId: post.id, created: true };
  } catch (error) {
    await redis.del(DASHBOARD_KEY);
    throw error;
  }
};
