# Example topics

Reference implementations you can copy or register locally. They are **not enabled by default** — a fresh Aurora install ships with only the **general** topic.

## Enable an example

1. Copy the local registry stub if you have not already:

   ```bash
   cp lib/topics/registry.local.example.js lib/topics/registry.local.js
   ```

2. Import the topics you want in `lib/topics/registry.local.js`:

   ```js
   import { recipesTopic } from '../../examples/topics/recipes/index.js';
   import { redditTopic } from '../../examples/topics/reddit/index.js';

   export const localTopics = [recipesTopic, redditTopic];
   ```

3. Run Aurora as usual:

   ```bash
   npm start -- "Give me a recipe for chocolate chip cookies"
   npm start -- "What are people saying in https://www.reddit.com/r/example/comments/abc123/thread/"
   ```

## What's included

| Topic | Path | What it demonstrates |
| --- | --- | --- |
| **Recipes** | `examples/topics/recipes/` | Simple specialist: keyword routing, a skill file, and an agent |
| **Reddit** | `examples/topics/reddit/` | Custom data loading, structured extraction, and quote validation |

## Copy into your own topic

To build a permanent topic from an example:

```bash
cp -R examples/topics/recipes lib/topics/private/my-recipes
# or start from lib/topics/_template/
```

Edit `matchQuery`, skills, and `run`, then register via `registry.local.js` or add to `registry.js` if you intend to share it publicly.

## Tests

Example tests live next to each topic and run with the main suite:

```bash
npm test
```

The Reddit integration test (`reddit.integration.test.js`) calls the OpenAI API and fetches a live thread — it requires `OPENAI_API_KEY` in `.env`.

## Reddit notes

- **Comment coverage** — the fetcher paginates comments but may not retrieve every reply in very large threads.
- **Archive lag** — [arctic-shift](https://arctic-shift.photon-reddit.com) is a third-party archive; very new posts may have incomplete comment data.
- **Public posts only** — private or quarantined subreddits are not supported.
- **Song extraction** — structured JSON output validates each entry against the original comment text to reduce hallucinations.
