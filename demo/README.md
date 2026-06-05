# README demo (fake session)

Record screenshots or a short clip **without** calling OpenAI, Reddit, or SMTP.

## Terminal setup

- Width: ~100–110 columns
- Font: 14–16pt monospace (SF Mono, JetBrains Mono, etc.)
- Dark theme with good contrast
- Optional: split pane — terminal left, `demo/memory-for-screenshot.md` open right

## Run the scripted session

```bash
npm run demo
```

Press **Enter** at each pause to advance. Stop when the frame looks good.

Timed mode (for a short screen recording):

```bash
npm run demo -- --auto
# slower: DEMO_BEAT_MS=2000 npm run demo -- --auto
```

## Best frames to capture

| Pause | What to show |
| --- | --- |
| After command | Full one-liner: Reddit URL + memory + email |
| After first reply | stdout picks + stderr `Aurora ·` lines |
| At `Approve? (y/n)` | **Hero shot** — email preview + approval |

## Optional second screenshot

Open `demo/memory-for-screenshot.md` — shows **Food** + **Contacts** loaded from local markdown (not the cloud).

Caption idea:

> Reddit comments + your local memory + email — nothing sends until you approve.

## README embed (after you export PNGs)

```markdown
![Aurora routes Reddit, reads local memory, and asks before email](docs/demo-approval.png)
```

Put exported images in `docs/` when ready. The README uses `docs/demo-approval.png`.
