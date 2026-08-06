import { Hono } from 'hono';
import { reddit } from '@devvit/web/server';
import {
  claimOperation,
  completeOperation,
  releaseOperation,
} from '../security/idempotency';
import {
  type ModerationAction,
  type PostId,
  type ThingId,
  validateCreateComment,
  validateCreatePost,
  validateModerateComment,
  validateModeratePost,
} from '../security/external-payloads';
import { ALLOWED_SUBREDDIT, isAllowedSubreddit } from '../security/policy';

type ErrorResponse = {
  status: 'error';
  message: string;
};

type SuccessResponse = {
  status: 'ok';
  id: string;
  permalink?: string;
  action?: ModerationAction;
};

export const external = new Hono();

const isPostId = (targetId: ThingId): targetId is PostId =>
  targetId.startsWith('t3_');

const readJson = async (request: Request): Promise<unknown> => {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLocaleLowerCase().startsWith('application/json')) {
    throw new Error('Content-Type must be application/json');
  }
  return await request.json();
};

const targetBelongsToAllowedSubreddit = async (
  targetId: ThingId
): Promise<boolean> => {
  const target = isPostId(targetId)
    ? await reddit.getPostById(targetId)
    : await reddit.getCommentById(targetId);
  return isAllowedSubreddit(target.subredditName);
};

const applyModerationAction = async (
  target: { approve: () => Promise<void>; remove: () => Promise<void> },
  action: ModerationAction
): Promise<void> => {
  if (action === 'approve') {
    await target.approve();
  } else {
    await target.remove();
  }
};

external.post('/post', async (c) => {
  let input: unknown;
  try {
    input = await readJson(c.req.raw);
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A valid JSON request body is required' },
      400
    );
  }

  const validation = validateCreatePost(input);
  if (!validation.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: validation.message },
      400
    );
  }

  const payload = validation.value;
  const claim = await claimOperation(
    payload.requestId,
    `post\n${payload.title}\n${payload.body}`
  );
  if (!claim.ok) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          claim.reason === 'requestId'
            ? 'requestId has already been used'
            : 'An identical post has already been submitted',
      },
      409
    );
  }

  let post;
  try {
    post = await reddit.submitPost({
      subredditName: ALLOWED_SUBREDDIT,
      title: payload.title,
      text: payload.body,
      runAs: 'APP',
    });
  } catch (error) {
    await releaseOperation(claim);
    console.error('External post creation failed', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Post creation failed' },
      502
    );
  }

  try {
    await completeOperation(claim, post.id);
  } catch (error) {
    console.error('Post created but deduplication finalization failed', error);
  }
  return c.json<SuccessResponse>(
    { status: 'ok', id: post.id, permalink: post.permalink },
    201
  );
});

external.post('/comment', async (c) => {
  let input: unknown;
  try {
    input = await readJson(c.req.raw);
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A valid JSON request body is required' },
      400
    );
  }

  const validation = validateCreateComment(input);
  if (!validation.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: validation.message },
      400
    );
  }

  const payload = validation.value;
  if (!(await targetBelongsToAllowedSubreddit(payload.targetId))) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'targetId must belong to r/Veydrift' },
      403
    );
  }

  const claim = await claimOperation(
    payload.requestId,
    `comment\n${payload.targetId}\n${payload.body}`
  );
  if (!claim.ok) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message:
          claim.reason === 'requestId'
            ? 'requestId has already been used'
            : 'An identical comment has already been submitted',
      },
      409
    );
  }

  let comment;
  try {
    comment = await reddit.submitComment({
      id: payload.targetId,
      text: payload.body,
      runAs: 'APP',
    });
  } catch (error) {
    await releaseOperation(claim);
    console.error('External comment creation failed', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Comment creation failed' },
      502
    );
  }

  try {
    await completeOperation(claim, comment.id);
  } catch (error) {
    console.error('Comment created but deduplication finalization failed', error);
  }
  return c.json<SuccessResponse>(
    { status: 'ok', id: comment.id, permalink: comment.permalink },
    201
  );
});

external.post('/moderate/post', async (c) => {
  let input: unknown;
  try {
    input = await readJson(c.req.raw);
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A valid JSON request body is required' },
      400
    );
  }

  const validation = validateModeratePost(input);
  if (!validation.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: validation.message },
      400
    );
  }

  const payload = validation.value;
  const post = await reddit.getPostById(payload.targetId);
  if (!isAllowedSubreddit(post.subredditName)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'targetId must belong to r/Veydrift' },
      403
    );
  }

  const claim = await claimOperation(
    payload.requestId,
    `moderate-post\n${payload.targetId}\n${payload.action}`
  );
  if (!claim.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Moderation operation is a duplicate' },
      409
    );
  }

  try {
    await applyModerationAction(post, payload.action);
  } catch (error) {
    await releaseOperation(claim);
    console.error('External post moderation failed', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Post moderation failed' },
      502
    );
  }

  try {
    await completeOperation(claim, payload.targetId);
  } catch (error) {
    console.error(
      'Post moderated but deduplication finalization failed',
      error
    );
  }
  return c.json<SuccessResponse>({
    status: 'ok',
    id: payload.targetId,
    action: payload.action,
  });
});

external.post('/moderate/comment', async (c) => {
  let input: unknown;
  try {
    input = await readJson(c.req.raw);
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A valid JSON request body is required' },
      400
    );
  }

  const validation = validateModerateComment(input);
  if (!validation.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: validation.message },
      400
    );
  }

  const payload = validation.value;
  const comment = await reddit.getCommentById(payload.targetId);
  if (!isAllowedSubreddit(comment.subredditName)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'targetId must belong to r/Veydrift' },
      403
    );
  }

  const claim = await claimOperation(
    payload.requestId,
    `moderate-comment\n${payload.targetId}\n${payload.action}`
  );
  if (!claim.ok) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Moderation operation is a duplicate' },
      409
    );
  }

  try {
    await applyModerationAction(comment, payload.action);
  } catch (error) {
    await releaseOperation(claim);
    console.error('External comment moderation failed', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Comment moderation failed' },
      502
    );
  }

  try {
    await completeOperation(claim, payload.targetId);
  } catch (error) {
    console.error(
      'Comment moderated but deduplication finalization failed',
      error
    );
  }
  return c.json<SuccessResponse>({
    status: 'ok',
    id: payload.targetId,
    action: payload.action,
  });
});
