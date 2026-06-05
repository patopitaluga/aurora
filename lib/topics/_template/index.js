import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { askWithTopicAgent } from './agent.js';
import { buildTopicRunResult } from '../../topic-run-result.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Copy this folder to lib/topics/private/<your-topic-id>/ (gitignored) or
 * use it as a reference when adding a new public topic.
 */
export const templateTopic = {
  id: 'your-topic-id',
  name: 'Your Topic Name',
  description: 'One-line description for the router',

  skills: [join(__dirname, 'skills', 'skill-format.md')],

  mcp: [],

  matchQuery(query) {
    let score = 0;

    // Add keywords that should route questions to this topic.
    if (/\b(example|keyword)\b/i.test(query)) {
      score += 0.8;
    }

    return Math.min(score, 1);
  },

  async run(query, options = {}) {
    const runResult = await askWithTopicAgent(query, options);
    return buildTopicRunResult(runResult);
  },
};
