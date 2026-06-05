import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { getAllMcpTools, MCPServerStdio } from '@openai/agents';
import { prepareMarkdownForAi } from './markdown-for-ai.js';
import { formatReadingFile, formatUsingMcp } from './status-messages.js';

export async function loadTopicSkills(topic, { onStatus } = {}) {
  const loaded = [];

  for (const skill of topic.skills ?? []) {
    if (typeof skill === 'string') {
      onStatus?.(formatReadingFile(skill));
      loaded.push({
        name: basename(skill, '.md'),
        content: prepareMarkdownForAi(await readFile(skill, 'utf8')),
      });
      continue;
    }

    if (skill.path) {
      onStatus?.(formatReadingFile(skill.path));
      loaded.push({
        name: skill.name ?? basename(skill.path, '.md'),
        content: prepareMarkdownForAi(await readFile(skill.path, 'utf8')),
      });
      continue;
    }

    loaded.push({
      ...skill,
      content: prepareMarkdownForAi(skill.content ?? ''),
    });
  }

  return loaded;
}

export function formatSkillsAsInstructions(skills) {
  if (skills.length === 0) {
    return '';
  }

  return skills
    .map((skill) => `## Skill: ${skill.name}\n\n${skill.content.trim()}`)
    .join('\n\n');
}

function createMcpServer(config) {
  if (config.type === 'stdio') {
    return new MCPServerStdio({
      name: config.name,
      command: config.command,
      args: config.args ?? [],
      env: config.env,
      cwd: config.cwd,
    });
  }

  throw new Error(`Unsupported MCP type "${config.type}" for server "${config.name}"`);
}

export async function loadTopicMcpTools(topic, { onStatus } = {}) {
  const configs = topic.mcp ?? [];
  if (configs.length === 0) {
    return { tools: [], servers: [] };
  }

  const servers = configs.map(createMcpServer);

  for (let i = 0; i < servers.length; i += 1) {
    onStatus?.(formatUsingMcp(configs[i].name));
    await servers[i].connect();
  }

  const tools = await getAllMcpTools({ mcpServers: servers });
  return { tools, servers };
}

export async function closeMcpServers(servers) {
  await Promise.all(servers.map((server) => server.close()));
}
