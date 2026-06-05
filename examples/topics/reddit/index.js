import {
  askAboutRedditPost,
  listSongsFromRedditPost,
} from './reddit-agent.js';
import { buildTopicRunResult } from '../../../lib/topic-run-result.js';

const REDDIT_URL_PATTERN =
  /https?:\/\/(?:[a-z]+\.)?reddit\.com\/[^\s]+/i;

export function extractRedditUrl(query) {
  const match = query.match(REDDIT_URL_PATTERN);
  return match?.[0]?.replace(/[),.!?]+$/, '');
}

export function extractRedditQuestion(query, redditUrl) {
  const question = query.replace(redditUrl, '').trim();
  return (
    question ||
    'Summarize the post and highlight the most interesting comments.'
  );
}

export const redditTopic = {
  id: 'reddit',
  name: 'Reddit',
  description:
    'Answer questions about Reddit posts and extract structured data from comment threads',

  skills: [
    {
      name: 'reddit-grounding',
      content: `Use the provided Reddit comments for restaurant names and what commenters said about them.

Use "What I know about you" (especially Food) to personalize which recommendations fit the user.

Do not add restaurants or facts that are not supported by the comments or memory.`,
    },
  ],

  // Reddit context is loaded via arctic-shift fetch instead of MCP tools.
  mcp: [],

  matchQuery(query) {
    if (extractRedditUrl(query)) {
      return 1;
    }

    if (/\breddit\b/i.test(query)) {
      return 0.6;
    }

    return 0;
  },

  async run(query, options = {}) {
    if (options.serializedRunState) {
      const runResult = await askAboutRedditPost(null, null, options);
      return buildTopicRunResult(runResult);
    }

    const redditUrl = extractRedditUrl(query);
    if (!redditUrl) {
      throw new Error('Reddit topic requires a Reddit post URL in your question.');
    }

    const question = extractRedditQuestion(query, redditUrl);
    const wantsSongList = /\bsongs?\b/i.test(question);

    if (wantsSongList) {
      const { songs, rejected } = await listSongsFromRedditPost(
        redditUrl,
        options,
      );

      return {
        mode: 'song-extraction',
        output: JSON.stringify(
          { songs, rejectedCount: rejected.length },
          null,
          2,
        ),
        data: { songs, rejected },
      };
    }

    const runResult = await askAboutRedditPost(redditUrl, question, options);
    return buildTopicRunResult(runResult);
  },
};
