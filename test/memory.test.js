import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyMemoryChange,
  describeMemoryChange,
  parseContactsMarkdown,
} from '../lib/memory.js';

const SAMPLE = `# Memory

## Contacts

- me: you@example.com
- dad: dad@example.com

## Notes

- Rent: $900 / month
`;

test('applyMemoryChange adds a note to an existing section', () => {
  const next = applyMemoryChange(SAMPLE, {
    section: 'Notes',
    action: 'add',
    value: 'Car payment is $250 / month',
  });

  assert.match(next, /- Car payment is \$250 \/ month/);
});

test('applyMemoryChange creates a new section when adding', () => {
  const next = applyMemoryChange(SAMPLE, {
    section: 'Preferences',
    action: 'add',
    key: 'Timezone',
    value: 'America/New_York',
  });

  assert.match(next, /## Preferences/);
  assert.match(next, /- Timezone: America\/New_York/);
});

test('applyMemoryChange updates a keyed bullet', () => {
  const next = applyMemoryChange(SAMPLE, {
    section: 'Notes',
    action: 'update',
    key: 'Rent',
    value: '$950 / month',
  });

  assert.match(next, /- Rent: \$950 \/ month/);
  assert.doesNotMatch(next, /\$900/);
});

test('applyMemoryChange removes a contact', () => {
  const next = applyMemoryChange(SAMPLE, {
    section: 'Contacts',
    action: 'remove',
    key: 'dad',
  });

  assert.doesNotMatch(next, /dad@example.com/);
  assert.match(next, /me: you@example.com/);
});

test('describeMemoryChange previews an update', () => {
  const preview = describeMemoryChange(SAMPLE, {
    section: 'Notes',
    action: 'update',
    key: 'Rent',
    value: '$950 / month',
  });

  assert.match(preview, /- Rent: \$900 \/ month/);
  assert.match(preview, /\+ - Rent: \$950 \/ month/);
});

test('parseContactsMarkdown reads the Contacts section', () => {
  const contacts = parseContactsMarkdown(SAMPLE);

  assert.equal(contacts.me, 'you@example.com');
  assert.equal(contacts.dad, 'dad@example.com');
});
