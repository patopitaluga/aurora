import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareMarkdownForAi } from './markdown-for-ai.js';
import { formatReadingFile } from './status-messages.js';
import { SHARED_TOOLS_GUIDANCE } from './shared-agent-guidance.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DEFAULT_MEMORY_PATH = join(__dirname, 'topics/private/memory/memory.md');

const DEFAULT_TEMPLATE = `# Memory

Facts saved during Aurora conversations for future reference.

## Contacts

## Notes

`;

export function getMemoryPath() {
  return (
    process.env.MEMORY_PATH ??
    process.env.CONTACTS_PATH ??
    DEFAULT_MEMORY_PATH
  );
}

function normalizeSectionName(name) {
  return String(name ?? '').trim().toLowerCase();
}

function findSectionBounds(lines, sectionName) {
  const target = normalizeSectionName(sectionName);

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^##\s+(.+?)\s*$/);
    if (!match) {
      continue;
    }

    if (normalizeSectionName(match[1]) === target) {
      let end = lines.length;
      for (let j = i + 1; j < lines.length; j++) {
        if (lines[j].startsWith('## ')) {
          end = j;
          break;
        }
      }
      return { start: i, end };
    }
  }

  return null;
}

function formatBullet(key, value) {
  if (key?.trim()) {
    return `- ${key.trim()}: ${value.trim()}`;
  }

  return `- ${value.trim()}`;
}

function bulletMatchesKey(line, key) {
  const trimmedKey = key.trim().toLowerCase();
  const keyMatch = line.match(/^\s*-\s*([^:]+):/);
  if (keyMatch) {
    return keyMatch[1].trim().toLowerCase() === trimmedKey;
  }

  return line.trim().toLowerCase() === `- ${trimmedKey}`;
}

export function applyMemoryChange(content, { section, action, key, value }) {
  const sectionName = String(section ?? '').trim();
  if (!sectionName) {
    throw new Error('Section is required.');
  }

  const lines = content.length > 0 ? content.replace(/\n$/, '').split('\n') : [];
  let bounds = findSectionBounds(lines, sectionName);

  if (!bounds && action === 'add') {
    while (lines.length > 0 && lines.at(-1).trim() === '') {
      lines.pop();
    }

    if (lines.length > 0) {
      lines.push('');
    }

    lines.push(`## ${sectionName}`, '');
    bounds = { start: lines.length - 2, end: lines.length };
  }

  if (!bounds) {
    throw new Error(`Section "${sectionName}" was not found.`);
  }

  const sectionLines = lines.slice(bounds.start + 1, bounds.end);
  const nextSectionLines = [...sectionLines];

  if (action === 'add') {
    if (!value?.trim()) {
      throw new Error('Value is required when adding.');
    }

    nextSectionLines.push(formatBullet(key, value));
  } else if (action === 'update') {
    if (!key?.trim()) {
      throw new Error('Key is required when updating.');
    }
    if (!value?.trim()) {
      throw new Error('Value is required when updating.');
    }

    const index = nextSectionLines.findIndex((line) => bulletMatchesKey(line, key));
    if (index === -1) {
      throw new Error(`No entry matching "${key}" in section "${sectionName}".`);
    }

    nextSectionLines[index] = formatBullet(key, value);
  } else if (action === 'remove') {
    if (!key?.trim()) {
      throw new Error('Key is required when removing.');
    }

    const index = nextSectionLines.findIndex((line) => bulletMatchesKey(line, key));
    if (index === -1) {
      throw new Error(`No entry matching "${key}" in section "${sectionName}".`);
    }

    nextSectionLines.splice(index, 1);
  } else {
    throw new Error(`Unknown action "${action}".`);
  }

  const updated = [
    ...lines.slice(0, bounds.start + 1),
    ...nextSectionLines,
    ...lines.slice(bounds.end),
  ];

  return `${updated.join('\n').trimEnd()}\n`;
}

export function describeMemoryChange(content, change) {
  const sectionName = String(change.section ?? '').trim();
  const { action, key, value } = change;
  const lines = [];

  lines.push(`Section: ${sectionName}`);

  if (action === 'add') {
    lines.push(`+ ${formatBullet(key, value)}`);
    return lines.join('\n');
  }

  const bounds = findSectionBounds(
    content.length > 0 ? content.split('\n') : [],
    sectionName,
  );

  if (!bounds) {
    lines.push(`+ ${formatBullet(key, value)}`);
    return lines.join('\n');
  }

  const sectionLines = content.split('\n').slice(bounds.start + 1, bounds.end);
  const index = key
    ? sectionLines.findIndex((line) => bulletMatchesKey(line, key))
    : -1;
  const previous = index >= 0 ? sectionLines[index] : null;

  if (action === 'update') {
    if (previous) {
      lines.push(`- ${previous.trim()}`);
    }
    lines.push(`+ ${formatBullet(key, value)}`);
    return lines.join('\n');
  }

  if (action === 'remove' && previous) {
    lines.push(`- ${previous.trim()}`);
  }

  return lines.join('\n');
}

let memoryCache;

export async function readMemory() {
  if (memoryCache !== undefined) {
    return memoryCache;
  }

  try {
    memoryCache = await readFile(getMemoryPath(), 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') {
      memoryCache = '';
      return memoryCache;
    }

    throw error;
  }

  return memoryCache;
}

export function resetMemoryCache() {
  memoryCache = undefined;
}

export async function ensureMemoryFile(initialContent = DEFAULT_TEMPLATE) {
  const path = getMemoryPath();

  try {
    await readFile(path, 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }

    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, initialContent, 'utf8');
    resetMemoryCache();
  }
}

export async function writeMemory(content) {
  const path = getMemoryPath();
  await ensureMemoryFile();
  await writeFile(path, content, 'utf8');
  resetMemoryCache();
}

export async function rememberChange(change) {
  const current = await readMemory();
  const next = applyMemoryChange(current, change);
  await writeMemory(next);

  return {
    path: getMemoryPath(),
    summary: describeMemoryChange(current, change),
    content: next,
  };
}

export async function loadSharedSkills(onStatus) {
  onStatus?.(formatReadingFile(getMemoryPath()));
  const content = prepareMarkdownForAi(await readMemory());
  const memoryBody = content || '(Nothing saved yet.)';

  return [
    {
      name: 'What I know about you',
      content: memoryBody,
    },
    {
      name: 'Tools',
      content: SHARED_TOOLS_GUIDANCE,
    },
  ];
}

export function parseContactsMarkdown(content) {
  const lines = content.split('\n');
  const start = lines.findIndex((line) => line.trim().toLowerCase() === '## contacts');

  if (start === -1) {
    return {};
  }

  const contacts = {};

  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('## ')) {
      break;
    }

    const match = line.match(/^\s*-\s*([^:]+):\s*(\S+)\s*$/);
    if (!match) {
      continue;
    }

    const name = match[1].trim().toLowerCase();
    const email = match[2].trim();
    contacts[name] = email;
  }

  return contacts;
}
