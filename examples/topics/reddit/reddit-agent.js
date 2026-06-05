import { Agent, run } from '@openai/agents';
import { z } from 'zod';
import { runAgentWithApprovals } from '../../../lib/agent-run.js';
import { formatSkillsAsInstructions } from '../../../lib/topic-loader.js';
import {
  fetchRedditComments,
  formatCommentsForPrompt,
} from './reddit-fetch.js';
import { validateSongMentions } from './song-validation.js';

export const SongMentionSchema = z.object({
  artist: z.string().describe('Artist or band name as written in the comment'),
  song: z.string().describe('Song title as written in the comment'),
  commentIndex: z
    .number()
    .int()
    .positive()
    .describe('The [Comment N] number where this song appears'),
  quote: z
    .string()
    .describe(
      'Exact copied substring from that comment that mentions this artist and song',
    ),
});

export const SongListOutputSchema = z.object({
  songs: z.array(SongMentionSchema),
});

const SONG_EXTRACTION_INSTRUCTIONS = `You extract songs mentioned in Reddit comments.

Critical rules:
1. Use ONLY the comment text provided. Never use outside knowledge, genre assumptions, or the post title to add songs.
2. Every entry MUST appear verbatim in one comment. If you cannot copy an exact quote that mentions both artist and song, skip it.
3. Do NOT invent, infer, or complete missing song titles. Do NOT add famous songs by an artist unless that exact song is named in a comment.
4. Do NOT add songs because they "fit the theme" of the thread.
5. If a comment only names an artist or album without a specific song title, skip it.
6. Prefer missing real songs over including uncertain or guessed ones.
7. Include commentIndex and quote for every song so the entry can be verified.`;

export function createRedditAgent({ skills = [], tools = [] } = {}) {
  const skillInstructions = formatSkillsAsInstructions(skills);
  const baseInstructions = `You answer questions about Reddit posts.

For restaurant names and thread facts, use only the comment text in the user message.
For matching picks to the user's tastes, use the Food section in "What I know about you".
Do not invent restaurants that are not mentioned in the comments.`;

  const instructions = skillInstructions
    ? `${baseInstructions}\n\n${skillInstructions}`
    : baseInstructions;

  return new Agent({
    name: 'Reddit Assistant',
    instructions,
    tools,
  });
}

export function createSongExtractionAgent() {
  return new Agent({
    name: 'Reddit Song Extractor',
    instructions: SONG_EXTRACTION_INSTRUCTIONS,
    outputType: SongListOutputSchema,
  });
}

export function buildRedditPrompt(redditUrl, question, commentsText) {
  return `Read this Reddit post and answer the question using ONLY the comments below.

Post: ${redditUrl}

Comments:
${commentsText}

Question: ${question}`;
}

export function buildSongExtractionPrompt(redditUrl, commentsText) {
  return `Extract every song explicitly mentioned in these Reddit comments.

Post: ${redditUrl}

Comments:
${commentsText}

Return JSON only. For each song include artist, song, commentIndex, and an exact quote copied from that comment. Do not include songs that are not explicitly mentioned.`;
}

export async function askAboutRedditPost(redditUrl, question, options = {}) {
  const agent =
    options.agent ??
    createRedditAgent({
      skills: options.skills ?? [],
      tools: options.tools ?? options.mcpTools ?? [],
    });

  if (options.serializedRunState) {
    return runAgentWithApprovals(agent, null, options);
  }

  const comments = options.comments ?? (await fetchRedditComments(redditUrl));
  const commentsText =
    options.commentsText ?? formatCommentsForPrompt(comments);
  const prompt = buildRedditPrompt(redditUrl, question, commentsText);
  return runAgentWithApprovals(agent, prompt, options);
}

export async function listSongsFromRedditPost(redditUrl, options = {}) {
  const comments = options.comments ?? (await fetchRedditComments(redditUrl));
  const commentsText =
    options.commentsText ?? formatCommentsForPrompt(comments);
  const agent = options.agent ?? createSongExtractionAgent();
  const prompt = buildSongExtractionPrompt(redditUrl, commentsText);
  const result = await run(agent, prompt);

  const extracted = result.finalOutput?.songs ?? [];
  const { valid, rejected } = validateSongMentions(extracted, comments);

  return {
    songs: valid,
    rejected,
    comments,
    raw: extracted,
  };
}
