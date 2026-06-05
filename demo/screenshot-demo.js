/**
 * Scripted Aurora session for README screenshots / short screen recordings.
 * No API calls, no email, no network — output matches real CLI formatting.
 *
 * Usage:
 *   npm run demo              # pause at each scene (best for screenshots)
 *   npm run demo -- --auto    # timed advance (~1.2s between beats)
 */

import readline from 'node:readline/promises';
import { stderr, stdin, stdout } from 'node:process';
import { formatActionLine } from '../lib/action-log.js';
import {
  cyan,
  dim,
  writeAssistant,
  writeStatus,
  writeUser,
} from '../lib/cli-style.js';

const AUTO = process.argv.includes('--auto');
const BEAT_MS = Number(process.env.DEMO_BEAT_MS ?? 1200);

const REDDIT_URL =
  'https://www.reddit.com/r/austin/comments/demo123/best_restaurants_2025/';

const COMMAND = `npm start -- "In this Reddit post ${REDDIT_URL} pick 3 restaurants I'd like most based on my favorite foods in memory, then email dad with the list"`;

const RESTAURANT_REPLY = `From the thread comments (grounded in what people actually wrote), these 3 fit your tastes best:

1. **Nori Handroll Bar** — small plates, raw fish, casual counter seating. Several comments mention spicy tuna and sake; matches your love of Japanese and spicy food.

2. **Suerte** — upscale Mexican, shared plates, natural wine. Commenters highlight the mole and corn dishes; fits “small plates + bold flavors.”

3. **L'Oca d'Oro** — Italian small plates, pasta, natural wine bar. Repeated mentions of lamb ragù and anchovy toast; good if you want European without a heavy steakhouse vibe.

I used your **Food** notes in memory (Japanese, spicy, small plates, natural wine — avoid chains). Drafted an email to dad — approve below to send.`;

const EMAIL_BODY = `Hey Dad —

I pulled restaurant ideas from a Reddit thread about Austin. My top 3 based on what I usually like:

1. Nori Handroll Bar — Japanese handrolls, spicy tuna
2. Suerte — Mexican small plates
3. L'Oca d'Oro — Italian small plates & natural wine

Let me know if any of these work for a visit.

— Patricio`;

function logAction(action) {
  stderr.write(`${formatActionLine(action)}\n`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function beat(label) {
  if (AUTO) {
    await sleep(BEAT_MS);
    return;
  }

  if (!stdin.isTTY) {
    await sleep(400);
    return;
  }

  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    await rl.question(label ?? '\n[Enter] next scene › ');
  } finally {
    rl.close();
  }
}

async function runDemo() {
  stdout.write('\n');
  stdout.write(`${dim('  Aurora demo (fake session — safe for screenshots)')}\n`);
  stdout.write(`${dim('  ───────────────────────────────────────────────')}\n`);

  await beat('\n[Enter] show command › ');

  stdout.write(`\n$ ${dim(COMMAND)}\n\n`);
  writeUser(
    `In this Reddit post ${REDDIT_URL} pick 3 restaurants I'd like most based on my favorite foods in memory, then email dad with the list`,
  );

  writeStatus('Thinking... 🧠');
  writeStatus('Reading lib/topics/private/memory/memory.md 📄');
  await sleep(AUTO ? 400 : 150);
  writeStatus('Using MCP reddit 🔌');
  await sleep(AUTO ? 400 : 150);

  logAction({ type: 'tool', name: 'reddit/fetch-comments', phase: 'completed' });

  await beat('\n[Enter] show Reddit + memory reply › ');

  writeAssistant(RESTAURANT_REPLY);

  await sleep(AUTO ? 600 : 200);

  logAction({
    type: 'email',
    phase: 'pending_approval',
    to: 'dad@example.com',
    subject: 'Restaurant picks from Reddit',
  });

  stdout.write(`\n${dim('Email ready to send:')}\n`);
  stdout.write(`${dim('  To: dad@example.com')}\n`);
  stdout.write(`${dim('  Subject: Restaurant picks from Reddit')}\n`);
  stdout.write(`${dim('  Body:')}\n${dim(EMAIL_BODY)}\n\n`);
  stdout.write(`${dim('Approve? (y/n): ')}`);

  await beat('\n[Enter] approve email (hero screenshot) › ');

  stdout.write(`${cyan('y')}\n`);

  await sleep(AUTO ? 400 : 150);

  logAction({
    type: 'email',
    phase: 'sending',
    to: 'dad@example.com',
    subject: 'Restaurant picks from Reddit',
  });
  logAction({
    type: 'email',
    phase: 'sent',
    to: 'dad@example.com',
  });

  writeAssistant('Done — email sent.');

  await beat('\n[Enter] finish › ');

  stderr.write(
    `\n${dim('Tip: open demo/memory-for-screenshot.md beside the terminal for a second panel.')}\n`,
  );
}

await runDemo();
