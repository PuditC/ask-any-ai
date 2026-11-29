# Backends

Reference for the AI CLIs this repo knows. Checked 2026-11-29. The exact commands that get installed for your agent are in [rules/ask-other-ai.md](../rules/ask-other-ai.md).

Status:

- **tested**: run on a real machine on 2026-11-29 and returned a real answer.
- **docs-only**: flags confirmed from the vendor's official docs or `--help`, not run end to end.
- **experimental**: at least one part (flag, install line or login command) could not be confirmed from an official source. Treat it as a starting point.

"Free or paid" can change at any time; check the vendor page before signing up.

## Table

| id | CLI | Install (official) | Login | Headless read-only command | Global rules file | Free or paid | Status | Source |
|---|---|---|---|---|---|---|---|---|
| `gpt` | Codex CLI | `npm install -g @openai/codex` (Win and Mac) | `codex login` | `codex exec -s read-only --skip-git-repo-check --ephemeral -o FILE -` (prompt on stdin, answer read from FILE) | `~/.codex/AGENTS.md` | needs a paid ChatGPT plan or an API key | tested | https://developers.openai.com/codex/cli |
| `antigravity` | Antigravity CLI (`agy`) | Win: `irm https://antigravity.google/cli/install.ps1 \| iex`; Mac: `curl -fsSL https://antigravity.google/cli/install.sh \| bash` (or `brew install --cask antigravity-cli`) | run `agy` (opens the browser) | `agy -p "PROMPT" --output-format json --mode plan` (argv only; answer in JSON `response`) | `~/.gemini/GEMINI.md` | personal Google account works, weekly free quota | tested | https://antigravity.google |
| `claude` | Claude Code | `npm install -g @anthropic-ai/claude-code` (Win and Mac); a native installer is also offered on the official page | run `claude` | `claude -p --output-format text --tools "" --no-session-persistence` (prompt on stdin) | `~/.claude/CLAUDE.md` | needs Claude Pro/Max or an API key; nested calls can be costly | tested (JSON mode run; text mode is the documented default) | https://docs.claude.com/en/docs/claude-code/overview |
| `gemini` | Gemini CLI | `npm install -g @google/gemini-cli` (Win and Mac) | run `gemini` | `gemini -p "Answer the request given on stdin." --approval-mode plan -o json --skip-trust` (prompt on stdin; answer in JSON `response`) | `~/.gemini/GEMINI.md` | free personal Google accounts are rejected (use Antigravity); API key or work account needed | docs-only (the test account was rejected, so no live answer) | https://github.com/google-gemini/gemini-cli |
| `copilot` | GitHub Copilot CLI | `npm install -g @github/copilot` (Win and Mac) | run `copilot`, then `/login` | `copilot -s -p "PROMPT"` (argv only; stdin ignored with `-p`) | `~/.copilot/copilot-instructions.md` | needs GitHub Copilot (limited free plan for some accounts) | docs-only | https://docs.github.com/en/copilot/how-tos/copilot-cli/automate-copilot-cli/run-cli-programmatically |
| `qwen` | Qwen Code | `npm install -g @qwen-code/qwen-code@latest` (Win and Mac) | run `qwen` | `qwen -p "Answer the request given on stdin." --approval-mode plan` (prompt on stdin) | `~/.qwen/QWEN.md` | depends on the sign-in method | docs-only | https://qwenlm.github.io/qwen-code-docs/en/users/features/headless/ |
| `cursor` | Cursor CLI | Mac: `curl https://cursor.com/install -fsS \| bash`; Win: `irm 'https://cursor.com/install?win32=true' \| iex` | `cursor-agent login` | `cursor-agent -p --trust --output-format text "PROMPT"` (no `--force`, so no file changes) | none confirmed: use a project-level `AGENTS.md` | needs a Cursor account (limited free plan) | experimental (headless flags documented; install and login lines not confirmed on an official page) | https://cursor.com/docs/cli/headless |
| `opencode` | OpenCode | `npm install -g opencode-ai` | `opencode auth login` | `opencode run "PROMPT"` | none confirmed | depends on the model provider | experimental (`run` documented; package name and login not confirmed) | https://opencode.ai/docs/cli/ |
| `amp` | Amp | `npm install -g @sourcegraph/amp` | `amp login` | `amp -x` (prompt on stdin) | none confirmed | depends on the Amp plan | experimental (`-x` documented; package name and login not confirmed) | https://ampcode.com/docs/cli/execute-mode |

All npm installs need Node.js (https://nodejs.org/en/download, LTS). Antigravity and Cursor do not.

## Things learned while testing

- **agy** ignores stdin in `-p` mode, and in headless plan mode it cannot read a file you point it at (the read_file call is auto-denied and `response` comes back empty). The whole question must be in the `-p` argument. Windows allows about 32000 characters for a real `.exe`, so keep it under about 20000. `--output-format json` returns a usable `response`; text mode can return empty output on Windows.
- **Codex** `-o FILE` writes only the final message, which is why it is used instead of reading stdout.
- **Gemini CLI** accounts: since mid-2026 free personal Google accounts get an `IneligibleTierError` and are pointed to Antigravity.
- **Windows .cmd shims** (most npm CLIs) cap the command line at 8191 characters and re-parse special characters, so prefer stdin for long prompts where the CLI supports it.
- **PowerShell 5.1** needs `$OutputEncoding` set to UTF-8 (no BOM) before piping non-ASCII text to a native program, otherwise Thai text arrives garbled.

## Appendix: Ollama (optional)

Free and private (nothing leaves the machine), but it needs a reasonably strong computer and a download of several GB per model, and small models are much weaker than the cloud ones. Not needed for this repo.

- Install: https://ollama.com/download
- Pull a model once, for example `ollama pull llama3.2`.
- Ask: `ollama run MODEL "your question"`, or from a file in bash `ollama run MODEL < "$P"`.
- Source: https://ollama.com
- Status: tested (the `ollama run` form was not run in this redesign; the HTTP API was tested earlier). Treat as docs-only for the CLI form.
