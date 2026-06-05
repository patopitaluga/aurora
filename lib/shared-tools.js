import { tool } from '@openai/agents';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { resolveRecipient } from './contacts.js';
import { emitAction } from './action-log.js';
import { rememberTool } from './remember-tool.js';

export function isEmailConfigured() {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS,
  );
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT ?? 587);
  const secure =
    process.env.SMTP_SECURE === 'true' || String(port) === '465';

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const sendEmailTool = tool({
  name: 'send_email',
  description:
    'Send an email via SMTP. Call this when the user asks to send or email something — do not only offer to draft in chat.',
  needsApproval: true,
  parameters: z.object({
    to: z
      .string()
      .optional()
      .describe(
        'Contact name from memory (e.g. me, dad, Juan) or a full email address. Omit for "me".',
      ),
    subject: z.string().describe('Email subject line'),
    text: z.string().describe('Plain-text email body'),
    html: z.string().optional().describe('Optional HTML email body'),
  }),
  async execute({ to, subject, text, html }) {
    const from = process.env.SMTP_FROM ?? process.env.SMTP_USER;
    const recipient = await resolveRecipient(to);

    emitAction({
      type: 'email',
      phase: 'sending',
      to: recipient,
      subject,
    });

    const info = await createTransport().sendMail({
      from,
      to: recipient,
      subject,
      text,
      html,
    });

    emitAction({
      type: 'email',
      phase: 'sent',
      to: recipient,
      subject,
      messageId: info.messageId,
    });

    return JSON.stringify({ messageId: info.messageId, to: recipient });
  },
});

export function getSharedTools() {
  const tools = [rememberTool];

  if (isEmailConfigured()) {
    tools.push(sendEmailTool);
  }

  return tools;
}
