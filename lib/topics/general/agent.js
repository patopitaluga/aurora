import { Agent } from '@openai/agents';
import { runAgentWithApprovals } from '../../agent-run.js';
import { formatSkillsAsInstructions } from '../../topic-loader.js';

const BASE_INSTRUCTIONS = `You answer general knowledge questions clearly and concisely.

Give direct answers. Add brief context only when it helps.`;

export function createGeneralAgent({ skills = [], tools = [] } = {}) {
  const skillInstructions = formatSkillsAsInstructions(skills);
  const instructions = skillInstructions
    ? `${BASE_INSTRUCTIONS}\n\n${skillInstructions}`
    : BASE_INSTRUCTIONS;

  return new Agent({
    name: 'General Assistant',
    instructions,
    tools,
  });
}

export async function askGeneralQuestion(query, options = {}) {
  const agent =
    options.agent ??
    createGeneralAgent({
      skills: options.skills ?? [],
      tools: options.tools ?? options.mcpTools ?? [],
    });

  return runAgentWithApprovals(agent, query, options);
}
