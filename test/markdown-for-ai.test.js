import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareMarkdownForAi, stripHumanComments } from '../lib/markdown-for-ai.js';
import { parseContactsMarkdown } from '../lib/memory.js';

test('stripHumanComments removes single-line HTML comments', () => {
  const input = `# Title

<!-- Keep long therapy notes in the psychology topic sessions file. -->

## Contacts

- me: you@example.com
`;

  const output = stripHumanComments(input);

  assert.doesNotMatch(output, /Keep long therapy/);
  assert.match(output, /## Contacts/);
  assert.match(output, /me: you@example.com/);
});

test('stripHumanComments removes multiline HTML comments', () => {
  const input = `Before
<!--
Line one
Line two
-->
After`;

  assert.equal(stripHumanComments(input), 'Before\n\nAfter');
});

test('parseContactsMarkdown ignores commented-out contact lines', () => {
  const content = prepareMarkdownForAi(`
## Contacts

<!-- girlfriend: old@example.com -->
- me: you@example.com
`);

  assert.deepEqual(parseContactsMarkdown(content), { me: 'you@example.com' });
});
