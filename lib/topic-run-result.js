export function buildTopicRunResult(runResult, mode = 'qa') {
  if (!runResult.completed) {
    return {
      mode,
      pendingApproval: true,
      approvals: runResult.approvals,
      serializedRunState: runResult.serializedRunState,
      data: runResult.result,
    };
  }

  return {
    mode,
    output: runResult.output,
    data: runResult.result,
  };
}
