import { runCliConversation } from './lib/cli-repl.js';

const query: string = process.argv.slice(2).join(' ').trim();

if (!query) {
  console.error('Usage: npm start -- "<your question>"');
  console.error('');
  console.error('Examples:');
  console.error('  npm start -- "Explain how DNS resolution works"');
  console.error('  npm start -- "Draft an email to dad about dinner"');
  process.exit(1);
}

await runCliConversation(query);
