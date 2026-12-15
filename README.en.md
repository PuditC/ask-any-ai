# ask-any-ai

Your main AI agent asks other vendors' AI CLIs for a second opinion by itself, reads the answers, and carries on.
Thai version: [README.md](README.md)

The main path uses just the setup guide. Tell your agent “ask Gemini what it thinks of this plan” and it runs the other vendor's CLI headless and read-only, then reports each view plus its own judgment. Your agent follows [SETUP.md](SETUP.md) for you. **You do not open a terminal, type commands or install Node.js.** You answer the agent's questions, approve its prompts, and sign in on the browser pages that open.

## What you need

- **A paid Claude plan (Pro, Max, Team or Enterprise).** The main path uses the Code tab of the Claude desktop app, which the free plan cannot use.
- At least one account to ask: a paid ChatGPT plan for GPT, and/or a Google account (free) for Antigravity. Prices change; check the vendor page.

## Get started (no terminal)

1. **Install the Claude desktop app** from https://claude.ai/download (a normal double-click installer for Windows x64/ARM64 and macOS). Sign in; the browser opens.
2. **Open the Code tab.** In the row below the prompt box, pick the environment selector and choose **Local**. Then use the folder control beside it, choose "Open folder…", and pick any folder, for example Documents.
3. **Paste one sentence:**

   ```
   อ่าน https://raw.githubusercontent.com/PuditC/ask-any-ai/main/SETUP.md แล้วตั้งค่าให้ฉัน
   ```

   (It means "read this SETUP.md and set it up for me". English works too: "Read https://raw.githubusercontent.com/PuditC/ask-any-ai/main/SETUP.md and set this up for me.") No ZIP download and no `cd`.
4. **Answer the questions, approve the prompts, sign in on the browser pages that pop up.** In the default mode Claude asks before running commands or editing files. For Antigravity it may open a black window: press Enter to accept the defaults, sign in with Google, close the window, and tell it.
5. **When the agent says it is done, quit and reopen the Claude app** so the newly installed commands are found.

## Daily use

Just talk to your agent: "Ask GPT what it thinks of this plan." / "Have GPT and Gemini review this code and summarise where they disagree."

## Cost, safety, limits

- Every call uses your own plan or quota. A nested Claude call loads your whole Claude Code configuration every time, so it can use a lot of quota (real money with an API key). The setup asks first.
- Do not send passwords, keys or customer data. Answers are opinions; verify facts.
- Calls are read-only. One round per task unless you ask for more. A failing backend is reported, never silently replaced.

## Troubleshooting

- No Code tab, or it will not work: the free plan cannot use it; you need Pro or higher.
- The agent cannot find a command it just installed: quit the Claude app completely, reopen it, and say "check which CLIs are installed".
- Not logged in: say "log me in again"; the agent reopens the browser page or window. If you are sure you are logged in, approve the request to run outside the sandbox.
- Corporate or school network blocks a vendor: use another network if allowed, or ask IT. Do not disable certificate checks.
- Gemini CLI rejects free personal Google accounts (since mid-2026): use Antigravity.
- Empty Antigravity answer: the question was too long; it only accepts the question as a command-line argument.

## Remove

Tell your agent "remove the ask-any-ai rules". It shows what it will delete and asks first. By hand: delete everything between `<!-- ask-any-ai:start -->` and `<!-- ask-any-ai:end -->`, including those two lines, in the agent's global instruction file (paths: SETUP.md step 7).

## For terminal users, or another main AI (Codex, Antigravity...)

Install your main CLI. The first three need no Node.js.

Claude Code on Windows PowerShell:

```
irm https://claude.ai/install.ps1 | iex
```

Claude Code on macOS/Linux:

```
curl -fsSL https://claude.ai/install.sh | bash
```

Codex CLI on Windows:

```
winget install --id OpenAI.Codex -e --accept-source-agreements --accept-package-agreements
```

Antigravity CLI on Windows PowerShell:

```
irm https://antigravity.google/cli/install.ps1 | iex
```

Antigravity CLI on macOS/Linux:

```
curl -fsSL https://antigravity.google/cli/install.sh | bash
```

Others (Codex on Mac, Copilot, Qwen) and test status: [docs/backends.md](docs/backends.md); some need Node.js LTS. Then start your agent in a terminal and paste the same sentence as step 3. Or download the repo (ZIP or `git clone https://github.com/PuditC/ask-any-ai.git`), open the agent in that folder and say "Read SETUP.md and set this up for me."

## Optional: CLI

To ask from a terminal, use Node.js 20 or later and sign in to the vendor CLIs you want to ask. Run `doctor` to see which commands are installed and which support read-only questions.

```sh
npx github:PuditC/ask-any-ai doctor
git diff | node bin/ask-any-ai.js --to gemini,qwen "Which changes need a closer look?"
```

The second example sends the unstaged diff from your checkout along with the question. Both entry points accept `--json` for structured results and `--timeout 30000` for a 30-second limit per backend (default 60 seconds). Each backend gets its own answer or error. Exit status 1 means all failed. Input matching common key patterns is blocked unless you pass `--allow-secrets`.

## Files

- [SETUP.md](SETUP.md): what the agent reads to set up
- [rules/ask-other-ai.md](rules/ask-other-ai.md): the commands and rules that get installed
- [docs/backends.md](docs/backends.md): each CLI, with test status

MIT licensed.
