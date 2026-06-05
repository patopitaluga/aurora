import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipesTopic } from '../index.js';

test('recipes topic matches cooking questions', () => {
  assert.ok(
    recipesTopic.matchQuery('Give me a recipe for chocolate chip cookies') >= 0.5,
  );
});

test('recipes topic declares skills and an empty MCP list by default', () => {
  assert.ok(recipesTopic.skills.length > 0);
  assert.deepEqual(recipesTopic.mcp, []);
});
