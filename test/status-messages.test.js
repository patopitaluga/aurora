import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import {
  displayPath,
  formatReadingFile,
  formatUsingMcp,
} from '../lib/status-messages.js';

test('displayPath prefers a path relative to cwd', () => {
  const abs = resolve(cwd(), 'lib/memory.js');
  assert.equal(displayPath(abs), 'lib/memory.js');
});

test('formatReadingFile and formatUsingMcp match CLI status style', () => {
  const abs = resolve(cwd(), 'lib/topics/private/memory/memory.md');
  assert.equal(formatReadingFile(abs), 'Reading lib/topics/private/memory/memory.md 📄');
  assert.equal(formatUsingMcp('recipe-db'), 'Using MCP recipe-db 🔌');
});
