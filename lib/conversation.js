function needsFollowUpText(output) {
  if (typeof output !== 'string') {
    return false;
  }

  const text = output.trim();
  if (!text) {
    return false;
  }

  if (/[?？]/.test(text)) {
    return true;
  }

  return /\b(would you like|could you|can you|please (tell|specify|provide|confirm)|let me know|who should|to whom|a qui[eé]n|qu[eé] tono|which tone|prefieres|preferir[ií]as|destinatario|recipient)\b/i.test(
    text,
  );
}

function hasIncompleteAssistantMessage(runResult) {
  for (const item of runResult?.newItems ?? []) {
    if (item.type !== 'message_output_item') {
      continue;
    }

    if (item.rawItem?.status === 'incomplete') {
      return true;
    }
  }

  return false;
}

function lastAssistantStatus(runResult) {
  let status;

  for (const item of runResult?.newItems ?? []) {
    if (item.type === 'message_output_item') {
      status = item.rawItem?.status;
    }
  }

  return status;
}

export function needsFollowUp(output, runResult) {
  if (hasIncompleteAssistantMessage(runResult)) {
    return true;
  }

  return needsFollowUpText(output);
}

export function describeRunCompletion(output, runResult) {
  return {
    needsFollowUp: needsFollowUp(output, runResult),
    assistantStatus: lastAssistantStatus(runResult),
  };
}
