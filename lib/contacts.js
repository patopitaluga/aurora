import { readMemory, parseContactsMarkdown, resetMemoryCache } from './memory.js';
import { prepareMarkdownForAi } from './markdown-for-ai.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let contactsCache;

export async function loadContacts() {
  if (contactsCache) {
    return contactsCache;
  }

  const content = prepareMarkdownForAi(await readMemory());
  contactsCache = parseContactsMarkdown(content);
  return contactsCache;
}

export function resetContactsCache() {
  contactsCache = undefined;
  resetMemoryCache();
}

export async function resolveRecipient(nameOrEmail) {
  const raw = String(nameOrEmail ?? 'me').trim();

  if (!raw) {
    return resolveRecipient('me');
  }

  if (EMAIL_PATTERN.test(raw)) {
    return raw;
  }

  const contacts = await loadContacts();
  const email = contacts[raw.toLowerCase()];

  if (!email) {
    const known = Object.keys(contacts);
    const hint =
      known.length > 0 ? ` Known contacts: ${known.join(', ')}.` : '';
    throw new Error(`Unknown contact "${raw}".${hint}`);
  }

  return email;
}

export async function enrichEmailApprovals(approvals) {
  const enriched = [];

  for (const approval of approvals) {
    if (approval.tool === 'send_email') {
      try {
        const resolvedTo = await resolveRecipient(approval.arguments?.to);
        enriched.push({ ...approval, resolvedTo });
      } catch (error) {
        enriched.push({
          ...approval,
          resolveError:
            error instanceof Error ? error.message : 'Could not resolve recipient.',
        });
      }
      continue;
    }

    enriched.push(approval);
  }

  return enriched;
}

export { parseContactsMarkdown } from './memory.js';
