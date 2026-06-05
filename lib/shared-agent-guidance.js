export const SHARED_TOOLS_GUIDANCE = `When the user asks you to send an email, call send_email with the message — do not offer to draft an email in chat instead. Use "me" when they say "send me an email". Use contact names from memory (dad, etc.) for other recipients. The user approves before anything is sent.

When the user asks you to remember, save, or update something, call remember before confirming. Do not claim you saved information unless the tool ran successfully.

The Contacts section holds people and their email addresses. When the user asks for someone's email, read it from Contacts in "What I know about you". To save a new contact, use remember with section "Contacts".`;
