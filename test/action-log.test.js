import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatActionLine } from '../lib/action-log.js';

test('formatActionLine describes email and file actions', () => {
  assert.match(
    formatActionLine({
      type: 'email',
      phase: 'pending_approval',
      to: 'dad@example.com',
      subject: 'Hello',
    }),
    /Email ready for approval → dad@example.com/,
  );

  assert.match(
    formatActionLine({
      type: 'file',
      phase: 'modified',
      path: 'notes.txt',
      operation: 'write',
    }),
    /File modified → notes.txt/,
  );
});
