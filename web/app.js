const form = document.getElementById('form');
const queryInput = document.getElementById('query');
const submitButton = document.getElementById('submit');
const output = document.getElementById('output');
const status = document.getElementById('status');
const actionLog = document.getElementById('action-log');
const approval = document.getElementById('approval');

function formatActionLine(action) {
  switch (action.type) {
    case 'email':
      if (action.phase === 'pending_approval') {
        return `Email ready for approval → ${action.to}${action.subject ? `: "${action.subject}"` : ''}`;
      }
      if (action.phase === 'sending') {
        return `Sending email → ${action.to}${action.subject ? `: "${action.subject}"` : ''}`;
      }
      if (action.phase === 'sent') {
        return `Email sent → ${action.to}`;
      }
      if (action.phase === 'rejected') {
        return 'Email cancelled';
      }
      break;

    case 'file':
      if (action.phase === 'pending_approval') {
        return `File change pending approval → ${action.path} (${action.operation})`;
      }
      if (action.phase === 'modifying') {
        return `Modifying file → ${action.path} (${action.operation})`;
      }
      if (action.phase === 'modified') {
        return `File modified → ${action.path}`;
      }
      if (action.phase === 'rejected') {
        return `File change cancelled → ${action.path}`;
      }
      break;

    case 'tool':
      return `Running ${action.name}`;
  }

  return action.message ?? action.type;
}

function appendActions(actions = []) {
  if (!actions.length) {
    return;
  }

  const lines = actions.map((action) => formatActionLine(action));
  actionLog.hidden = false;
  actionLog.textContent = actionLog.textContent
    ? `${actionLog.textContent}\n${lines.join('\n')}`
    : lines.join('\n');
}

function clearActionLog() {
  actionLog.hidden = true;
  actionLog.textContent = '';
}

function setBusy(busy) {
  queryInput.disabled = busy;
  submitButton.disabled = busy;
}

function showStatus(text) {
  status.hidden = false;
  status.textContent = text;
}

function hideStatus() {
  status.hidden = true;
  status.textContent = '';
}

function showOutput(text, { isError = false } = {}) {
  output.hidden = false;
  output.textContent = text;
  output.classList.toggle('is-error', isError);
}

function hideOutput() {
  output.hidden = true;
  output.textContent = '';
  output.classList.remove('is-error');
}

function hideApproval() {
  approval.hidden = true;
  approval.replaceChildren();
}

function formatEmailRecipient(request) {
  if (request.resolveError) {
    return request.resolveError;
  }

  if (request.resolvedTo) {
    const name = request.arguments?.to;
    if (name && !name.includes('@')) {
      return `${name} → ${request.resolvedTo}`;
    }
    return request.resolvedTo;
  }

  return request.arguments?.to || 'me';
}

function renderEmailApproval(request) {
  const args = request.arguments ?? {};

  approval.innerHTML = `
    <p class="approval-title">Approve email before sending</p>
    <p class="approval-meta">To: ${formatEmailRecipient(request)}</p>
    <p class="approval-meta">Subject: ${args.subject ?? ''}</p>
    <pre class="approval-body">${args.text ?? ''}</pre>
    <div class="approval-actions">
      <button type="button" class="approval-send" data-action="send">Send</button>
      <button type="button" class="approval-cancel" data-action="cancel">Cancel</button>
    </div>
  `;
}

function renderGenericApproval(request) {
  approval.innerHTML = `
    <p class="approval-title">Approve tool: ${request.tool ?? 'unknown'}</p>
    <pre class="approval-body">${JSON.stringify(request.arguments ?? {}, null, 2)}</pre>
    <div class="approval-actions">
      <button type="button" class="approval-send" data-action="send">Approve</button>
      <button type="button" class="approval-cancel" data-action="cancel">Reject</button>
    </div>
  `;
}

function showApproval(request) {
  approval.hidden = false;

  if (request.tool === 'send_email') {
    renderEmailApproval(request);
    return;
  }

  renderGenericApproval(request);
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? 'Request failed.');
  }

  return data;
}

async function handleRunResult(data) {
  appendActions(data.actions);

  if (data.status === 'approval_required') {
    showStatus(data.topicName ? `${data.topicName} — approval needed` : 'Approval needed');
    hideOutput();

    const request = data.approvals?.[0];
    if (!request) {
      showOutput('Approval required but no tool details were returned.', {
        isError: true,
      });
      return;
    }

    showApproval(request);

    return new Promise((resolve) => {
      approval.onclick = async (event) => {
        const button = event.target.closest('button[data-action]');
        if (!button || button.disabled) {
          return;
        }

        const approved = button.dataset.action === 'send';
        approval.querySelectorAll('button').forEach((el) => {
          el.disabled = true;
        });
        showStatus(approved ? 'Sending…' : 'Rejecting…');

        try {
          const next = await postJson('/api/approve', {
            topicId: data.topic,
            runState: data.runState,
            approvalDecisions: [{ approved }],
          });
          hideApproval();
          await handleRunResult(next);
          resolve();
        } catch (error) {
          showStatus('Error');
          showOutput(
            error instanceof Error ? error.message : 'Request failed.',
            { isError: true },
          );
          approval.querySelectorAll('button').forEach((el) => {
            el.disabled = false;
          });
          resolve();
        }
      };
    });
  }

  hideApproval();
  showStatus(data.topicName ? `${data.topicName}` : 'Done');
  showOutput(data.output ?? '');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const query = queryInput.value.trim();
  if (!query) {
    return;
  }

  setBusy(true);
  hideApproval();
  clearActionLog();
  showStatus('Thinking…');
  hideOutput();

  try {
    const data = await postJson('/api/query', { query });
    await handleRunResult(data);
  } catch (error) {
    hideApproval();
    showStatus('Error');
    showOutput(
      error instanceof Error ? error.message : 'Network error.',
      { isError: true },
    );
  } finally {
    setBusy(false);
    queryInput.focus();
    queryInput.select();
  }
});

const closeAppButton = document.getElementById('close-app');
const shell = document.querySelector('.shell');

if (window.auroraShell?.isElectron && closeAppButton && shell) {
  shell.classList.add('shell--electron');
  closeAppButton.hidden = false;
  closeAppButton.addEventListener('click', () => {
    window.auroraShell.close();
  });
}

queryInput.focus();
