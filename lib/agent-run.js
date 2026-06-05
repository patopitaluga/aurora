import { run, RunState } from '@openai/agents';
import { logEmailRejected, logFileRejected } from './action-log.js';

export function formatApprovalRequests(interruptions) {
  return interruptions.map((item, index) => {
    let args;
    try {
      args = item.arguments ? JSON.parse(item.arguments) : undefined;
    } catch {
      args = undefined;
    }

    return {
      index,
      tool: item.name,
      arguments: args,
    };
  });
}

function applyDecisions(state, interruptions, decisions) {
  for (let i = 0; i < interruptions.length; i++) {
    const decision = decisions[i];
    const approved = decision?.approved ?? false;

    if (approved) {
      state.approve(interruptions[i]);
      continue;
    }

    const toolName = interruptions[i].name;
    if (toolName === 'send_email') {
      logEmailRejected();
    } else if (toolName === 'remember') {
      logFileRejected('memory');
    } else if (
      toolName &&
      (toolName.includes('patch') ||
        toolName.includes('write') ||
        toolName.includes('file'))
    ) {
      logFileRejected(toolName);
    }

    state.reject(
      interruptions[i],
      decision?.message ? { message: decision.message } : undefined,
    );
  }
}

export async function runAgentWithApprovals(agent, input, options = {}) {
  const { onInterruption, serializedRunState, approvalDecisions, session } =
    options;
  const runOptions = session ? { session } : {};

  let result;

  if (serializedRunState && approvalDecisions) {
    const state = await RunState.fromString(agent, serializedRunState);
    const interruptions = state.getInterruptions();
    applyDecisions(state, interruptions, approvalDecisions);
    result = await run(agent, state, runOptions);
  } else {
    result = await run(agent, input, runOptions);
  }

  while (result.interruptions?.length > 0) {
    if (onInterruption) {
      const decisions = await onInterruption(
        formatApprovalRequests(result.interruptions),
      );

      for (let i = 0; i < result.interruptions.length; i++) {
        if (decisions[i]?.approved) {
          result.state.approve(result.interruptions[i]);
        } else {
          result.state.reject(
            result.interruptions[i],
            decisions[i]?.message ? { message: decisions[i].message } : undefined,
          );
        }
      }

      result = await run(agent, result.state, runOptions);
      continue;
    }

    return {
      completed: false,
      result,
      serializedRunState: result.state.toString(),
      approvals: formatApprovalRequests(result.interruptions),
    };
  }

  return {
    completed: true,
    result,
    output: result.finalOutput,
  };
}
