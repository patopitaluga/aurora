import { Agent } from '@openai/agents';
import { runAgentWithApprovals } from '../../../lib/agent-run.js';
import { formatSkillsAsInstructions } from '../../../lib/topic-loader.js';

const BASE_INSTRUCTIONS = `You help users with food recipes, cooking techniques, meal planning, and ingredient substitutions.

Use practical home-cooking language. If the user asks for a variation, explain what changes and why.`;

export function createRecipeAgent({ skills = [], tools = [] } = {}) {
  const skillInstructions = formatSkillsAsInstructions(skills);
  const instructions = skillInstructions
    ? `${BASE_INSTRUCTIONS}\n\n${skillInstructions}`
    : BASE_INSTRUCTIONS;

  return new Agent({
    name: 'Recipe Assistant',
    instructions,
    tools,
  });
}

export async function askAboutRecipe(query, options = {}) {
  const agent =
    options.agent ??
    createRecipeAgent({
      skills: options.skills,
      tools: options.tools ?? options.mcpTools ?? [],
    });

  return runAgentWithApprovals(agent, query, options);
}
