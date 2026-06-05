import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  extractRedditQuestion,
  extractRedditUrl,
  redditTopic,
} from '../index.js';

const REDDIT_URL =
  'https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/';

test('extractRedditUrl finds a Reddit post URL in free-form text', () => {
  assert.equal(
    extractRedditUrl(`Summarize ${REDDIT_URL} please`),
    REDDIT_URL,
  );
});

test('extractRedditQuestion removes the URL and keeps the question', () => {
  assert.equal(
    extractRedditQuestion(`What songs are mentioned? ${REDDIT_URL}`, REDDIT_URL),
    'What songs are mentioned?',
  );
});

test('reddit topic matches Reddit URLs', () => {
  assert.equal(redditTopic.matchQuery(`What are people saying? ${REDDIT_URL}`), 1);
});

test('reddit topic declares an empty MCP list by default', () => {
  assert.deepEqual(redditTopic.mcp, []);
});
