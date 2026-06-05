# Aurora

A topic-aware CLI orchestrator. Aurora routes your question to the right specialist — each with its own skills, MCP servers, and context loaders. The default install ships with a **general** topic; you add specialists locally or enable the bundled **examples**.

The **CLI is the primary interface**. A web UI and Electron shell exist for experimentation but are not as fully featured (no multi-turn REPL, limited approval UX).

![Aurora routes Reddit, reads local memory, and asks before email](docs/demo-approval.png)

## Contents

- [Requirements](#requirements)
- [Setup](#setup)
- [Usage (CLI)](#usage-cli)
  - [Interactive follow-ups](#interactive-follow-ups)
  - [General questions](#general-questions)
  - [Email (optional)](#email-optional)
  - [Example topics](#example-topics)
- [Experimental interfaces](#experimental-interfaces)
- [Tests](#tests)
- [How it works](#how-it-works)
- [Adding a new topic](#adding-a-new-topic)
- [Keeping skills and topics private](#keeping-skills-and-topics-private)
- [Project structure](#project-structure)
- [Notes](#notes)
- [License](#license)

## Requirements

- [Node.js](https://nodejs.org/) 20+ (uses native `--env-file` and `--test`)
- An [OpenAI API key](https://platform.openai.com/api-keys)

## Setup

Install dependencies:

```bash
npm install
```

Create your environment file from the example:

```bash
cp .env.example .env
```

Edit `.env` and set your API key:

```env
OPENAI_API_KEY=sk-...
```

`.env` is gitignored. Do not commit it.

## Usage (CLI)

Run the CLI with any question:

```bash
npm start -- "<your question>"
```

The `--` is required so npm passes the arguments through to the script.

Aurora picks a topic automatically. You can force one with `AURORA_TOPIC`:

```bash
AURORA_TOPIC=general npm start -- "Explain how DNS resolution works"
```

Side-effecting tools (such as email) log progress to stderr as `Aurora · …` lines while the assistant reply goes to stdout.

### Interactive follow-ups

When Aurora asks a clarifying question, the CLI prompts for another line in the same session (requires an interactive terminal):

```bash
npm start -- "Draft an email to dad about dinner"
> yes, make it casual
```

If stdin is not a TTY (piped input), Aurora prints one reply and exits.

### General questions

Every question goes through the **general** topic unless a registered specialist matches confidently:

```bash
npm start -- "Explain how DNS resolution works"
```

Add your own topics under `lib/topics/private/` or enable the bundled examples (see below).

### Email (optional)

When SMTP variables are set in `.env`, all topics receive a `send_email` tool. Sends require your approval in the CLI before the message goes out.

### Memory (remember)

Every topic can save facts for future conversations with the `remember` tool. Say things like “remember my rent is $700” or “save Juan’s email as juan@example.com”. Aurora shows a preview and asks for approval before writing.

Memory is stored in a local markdown file (default: `lib/topics/private/memory/memory.md`, gitignored). It is injected into every agent as **What I know about you** — separate from any topic-specific skills.

Copy the starter template:

```bash
mkdir -p lib/topics/private/memory
cp lib/memory.example.md lib/topics/private/memory/memory.md
```

Override the path with `MEMORY_PATH` in `.env` if you prefer another location.

Human-only notes in memory or skill files can use HTML comments (`<!-- ... -->`). Aurora strips them before sending content to the model, so they cost no tokens.

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=you@gmail.com
```

Contacts are resolved from the `## Contacts` section in your memory file (see `.env.example` for the default path). Example:

```markdown
## Contacts

- me: you@gmail.com
- dad: dad@example.com
```

### Example topics

The repository includes reference topics under `examples/topics/` (recipes, Reddit). They are **not enabled by default**. To use them, register in `lib/topics/registry.local.js`:

```js
import { recipesTopic } from '../../examples/topics/recipes/index.js';
import { redditTopic } from '../../examples/topics/reddit/index.js';

export const localTopics = [recipesTopic, redditTopic];
```

See [examples/README.md](examples/README.md) for details, usage, and what each example demonstrates.

## Experimental interfaces

These wrap the same orchestrator but are **not the supported primary workflow** today.

| Command | What it does |
| --- | --- |
| `npm run web:experimental` | Serves a minimal web UI at `http://127.0.0.1:3000` (`AURORA_PORT` to override) |
| `npm run app:experimental` | Opens the web UI in a small Electron window docked at the bottom of the screen |

Limitations compared to the CLI:

- Single-turn queries (no interactive REPL follow-ups)
- Approval UX is web-form based and may lag behind CLI behavior
- Electron adds a desktop dependency and is mainly a launcher for the web server

Use `npm start` for day-to-day use. Try the experimental scripts when you want a GUI prototype.

## Tests

Run the full test suite:

```bash
npm run test
```

This runs core tests plus example topic tests under `examples/`:

- **Orchestrator tests** — topic routing to the general topic
- **Conversation tests** — follow-up detection heuristics
- **Contacts / action-log / agent-run tests** — email resolution and approval helpers
- **Example topic tests** — recipes routing, Reddit URL parsing, song validation, and (optionally) a live Reddit integration test

The Reddit integration test requires `OPENAI_API_KEY` in `.env`, network access, and may take 10–30 seconds.

## How it works

1. **Route** — `lib/orchestrator.js` scores each registered topic against your question. Clear matches are picked immediately; ambiguous questions fall back to a small routing agent. Unmatched questions use the **general** topic.
2. **Load topic resources** — `lib/topic-loader.js` reads topic skills and connects any declared MCP servers into agent tools.
3. **Run the topic** — each registered topic owns its prompts, context fetching, and output shape.
4. **Approvals** — tools that can send email or modify files pause for human approval (`lib/agent-run.js`, `lib/cli-approvals.js`).

### General topic

- **Fallback** — `lib/topics/general/` handles questions that do not match a specialized topic.
- **Shared tools** — when SMTP is configured, `lib/shared-tools.js` exposes `send_email` to every topic.

## Adding a new topic

The repository ships a copy-paste template at `lib/topics/_template/`. Register topics in `lib/topics/registry.local.js` (gitignored) or in `lib/topics/registry.js` if you intend to share them publicly. Reference implementations live under `examples/topics/`.

### 1. Topic module

Each topic is a folder with at least:

- `index.js` — topic definition (`id`, `name`, `description`, `matchQuery`, `skills`, `mcp`, `run`)
- `agent.js` — builds the OpenAI agent (optional but typical)
- `skills/*.md` — markdown instructions loaded into the prompt

Copy the template:

```bash
cp -R lib/topics/_template lib/topics/private/personal-finance
```

Edit `lib/topics/private/personal-finance/index.js` — set `id`, `name`, `description`, and keyword scoring in `matchQuery`. Point `skills` at your markdown files in the same folder.

Register without committing private code:

```bash
cp lib/topics/registry.local.example.js lib/topics/registry.local.js
```

Then in `lib/topics/registry.local.js`:

```js
import { personalFinanceTopic } from './private/personal-finance/index.js';

export const localTopics = [personalFinanceTopic];
```

(`registry.local.js` is gitignored; only `registry.local.example.js` is tracked.)

### 2. Example: personal budgets and economy

After copying the template to `lib/topics/private/personal-finance/`, adjust routing and skills.

**`matchQuery`** — boost score when the question sounds like personal finance:

```js
matchQuery(query) {
  let score = 0;

  if (
    /\b(budget|budgets|savings|expense|expenses|income|debt|mortgage|rent|invest|investment|401k|ira|tax|taxes|paycheck|net worth|emergency fund)\b/i.test(
      query,
    )
  ) {
    score += 0.85;
  }

  if (/\bhow (?:much|do i) (?:save|spend|allocate)\b/i.test(query)) {
    score += 0.7;
  }

  return Math.min(score, 1);
},
```

**Memory file** (gitignored at `lib/topics/private/memory/memory.md`) — contacts, preferences, and any facts you ask Aurora to remember:

```markdown
## Contacts

- me: you@example.com

## Notes

- Monthly take-home: …
- Rent: …
```

Aurora loads this into every topic automatically. Use the `remember` tool (via conversation) to update it.

**Run:**

```bash
AURORA_TOPIC=personal-finance npm start -- "How much should I put toward savings this month?"
```

Or ask naturally; if routing is confident, Aurora picks the topic without `AURORA_TOPIC`.

### 3. Shared topics in the repository

To add a topic everyone can use (no private data):

1. Copy `lib/topics/_template/` to `lib/topics/<topic-id>/`, or start from an example under `examples/topics/`.
2. Implement `matchQuery`, `run`, and skills.
3. Import and append the topic in `lib/topics/registry.js`.

Topic object fields:

| Field | Purpose |
| --- | --- |
| `id`, `name`, `description` | Routing and CLI errors |
| `matchQuery(query)` | Score from `0` to `1`; highest clear match wins |
| `skills` | String paths, `{ name, path }`, or inline `{ name, content }` |
| `mcp` | Optional MCP server configs for `topic-loader.js` |
| `run(query, options)` | Uses `options.skills` and `options.mcpTools` from the orchestrator |

## Keeping skills and topics private

Some topics carry sensitive context (salary, debts, account layout, medical notes). Aurora does not need a separate “private mode” — keep those files out of git and load them by path.

### Option A — private skills only

Keep the topic code public (or in `private/`) but store personal markdown outside the repo or in a gitignored path:

```js
import { homedir } from 'node:os';
import { join } from 'node:path';

skills: [
  join(__dirname, 'skills', 'public-format.md'),
  join(homedir(), '.aurora', 'skills', 'personal-budget.md'),
],
```

Only commit generic instructions (format, tone, disclaimers). Never commit `~/.aurora/` or files under `lib/topics/private/`.

### Option B — entire topic in `lib/topics/private/` (recommended)

Put the full topic — `index.js`, `agent.js`, and all skills — under `lib/topics/private/<topic-id>/`. That directory is **gitignored by default**. The repository keeps `lib/topics/_template/` as the only scaffold to copy from; your real topics stay on your machine.

Workflow:

1. `cp -R lib/topics/_template lib/topics/private/<topic-id>`
2. Fill in skills with your personal context.
3. Register via `lib/topics/registry.local.js` (copy from `registry.local.example.js`).

You can maintain several private topics in one folder tree; only the template, the general topic, and `examples/` are pushed to GitHub by default.

### What stays in the repository

| Path | Committed? |
| --- | --- |
| `lib/topics/_template/` | Yes — copy source |
| `lib/topics/general/` | Yes — default topic |
| `examples/topics/` | Yes — reference implementations |
| `lib/topics/private/` | No — your topics and skills |
| `lib/topics/registry.local.js` | No — local topic registration |
| `lib/topics/registry.local.example.js` | Yes — shows the registration pattern |

## Project structure

```
aurora/
├── index.ts                      # CLI entry point (primary)
├── lib/
│   ├── orchestrator.js           # Topic routing and execution
│   ├── topic-loader.js           # Skills + MCP loading
│   ├── cli-repl.js               # Interactive CLI conversation loop
│   ├── cli-approvals.js          # Terminal approval prompts
│   ├── agent-run.js              # Agent runs with approval interruptions
│   ├── action-log.js             # Structured action events during runs
│   ├── shared-tools.js           # Cross-topic tools (send_email)
│   ├── contacts.js               # Contact resolution from personal skills
│   ├── conversation.js           # Follow-up detection heuristics
│   ├── web-server.js             # Experimental web UI server
│   └── topics/
│       ├── registry.js               # Default topics + optional localTopics
│       ├── registry.local.example.js # Copy to registry.local.js (gitignored)
│       ├── _template/                # Copy to start a new topic (committed)
│       ├── private/                  # Your topics (gitignored; not in clone)
│       └── general/
├── examples/
│   └── topics/                   # Optional reference topics (recipes, reddit)
├── docs/
│   └── demo-approval.png         # README screenshot (CLI approval flow)
├── web/                          # Experimental static UI (served by web-server)
├── electron/                     # Experimental desktop shell
└── test/
    ├── orchestrator.test.js
    ├── conversation.test.js
    ├── contacts.test.js
    ├── action-log.test.js
    └── agent-run.test.js
```

## Notes

- **API costs** — tests and CLI calls use the OpenAI API and incur usage charges.
- **Example topics** — Reddit-specific notes (comment coverage, archive lag) are in [examples/README.md](examples/README.md).
- **Experimental UIs** — prefer the CLI; web and Electron may change or be removed.

## License

ISC
