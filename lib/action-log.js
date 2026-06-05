import { AsyncLocalStorage } from 'node:async_hooks';

export const runActionStorage = new AsyncLocalStorage();

export function emitAction(action) {
  const entry = { ...action, at: new Date().toISOString() };
  const store = runActionStorage.getStore();

  if (store?.actions) {
    store.actions.push(entry);
  }

  if (store?.onAction) {
    store.onAction(entry);
  }

  return entry;
}

export function formatActionLine(action) {
  const prefix = 'Aurora ·';

  switch (action.type) {
    case 'email':
      if (action.phase === 'pending_approval') {
        return `${prefix} Email ready for approval → ${action.to}${action.subject ? `: "${action.subject}"` : ''}`;
      }
      if (action.phase === 'sending') {
        return `${prefix} Sending email → ${action.to}${action.subject ? `: "${action.subject}"` : ''}`;
      }
      if (action.phase === 'sent') {
        return `${prefix} Email sent → ${action.to}`;
      }
      if (action.phase === 'rejected') {
        return `${prefix} Email cancelled`;
      }
      break;

    case 'file':
      if (action.phase === 'pending_approval') {
        return `${prefix} File change pending approval → ${action.path} (${action.operation})`;
      }
      if (action.phase === 'modifying') {
        return `${prefix} Modifying file → ${action.path} (${action.operation})`;
      }
      if (action.phase === 'modified') {
        return `${prefix} File modified → ${action.path}`;
      }
      if (action.phase === 'rejected') {
        return `${prefix} File change cancelled → ${action.path}`;
      }
      break;

    case 'tool':
      return `${prefix} Running ${action.name}`;
  }

  return `${prefix} ${action.message ?? action.type}`;
}

export function logEmailApproval(approval) {
  emitAction({
    type: 'email',
    phase: 'pending_approval',
    to: approval.resolvedTo ?? approval.arguments?.to ?? 'me',
    subject: approval.arguments?.subject,
  });
}

export function logEmailRejected() {
  emitAction({ type: 'email', phase: 'rejected' });
}

export function logFileApproval(toolName, args) {
  emitAction({
    type: 'file',
    phase: 'pending_approval',
    path: args?.path ?? args?.file ?? args?.file_path ?? toolName,
    operation: inferFileOperation(toolName, args),
  });
}

export function logFileRejected(path) {
  emitAction({ type: 'file', phase: 'rejected', path });
}

function inferFileOperation(toolName, args) {
  const name = String(toolName ?? '').toLowerCase();

  if (name.includes('apply_patch') || name.includes('patch')) {
    return 'patch';
  }
  if (name.includes('write') || name.includes('create')) {
    return 'write';
  }
  if (name.includes('delete') || name.includes('remove')) {
    return 'delete';
  }

  return args?.operation ?? 'modify';
}

function parseToolArguments(raw) {
  if (!raw) {
    return undefined;
  }

  if (typeof raw === 'object') {
    return raw;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function extractActionsFromRunResult(result) {
  const actions = [];

  for (const item of result?.newItems ?? []) {
    if (item.type !== 'tool_call_item') {
      continue;
    }

    const name = item.rawItem?.name ?? item.rawItem?.type;
    const args = parseToolArguments(item.rawItem?.arguments);

    if (!name) {
      continue;
    }

    if (name === 'send_email') {
      continue;
    }

    if (isFileTool(name, args)) {
      actions.push({
        type: 'file',
        phase: 'modified',
        path: args?.path ?? args?.file ?? args?.file_path ?? name,
        operation: inferFileOperation(name, args),
      });
      continue;
    }

    actions.push({
      type: 'tool',
      name,
      phase: 'completed',
    });
  }

  return actions;
}

function isFileTool(name, args) {
  const normalized = String(name ?? '').toLowerCase();

  if (
    normalized.includes('apply_patch') ||
    normalized.includes('write_file') ||
    normalized.includes('edit_file') ||
    normalized.includes('create_file') ||
    normalized.includes('delete_file')
  ) {
    return true;
  }

  return Boolean(args?.path ?? args?.file ?? args?.file_path);
}

export function runWithActionLog(callback, { actions = [], onAction } = {}) {
  return runActionStorage.run({ actions, onAction }, callback);
}

export function getRunActions() {
  return runActionStorage.getStore()?.actions ?? [];
}
