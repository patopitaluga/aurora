import { askGeneralQuestion } from './agent.js';
import { buildTopicRunResult } from '../../topic-run-result.js';

export const generalTopic = {
  id: 'general',
  name: 'General',
  description:
    'General knowledge and everyday questions that do not fit a specialized topic',

  skills: [],

  mcp: [],

  matchQuery() {
    return 0;
  },

  async run(query, options = {}) {
    const runResult = await askGeneralQuestion(query, options);
    return buildTopicRunResult(runResult);
  },
};
