import { ALLOWED_SUBREDDIT } from './policy';

export type PostId = `t3_${string}`;
export type CommentId = `t1_${string}`;
export type ThingId = PostId | CommentId;
export type ModerationAction = 'approve' | 'remove';

export type CreatePostPayload = {
  requestId: string;
  subreddit: typeof ALLOWED_SUBREDDIT;
  title: string;
  body: string;
};

export type CreateCommentPayload = {
  requestId: string;
  subreddit: typeof ALLOWED_SUBREDDIT;
  targetId: ThingId;
  body: string;
};

export type ModeratePostPayload = {
  requestId: string;
  subreddit: typeof ALLOWED_SUBREDDIT;
  targetId: PostId;
  action: ModerationAction;
};

export type ModerateCommentPayload = {
  requestId: string;
  subreddit: typeof ALLOWED_SUBREDDIT;
  targetId: CommentId;
  action: ModerationAction;
};

type ValidationSuccess<T> = { ok: true; value: T };
type ValidationFailure = { ok: false; message: string };
export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;
const POST_ID_PATTERN = /^t3_[a-z0-9]+$/;
const COMMENT_ID_PATTERN = /^t1_[a-z0-9]+$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasOnlyKeys = (
  value: Record<string, unknown>,
  keys: readonly string[]
): boolean => {
  const actualKeys = Object.keys(value);
  return (
    actualKeys.length === keys.length &&
    actualKeys.every((key) => keys.includes(key))
  );
};

const isRequestId = (value: unknown): value is string =>
  typeof value === 'string' && REQUEST_ID_PATTERN.test(value);

const isTargetSubreddit = (
  value: unknown
): value is typeof ALLOWED_SUBREDDIT =>
  value === ALLOWED_SUBREDDIT;

const isTrimmedText = (
  value: unknown,
  minimum: number,
  maximum: number
): value is string =>
  typeof value === 'string' &&
  value === value.trim() &&
  value.length >= minimum &&
  value.length <= maximum;

const isPostId = (value: unknown): value is PostId =>
  typeof value === 'string' && POST_ID_PATTERN.test(value);

const isCommentId = (value: unknown): value is CommentId =>
  typeof value === 'string' && COMMENT_ID_PATTERN.test(value);

const isThingId = (value: unknown): value is ThingId =>
  isPostId(value) || isCommentId(value);

const isModerationAction = (value: unknown): value is ModerationAction =>
  value === 'approve' || value === 'remove';

const invalid = <T>(message: string): ValidationResult<T> => ({
  ok: false,
  message,
});

export const validateCreatePost = (
  input: unknown
): ValidationResult<CreatePostPayload> => {
  if (
    !isRecord(input) ||
    !hasOnlyKeys(input, ['requestId', 'subreddit', 'title', 'body'])
  ) {
    return invalid('Expected requestId, subreddit, title, and body only');
  }
  if (!isRequestId(input.requestId)) {
    return invalid('requestId must be 8-128 URL-safe characters');
  }
  if (!isTargetSubreddit(input.subreddit)) {
    return invalid(`subreddit must be ${ALLOWED_SUBREDDIT}`);
  }
  if (!isTrimmedText(input.title, 1, 300)) {
    return invalid('title must be trimmed and contain 1-300 characters');
  }
  if (!isTrimmedText(input.body, 1, 40_000)) {
    return invalid('body must be trimmed and contain 1-40000 characters');
  }

  return {
    ok: true,
    value: {
      requestId: input.requestId,
      subreddit: ALLOWED_SUBREDDIT,
      title: input.title,
      body: input.body,
    },
  };
};

export const validateCreateComment = (
  input: unknown
): ValidationResult<CreateCommentPayload> => {
  if (
    !isRecord(input) ||
    !hasOnlyKeys(input, ['requestId', 'subreddit', 'targetId', 'body'])
  ) {
    return invalid('Expected requestId, subreddit, targetId, and body only');
  }
  if (!isRequestId(input.requestId)) {
    return invalid('requestId must be 8-128 URL-safe characters');
  }
  if (!isTargetSubreddit(input.subreddit)) {
    return invalid(`subreddit must be ${ALLOWED_SUBREDDIT}`);
  }
  if (!isThingId(input.targetId)) {
    return invalid('targetId must be a valid t1_ comment or t3_ post ID');
  }
  if (!isTrimmedText(input.body, 1, 10_000)) {
    return invalid('body must be trimmed and contain 1-10000 characters');
  }

  return {
    ok: true,
    value: {
      requestId: input.requestId,
      subreddit: ALLOWED_SUBREDDIT,
      targetId: input.targetId,
      body: input.body,
    },
  };
};

const validateModerationBase = (
  input: unknown
): ValidationResult<{
  requestId: string;
  targetId: unknown;
  action: ModerationAction;
}> => {
  if (
    !isRecord(input) ||
    !hasOnlyKeys(input, ['requestId', 'subreddit', 'targetId', 'action'])
  ) {
    return invalid('Expected requestId, subreddit, targetId, and action only');
  }
  if (!isRequestId(input.requestId)) {
    return invalid('requestId must be 8-128 URL-safe characters');
  }
  if (!isTargetSubreddit(input.subreddit)) {
    return invalid(`subreddit must be ${ALLOWED_SUBREDDIT}`);
  }
  if (!isModerationAction(input.action)) {
    return invalid('action must be approve or remove');
  }

  return {
    ok: true,
    value: {
      requestId: input.requestId,
      targetId: input.targetId,
      action: input.action,
    },
  };
};

export const validateModeratePost = (
  input: unknown
): ValidationResult<ModeratePostPayload> => {
  const result = validateModerationBase(input);
  if (!result.ok) return result;
  if (!isPostId(result.value.targetId)) {
    return invalid('targetId must be a valid t3_ post ID');
  }

  return {
    ok: true,
    value: {
      requestId: result.value.requestId,
      subreddit: ALLOWED_SUBREDDIT,
      targetId: result.value.targetId,
      action: result.value.action,
    },
  };
};

export const validateModerateComment = (
  input: unknown
): ValidationResult<ModerateCommentPayload> => {
  const result = validateModerationBase(input);
  if (!result.ok) return result;
  if (!isCommentId(result.value.targetId)) {
    return invalid('targetId must be a valid t1_ comment ID');
  }

  return {
    ok: true,
    value: {
      requestId: result.value.requestId,
      subreddit: ALLOWED_SUBREDDIT,
      targetId: result.value.targetId,
      action: result.value.action,
    },
  };
};
