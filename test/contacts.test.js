import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  parseContactsMarkdown,
  resetContactsCache,
  resolveRecipient,
} from '../lib/contacts.js';

const TEST_MEMORY_PATH = fileURLToPath(
  new URL('./fixtures/memory-for-test.md', import.meta.url),
);

const SAMPLE = `
## Contacts

- me: you@example.com
- dad: dad@example.com
- juan: juan@example.com
`;

test('parseContactsMarkdown reads the Contacts section', () => {
  const contacts = parseContactsMarkdown(SAMPLE);

  assert.equal(contacts.me, 'you@example.com');
  assert.equal(contacts.dad, 'dad@example.com');
  assert.equal(contacts.juan, 'juan@example.com');
});

test('resolveRecipient maps contact names and passes through emails', async () => {
  resetContactsCache();

  const originalPath = process.env.MEMORY_PATH;
  process.env.MEMORY_PATH = TEST_MEMORY_PATH;

  try {
    assert.equal(await resolveRecipient('me'), 'you@example.com');
    assert.equal(await resolveRecipient('Juan'), 'juan@example.com');
    assert.equal(await resolveRecipient('friend@test.com'), 'friend@test.com');
    assert.equal(await resolveRecipient(), 'you@example.com');

    await assert.rejects(() => resolveRecipient('unknown'), /Unknown contact "unknown"/);
  } finally {
    resetContactsCache();
    if (originalPath === undefined) {
      delete process.env.MEMORY_PATH;
    } else {
      process.env.MEMORY_PATH = originalPath;
    }
  }
});
