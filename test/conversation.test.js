import assert from 'node:assert/strict';
import { test } from 'node:test';
import { needsFollowUp } from '../lib/conversation.js';

test('needsFollowUp detects clarifying questions', () => {
  assert.equal(
    needsFollowUp('Claro. ¿A quién se lo envío y qué tono prefieres?'),
    true,
  );

  assert.equal(
    needsFollowUp(`Claro. ¿A qué destinatario quieres enviarlo?
Si quieres, también puedo redactarlo yo mismo y enviarlo.`),
    true,
  );

  assert.equal(needsFollowUp('Paris is the capital of France.'), false);
  assert.equal(
    needsFollowUp('Who should I send it to?'),
    true,
  );
});

test('needsFollowUp uses assistant incomplete status from run result', () => {
  assert.equal(
    needsFollowUp('Done for now.', {
      newItems: [
        {
          type: 'message_output_item',
          rawItem: { status: 'incomplete', role: 'assistant', content: [] },
        },
      ],
    }),
    true,
  );

  assert.equal(
    needsFollowUp('All set.', {
      newItems: [
        {
          type: 'message_output_item',
          rawItem: { status: 'completed', role: 'assistant', content: [] },
        },
      ],
    }),
    false,
  );
});
