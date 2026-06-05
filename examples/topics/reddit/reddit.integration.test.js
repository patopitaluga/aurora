import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listSongsFromRedditPost } from '../reddit-agent.js';

const REDDIT_URL =
  'https://www.reddit.com/r/MetalForTheMasses/comments/1tkxndl/thrashy_songs_from_nonthrash_bands/';

test(
  'lists songs mentioned in a Reddit thread',
  { timeout: 180_000 },
  async () => {
    assert.ok(
      process.env.OPENAI_API_KEY,
      'OPENAI_API_KEY is required. Set it in .env before running tests.',
    );

    const { songs, rejected, raw } = await listSongsFromRedditPost(REDDIT_URL);

    console.log('\n--- agent result ---');
    console.log(JSON.stringify({ songs, rejectedCount: rejected.length }, null, 2));
    if (rejected.length > 0) {
      console.log('rejected (likely hallucinations):');
      console.log(JSON.stringify(rejected, null, 2));
    }
    console.log(`raw model output: ${raw.length}, validated: ${songs.length}`);
    console.log('--- end result ---\n');

    assert.ok(songs.length >= 3, `expected at least 3 validated songs, got ${songs.length}`);
    assert.ok(
      songs.every(
        (song) =>
          song.artist &&
          song.song &&
          song.commentIndex > 0 &&
          song.quote.length > 0,
      ),
      'each song should include artist, song, commentIndex, and quote',
    );

    assert.ok(
      songs.some((song) =>
        /metal church/i.test(song.artist) && /psycho/i.test(song.song),
      ),
      'expected Metal Church - Psycho from the thread',
    );
  },
);
