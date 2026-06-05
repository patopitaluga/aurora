import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  userPrompt,
  writeAssistant,
  writeUser,
} from '../lib/cli-style.js';

test('cli-style omits ANSI codes when NO_COLOR is set', () => {
  const original = process.env.NO_COLOR;
  process.env.NO_COLOR = '1';

  try {
    assert.equal(userPrompt(), 'You › ');
    assert.equal(writeUser.toString().includes('[36m'), false);
  } finally {
    if (original === undefined) {
      delete process.env.NO_COLOR;
    } else {
      process.env.NO_COLOR = original;
    }
  }
});

test('writeUser and writeAssistant include role labels', () => {
  let written = '';
  const original = process.stdout.write;
  process.stdout.write = (chunk) => {
    written += chunk;
    return true;
  };

  try {
    process.env.NO_COLOR = '1';
    writeUser('hello');
    writeAssistant('world');
    assert.match(written, /You › hello/);
    assert.match(written, /Aurora ›/);
    assert.match(written, /world/);
  } finally {
    process.stdout.write = original;
    delete process.env.NO_COLOR;
  }
});
