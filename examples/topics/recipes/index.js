import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { askAboutRecipe } from './agent.js';
import { buildTopicRunResult } from '../../../lib/topic-run-result.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const recipesTopic = {
  id: 'recipes',
  name: 'Recipes',
  description:
    'Food recipes, cooking techniques, meal planning, and ingredient substitutions',

  skills: [join(__dirname, 'skills', 'recipe-format.md')],

  // Add MCP servers here when you wire external recipe tools.
  // Example:
  // mcp: [
  //   {
  //     type: 'stdio',
  //     name: 'recipe-db',
  //     command: 'npx',
  //     args: ['-y', 'your-recipe-mcp-server'],
  //   },
  // ],
  mcp: [],

  matchQuery(query) {
    let score = 0;

    if (
      /\b(recipe|recipes|cook|cooking|bake|baking|ingredient|dish|meal|dinner|lunch|breakfast|dessert|appetizer|substitute)\b/i.test(
        query,
      )
    ) {
      score += 0.8;
    }

    if (/\bhow (?:do|to) (?:make|cook|prepare)\b/i.test(query)) {
      score += 0.7;
    }

    return Math.min(score, 1);
  },

  async run(query, options = {}) {
    const runResult = await askAboutRecipe(query, options);
    return buildTopicRunResult(runResult);
  },
};
