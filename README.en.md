# ask-any-ai

Your main AI agent asks other vendors' AI CLIs for a second opinion by itself, reads the answers, and carries on.
Thai version: [README.md](README.md)

This repo is docs only. There is no program to run, no Python and no Ollama needed. You never type an "ask" command: you tell your agent "ask GPT what it thinks of this plan" and it runs the other vendor's CLI headless and read-only, then reports each view plus its own judgment.

## What you need

- One AI CLI as your main agent, and at least one other AI CLI to ask (the setup can install it for you, with your yes).
- Node.js LTS (https://nodejs.org/en/download) if the CLIs you pick install through npm.

## Step 1. Install your first AI CLI

| CLI | Install (Windows) | Install (Mac) | Log in | Paid? |
|---|---|---|---|---|
| Claude Code | `npm install -g @anthropic-ai/claude-code` | same | run `claude` | Claude Pro/Max or API key |
| Codex CLI | `npm install -g @openai/codex` | same | `codex login` | paid ChatGPT plan or API key |
| Antigravity CLI | `irm https://antigravity.google/cli/install.ps1 \| iex` | `curl -fsSL https://antigravity.google/cli/install.sh \| bash` | run `agy` | personal Google account, weekly free quota |
| GitHub Copilot CLI | `npm install -g @github/copilot` | same | run `copilot`, then `/login` | needs Copilot |
| Qwen Code | `npm install -g @qwen-code/qwen-code@latest` | same | run `qwen` | depends on sign-in |

No paid account? Start with Antigravity. More backends and their test status: [docs/backends.md](docs/backends.md).

## Step 2. Get this repo

Download ZIP from https://github.com/PuditC/ask-any-ai (green Code button), or `git clone https://github.com/PuditC/ask-any-ai.git`.

## Step 3. Let your agent set it up

Open a terminal in the repo folder, start your AI agent, and paste exactly:

```
อ่าน SETUP.md แล้วตั้งค่าให้ฉัน
```

(That means "read SETUP.md and set it up for me". The agent answers in your language; you can also write it in English: "Read SETUP.md and set this up for me.") [SETUP.md](SETUP.md) tells the agent to detect what is installed, ask which accounts you have, install only after your yes, have you log in in a separate window, smoke-test each backend with "Reply with exactly: OK", and finally show you the rules text and ask before writing it into the agent's global instruction file between `<!-- ask-any-ai:start -->` and `<!-- ask-any-ai:end -->`.

## Step 4. Daily use

Just talk to your agent:

- "Ask GPT what it thinks of this plan."
- "Have Gemini and Claude review this code and summarise where they disagree."

## Cost, safety, limits

- Every call uses your own plan or quota. A nested Claude call loads your whole Claude Code configuration every time, so it can use a lot of quota (real money with an API key). The setup asks before enabling it.
- Do not send passwords, keys or customer data. Answers are opinions; verify facts.
- Calls are read-only. One round per task unless you ask for more. A failing backend is reported, never silently replaced.

## Troubleshooting

- command not found: open a new terminal; ask your agent to check which CLIs are installed.
- not logged in: run the login command from the table in a separate terminal window.
- Corporate or school network blocks a vendor: use another network if allowed, or ask IT. Do not disable certificate checks.
- Gemini CLI rejects free personal Google accounts (since mid-2026): use Antigravity.
- Empty Antigravity answer: the question was too long; it only accepts the question as a command-line argument.

## Remove

Delete everything between `<!-- ask-any-ai:start -->` and `<!-- ask-any-ai:end -->`, including those two lines, in the agent's global instruction file (paths: SETUP.md step 7).

MIT licensed.
