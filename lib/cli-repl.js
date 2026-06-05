import readline from 'node:readline/promises';
import { stderr, stdin, stdout } from 'node:process';
import { MemorySession } from '@openai/agents';
import { runAurora } from './orchestrator.js';
import { promptApprovalDecisions } from './cli-approvals.js';
import { needsFollowUp } from './conversation.js';
import { formatActionLine } from './action-log.js';
import {
  userPrompt,
  writeAssistant,
  writeStatus,
  writeUser,
} from './cli-style.js';

function createStatusLogger() {
  return (message) => {
    writeStatus(message);
  };
}

function createActionLogger() {
  return (action) => {
    stderr.write(`${formatActionLine(action)}\n`);
  };
}

async function runTurn(
  query,
  {
    session,
    topicId,
    serializedRunState,
    approvalDecisions,
    echoUser = true,
    rl,
  } = {},
) {
  const actions = [];

  if (query && echoUser) {
    writeUser(query);
  }

  let result = await runAurora(query, {
    session,
    topicId,
    serializedRunState,
    approvalDecisions,
    actions,
    onAction: createActionLogger(),
    onStatus: createStatusLogger(),
  });

  while (result.status === 'approval_required') {
    const decisions = await promptApprovalDecisions(result.approvals, { rl });
    result = await runAurora(null, {
      session,
      topicId: result.topic,
      serializedRunState: result.runState,
      approvalDecisions: decisions,
      actions,
      onAction: createActionLogger(),
      onStatus: createStatusLogger(),
    });
  }

  return result;
}

export async function runCliConversation(initialQuery) {
  const session = new MemorySession();
  let topicId;
  let query = initialQuery;
  let echoUser = true;

  const rl = stdin.isTTY
    ? readline.createInterface({ input: stdin, output: stdout })
    : null;

  try {
    while (query) {
      const result = await runTurn(query, { session, topicId, echoUser, rl });
      topicId = result.topic;
      echoUser = true;

      if (result.output) {
        writeAssistant(result.output);
      }

      const waitingForReply = needsFollowUp(result.output, result.data);

      if (result.status !== 'complete' || !waitingForReply) {
        break;
      }

      if (!stdin.isTTY) {
        stderr.write(
          'Aurora is waiting for your reply. Run in an interactive terminal to continue.\n',
        );
        break;
      }

      query = (await rl?.question(userPrompt()))?.trim() ?? '';
      echoUser = false;
    }
  } finally {
    rl?.close();
  }
}
