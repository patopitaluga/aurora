import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { resolveRecipient } from './contacts.js';
import { describeMemoryChange, readMemory } from './memory.js';
import { dim, writeSystem } from './cli-style.js';

function stylizeApprovalBlock(title, lines) {
  writeSystem(`\n${title}`);
  for (const line of lines) {
    writeSystem(line);
  }
  stdout.write('\n');
}

async function formatRecipient(request) {
  if (request.resolvedTo) {
    return request.resolvedTo;
  }

  if (request.resolveError) {
    return request.resolveError;
  }

  try {
    return await resolveRecipient(request.arguments?.to);
  } catch (error) {
    return error instanceof Error ? error.message : 'Unknown recipient';
  }
}

export async function promptApprovalDecisions(approvals, { rl: sharedRl } = {}) {
  const ownsRl = !sharedRl;
  const rl =
    sharedRl ?? readline.createInterface({ input: stdin, output: stdout });
  const decisions = [];

  try {
    for (const request of approvals) {
      if (request.tool === 'send_email') {
        const args = request.arguments ?? {};
        const recipient = await formatRecipient(request);

        stylizeApprovalBlock('Email ready to send:', [
          `  To: ${recipient}`,
          `  Subject: ${args.subject ?? ''}`,
          `  Body:`,
          `${args.text ?? ''}`,
        ]);
      } else if (request.tool === 'remember') {
        const content = await readMemory();
        const preview = describeMemoryChange(content, request.arguments ?? {});

        stylizeApprovalBlock('Remember this for future conversations:', [
          ...preview.split('\n').map((line) => `  ${line}`),
        ]);
      } else {
        writeSystem(
          `\nTool "${request.tool}" requested:\n${JSON.stringify(request.arguments, null, 2)}\n`,
        );
      }

      const answer = await rl.question(dim('Approve? (y/n): '));
      decisions.push({ approved: /^y(es)?$/i.test(answer.trim()) });
    }
  } finally {
    if (ownsRl) {
      rl.close();
    }
  }

  return decisions;
}
