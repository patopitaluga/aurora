import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSharedTools } from '../lib/shared-tools.js';

test('getSharedTools always includes remember', () => {
  const tools = getSharedTools();
  assert.ok(tools.some((tool) => tool.name === 'remember'));
});
