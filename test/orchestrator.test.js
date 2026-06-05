import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectTopic } from '../../../lib/orchestrator.js';

test('selectTopic routes general knowledge questions to the general topic', async () => {
  const topic = await selectTopic("What's the capital of France?", {
    topicId: undefined,
  });

  assert.equal(topic.id, 'general');
});
