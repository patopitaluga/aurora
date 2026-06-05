import { tool } from '@openai/agents';
import { z } from 'zod';
import { emitAction } from './action-log.js';
import { resetContactsCache } from './contacts.js';
import { rememberChange } from './memory.js';

export const rememberTool = tool({
  name: 'remember',
  description:
    'Save or update a fact for future Aurora conversations. Use when the user asks you to remember, save, keep in mind, or update something for next time — including contacts, preferences, finances, or any other personal detail.',
  needsApproval: true,
  parameters: z.object({
    section: z
      .string()
      .describe(
        'Section to store the fact under, e.g. Contacts, Notes, Finances. Use Contacts for people and email addresses.',
      ),
    action: z
      .enum(['add', 'update', 'remove'])
      .describe('Whether to add a new bullet, update an existing one, or remove one.'),
    key: z
      .string()
      .optional()
      .describe(
        'Label for the item, e.g. a contact name (dad) or finance line (Rent). Required for update and remove.',
      ),
    value: z
      .string()
      .optional()
      .describe('The text or email to save. Required for add and update.'),
  }),
  async execute({ section, action, key, value }) {
    emitAction({
      type: 'file',
      phase: 'modifying',
      path: 'memory',
      operation: 'remember',
    });

    const result = await rememberChange({ section, action, key, value });
    resetContactsCache();

    emitAction({
      type: 'file',
      phase: 'modified',
      path: 'memory',
      operation: 'remember',
    });

    return JSON.stringify({
      saved: true,
      section,
      action,
      summary: result.summary,
    });
  },
});
