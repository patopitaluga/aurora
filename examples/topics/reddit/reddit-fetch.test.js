import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRedditPostId, fetchRedditComments } from '../reddit-fetch.js';

test('parseRedditPostId extracts the post id from a Reddit URL', () => {
  assert.equal(
    parseRedditPostId(
      'https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/',
    ),
    't3_1tkxndl',
  );
});

test(
  'fetchRedditComments returns comment bodies for a thread',
  { timeout: 30_000 },
  async () => {
    const comments = await fetchRedditComments(
      'https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/',
    );

    assert.ok(comments.length > 0, 'expected at least one comment');
    assert.ok(comments[0].body.length > 0, 'expected non-empty comment body');
  },
);
