import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isQuoteInComment,
  validateSongMentions,
} from '../song-validation.js';

test('isQuoteInComment matches exact substrings', () => {
  assert.equal(
    isQuoteInComment('Metal Church - Psycho', 'Try Metal Church - Psycho, great track'),
    true,
  );
  assert.equal(
    isQuoteInComment('Not in comment', 'Something else entirely'),
    false,
  );
});

test('validateSongMentions rejects entries without a matching quote', () => {
  const comments = [{ body: 'Metal Church - Psycho' }];
  const { valid, rejected } = validateSongMentions(
    [
      {
        artist: 'Metal Church',
        song: 'Psycho',
        commentIndex: 1,
        quote: 'Metal Church - Psycho',
      },
      {
        artist: 'Fake Band',
        song: 'Fake Song',
        commentIndex: 1,
        quote: 'not in the comment',
      },
    ],
    comments,
  );

  assert.equal(valid.length, 1);
  assert.equal(rejected.length, 1);
});
