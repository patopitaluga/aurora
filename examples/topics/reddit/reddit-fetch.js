const ARCTIC_SHIFT_API =
  'https://arctic-shift.photon-reddit.com/api/comments/search';

export function parseRedditPostId(url) {
  const match = url.match(/\/comments\/([a-z0-9]+)/i);
  if (!match) {
    throw new Error(`Could not parse Reddit post ID from URL: ${url}`);
  }
  return `t3_${match[1]}`;
}

export async function fetchRedditComments(redditUrl, options = {}) {
  const linkId = parseRedditPostId(redditUrl);
  const limit = options.limit ?? 100;
  const maxPages = options.maxPages ?? 10;
  const comments = [];

  let before;
  for (let page = 0; page < maxPages; page += 1) {
    const url = new URL(ARCTIC_SHIFT_API);
    url.searchParams.set('link_id', linkId);
    url.searchParams.set('limit', String(limit));
    if (before !== undefined) {
      url.searchParams.set('before', String(before));
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch Reddit comments (${response.status} ${response.statusText})`,
      );
    }

    const payload = await response.json();
    const batch = payload.data ?? [];
    if (batch.length === 0) {
      break;
    }

    comments.push(...batch);
    before = batch.at(-1)?.created_utc;

    if (batch.length < limit) {
      break;
    }
  }

  return comments
    .filter((comment) => comment.body && comment.body !== '[deleted]')
    .map((comment) => ({
      author: comment.author,
      score: comment.score,
      body: comment.body.trim(),
    }));
}

export function formatCommentsForPrompt(comments) {
  if (comments.length === 0) {
    return '(No comments were retrieved for this post.)';
  }

  return comments
    .map(
      (comment, index) =>
        `[Comment ${index + 1}] u/${comment.author} (score: ${comment.score})\n${comment.body}`,
    )
    .join('\n\n---\n\n');
}
