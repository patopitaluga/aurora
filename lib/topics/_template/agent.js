import { Agent } from '@openai/agents';
import { runAgentWithApprovals } from '../../agent-run.js';
import { formatSkillsAsInstructions } from '../../topic-loader.js';

const BASE_INSTRUCTIONS = `You help users with questions in your specialty.

Be clear and practical. Ask for missing details when the answer depends on them.`;

export function createTopicAgent({ skills = [], tools = [] } = {}) {
  const skillInstructions = formatSkillsAsInstructions(skills);
  const instructions = skillInstructions
    ? `${BASE_INSTRUCTIONS}\n\n${skillInstructions}`
    : BASE_INSTRUCTIONS;

  return new Agent({
    name: 'Topic Assistant',
    instructions,
    tools,
  });
}

export async function askWithTopicAgent(query, options = {}) {
  const agent =
    options.agent ??
    createTopicAgent({
      skills: options.skills,
      tools: options.tools ?? options.mcpTools ?? [],
    });

  return runAgentWithApprovals(agent, query, options);
}
