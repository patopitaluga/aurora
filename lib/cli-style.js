import { stderr, stdout } from 'node:process';

export function useColor() {
  return Boolean(stdout.isTTY && !process.env.NO_COLOR);
}

function cyan(text) {
  return useColor() ? `\x1b[36m${text}\x1b[0m` : text;
}

function green(text) {
  return useColor() ? `\x1b[32m${text}\x1b[0m` : text;
}

export { cyan, green };

export function dim(text) {
  return useColor() ? `\x1b[2m${text}\x1b[0m` : text;
}

export function userPrompt() {
  return cyan('You › ');
}

export function writeUser(text) {
  stdout.write(`${cyan(`You › ${text}`)}\n\n`);
}

export function writeAssistant(text) {
  stdout.write(`\n${dim('Aurora ›')}\n${green(text)}\n\n`);
}

export function writeStatus(message) {
  stderr.write(`${dim(`Aurora · ${message}`)}\n`);
}

export function writeThinking() {
  writeStatus('Thinking... 🧠');
}

export function writeSystem(text) {
  stdout.write(`${dim(text)}\n`);
}
