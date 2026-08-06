import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  validateCreateComment,
  validateCreatePost,
  validateModerateComment,
  validateModeratePost,
} from './external-payloads';

void describe('external payload validation', () => {
  void it('accepts a valid r/Veydrift text post', () => {
    const result = validateCreatePost({
      requestId: 'prism-post-0001',
      subreddit: 'Veydrift',
      title: 'Weekly update',
      body: 'A valid post body.',
    });

    assert.equal(result.ok, true);
  });

  void it('rejects another subreddit and unexpected post fields', () => {
    const wrongSubreddit = validateCreatePost({
      requestId: 'prism-post-0002',
      subreddit: 'elsewhere',
      title: 'Title',
      body: 'Body',
    });
    const linkPost = validateCreatePost({
      requestId: 'prism-post-0003',
      subreddit: 'Veydrift',
      title: 'Title',
      body: 'Body',
      url: 'https://example.com',
    });

    assert.equal(wrongSubreddit.ok, false);
    assert.equal(linkPost.ok, false);
  });

  void it('rejects malformed, blank, and untrimmed content', () => {
    const malformedRequestId = validateCreatePost({
      requestId: 'short',
      subreddit: 'Veydrift',
      title: 'Title',
      body: 'Body',
    });
    const blankComment = validateCreateComment({
      requestId: 'prism-comment-0001',
      subreddit: 'Veydrift',
      targetId: 't3_abc123',
      body: '   ',
    });

    assert.equal(malformedRequestId.ok, false);
    assert.equal(blankComment.ok, false);
  });

  void it('accepts comments only for post or comment thing IDs', () => {
    const postReply = validateCreateComment({
      requestId: 'prism-comment-0002',
      subreddit: 'Veydrift',
      targetId: 't3_abc123',
      body: 'Reply to a post.',
    });
    const commentReply = validateCreateComment({
      requestId: 'prism-comment-0003',
      subreddit: 'Veydrift',
      targetId: 't1_def456',
      body: 'Reply to a comment.',
    });
    const userTarget = validateCreateComment({
      requestId: 'prism-comment-0004',
      subreddit: 'Veydrift',
      targetId: 't2_user123',
      body: 'Not permitted.',
    });

    assert.equal(postReply.ok, true);
    assert.equal(commentReply.ok, true);
    assert.equal(userTarget.ok, false);
  });

  void it('allows only approve and remove on the matching target type', () => {
    const validPostAction = validateModeratePost({
      requestId: 'prism-moderate-0001',
      subreddit: 'Veydrift',
      targetId: 't3_abc123',
      action: 'remove',
    });
    const wrongTargetType = validateModerateComment({
      requestId: 'prism-moderate-0002',
      subreddit: 'Veydrift',
      targetId: 't3_abc123',
      action: 'approve',
    });
    const forbiddenAction = validateModeratePost({
      requestId: 'prism-moderate-0003',
      subreddit: 'Veydrift',
      targetId: 't3_abc123',
      action: 'lock',
    });

    assert.equal(validPostAction.ok, true);
    assert.equal(wrongTargetType.ok, false);
    assert.equal(forbiddenAction.ok, false);
  });
});
