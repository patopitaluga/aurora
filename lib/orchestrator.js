import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import {
  closeMcpServers,
  loadTopicMcpTools,
  loadTopicSkills,
} from './topic-loader.js';
import { getSharedTools } from './shared-tools.js';
import { enrichEmailApprovals } from './contacts.js';
import { describeMemoryChange, loadSharedSkills, readMemory } from './memory.js';
import {
  emitAction,
  extractActionsFromRunResult,
  logEmailApproval,
  logFileApproval,
  runWithActionLog,
} from './action-log.js';
import {
  getDefaultTopic,
  getTopicById,
  getTopics,
} from './topics/registry.js';

const RouteSchema = z.object({
  topicId: z.string(),
  reasoning: z.string(),
});

function scoreTopics(query) {
  return getTopics()
    .map((topic) => ({ topic, score: topic.matchQuery(query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

function pickTopicFromScores(scores) {
  if (scores.length === 0) {
    return null;
  }

  if (scores.length >= 2 && scores[0].score === scores[1].score) {
    return null;
  }

  if (scores[0].score >= 0.5) {
    return scores[0].topic;
  }

  return null;
}

async function routeWithAgent(query, topics) {
  const router = new Agent({
    name: 'Aurora Router',
    instructions: `You route user questions to the best Aurora topic.

Available topics:
${topics.map((topic) => `- ${topic.id}: ${topic.description}`).join('\n')}

Pick exactly one topic id. Use "general" when the question is not clearly about a specialized topic.`,
    outputType: RouteSchema,
  });

  const result = await run(router, query);
  const topicId = result.finalOutput?.topicId;
  return getTopicById(topicId) ?? getDefaultTopic();
}

export async function selectTopic(query, options = {}) {
  if (options.topicId) {
    const topic = getTopicById(options.topicId);
    if (!topic) {
      throw new Error(`Unknown topic "${options.topicId}".`);
    }
    return topic;
  }

  const forcedTopicId = process.env.AURORA_TOPIC;
  if (forcedTopicId) {
    const topic = getTopicById(forcedTopicId);
    if (!topic) {
      throw new Error(`Unknown AURORA_TOPIC "${forcedTopicId}".`);
    }
    return topic;
  }

  const scores = scoreTopics(query);
  const matchedTopic = pickTopicFromScores(scores);
  if (matchedTopic) {
    return matchedTopic;
  }

  if (scores.length === 0) {
    return getDefaultTopic();
  }

  const candidateTopics = [
    ...scores.map(({ topic }) => topic),
    getDefaultTopic(),
  ];

  options.onStatus?.('Routing topic... 🧠');
  return routeWithAgent(query, candidateTopics);
}

export async function runAurora(query, options = {}) {
  return runWithActionLog(
    async () => {
      const topic = options.topicId
        ? getTopicById(options.topicId)
        : await selectTopic(query, options);

      if (!topic) {
        throw new Error(`Unknown topic "${options.topicId}".`);
      }

      const onStatus = options.onStatus;

      if (query) {
        onStatus?.('Thinking... 🧠');
      } else if (options.serializedRunState) {
        onStatus?.('Continuing... 🧠');
      }

      const topicSkills = await loadTopicSkills(topic, { onStatus });
      const skills = [...topicSkills, ...(await loadSharedSkills(onStatus))];

      let mcpServers = [];

      try {
        const { tools: mcpTools, servers } = await loadTopicMcpTools(topic, {
          onStatus,
        });
        mcpServers = servers;

        const runOptions = {
          ...options,
          skills,
          tools: [...getSharedTools(), ...mcpTools],
        };

        const topicResult = await topic.run(query ?? '', runOptions);

        if (topicResult.pendingApproval) {
          const approvals = await enrichEmailApprovals(topicResult.approvals);

          for (const approval of approvals) {
            if (approval.tool === 'send_email') {
              logEmailApproval(approval);
            } else if (approval.tool === 'remember') {
              logFileApproval('remember', {
                path: 'memory',
                operation: 'remember',
                preview: await formatRememberPreview(approval.arguments),
              });
            } else if (isFileToolApproval(approval)) {
              logFileApproval(approval.tool, approval.arguments);
            }
          }

          return {
            status: 'approval_required',
            topic: topic.id,
            topicName: topic.name,
            approvals,
            runState: topicResult.serializedRunState,
            actions: options.actions ?? [],
          };
        }

        for (const action of extractActionsFromRunResult(topicResult.data)) {
          emitAction(action);
        }

        return {
          status: 'complete',
          topic: topic.id,
          topicName: topic.name,
          actions: options.actions ?? [],
          ...topicResult,
        };
      } finally {
        await closeMcpServers(mcpServers);
      }
    },
    {
      actions: options.actions ?? [],
      onAction: options.onAction,
    },
  );
}

function isFileToolApproval(approval) {
  if (approval.tool === 'remember') {
    return false;
  }

  const name = String(approval.tool ?? '').toLowerCase();
  const args = approval.arguments ?? {};

  return (
    name.includes('patch') ||
    name.includes('write') ||
    name.includes('file') ||
    Boolean(args.path ?? args.file ?? args.file_path)
  );
}

async function formatRememberPreview(args) {
  const content = await readMemory();
  return describeMemoryChange(content, args ?? {});
}
