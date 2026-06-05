import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatApprovalRequests } from '../lib/agent-run.js';

test('formatApprovalRequests parses tool arguments', () => {
  const interruptions = [
    {
      name: 'send_email',
      arguments: JSON.stringify({
        to: 'dad@example.com',
        subject: 'Summary',
        text: 'Hello',
      }),
    },
  ];

  const formatted = formatApprovalRequests(interruptions);

  assert.equal(formatted.length, 1);
  assert.equal(formatted[0].tool, 'send_email');
  assert.deepEqual(formatted[0].arguments, {
    to: 'dad@example.com',
    subject: 'Summary',
    text: 'Hello',
  });
});
