# SETUP.md (instructions for the AI agent)

You are an AI coding agent (Claude Code, Codex, Antigravity, Copilot CLI, Qwen Code or similar). The user asked you to read this file and set up "ask-any-ai". Goal: after setup, you can ask OTHER vendors' AI CLIs for a second opinion by running them in headless, read-only mode, read the answer yourself, and keep working.

**Talk to the user in the language they write to you in** (the user is probably writing Thai or English). Keep each message short and plain: the user may be a beginner who has never used a terminal. Explain what a step does before you do it.

Hard rules for the whole setup:

- Never skip a consent step. Install software, edit a file, or run a login only after an explicit yes.
- Never print, store or forward secrets (keys, tokens, passwords, contents of auth files).
- Do not use `sudo`, do not change PATH or system settings, and do not install anything globally unless the user said yes to that exact command.
- If something fails, say what failed in one or two sentences and ask what to do. Do not try to bypass a network block or disable certificate checks.
- Use the files in this repo as the source of truth: `docs/backends.md` (install, login, flags, status) and `rules/ask-other-ai.md` (the exact commands and the block to install).

## Step 1. Identify yourself and the machine

Work out which agent you are, the operating system, and the shell (bash/zsh or PowerShell). Tell the user in one line. You will not ask yourself later, so remember which backend is you.

## Step 2. See what is already installed

For every CLI listed in `docs/backends.md`, run its `--version` (for example `codex --version`, `agy --version`, `claude --version`, `gemini --version`, `copilot --version`, `qwen --version`) and also `node -v`. A "command not found" usually means not installed, but a sandboxed shell can have a shorter PATH than the user's own terminal. If a CLI the user expects is reported missing, ask them to run `<cli> --version` in their own terminal before treating it as not installed. Report a short list: installed / not installed.

## Step 3. Ask which accounts the user has

Ask, as a numbered list, which of these the user already has (they can answer with several numbers, or "none"):

1. ChatGPT paid plan (Plus, Pro, Business)  -> backend `gpt` (Codex CLI)
2. A Google account (free is fine)  -> backend `antigravity`
3. Claude paid plan (Pro, Max)  -> backend `claude`
4. GitHub Copilot  -> backend `copilot`
5. Something else (Qwen, Cursor, OpenCode, Amp, an API key)  -> see `docs/backends.md`
6. None of these

Recommend accordingly:

- Never recommend the backend that is you.
- If the user has no paid account: recommend `antigravity` (works with a personal Google account, weekly free quota).
- Gemini CLI no longer accepts free personal Google accounts; recommend `antigravity` instead unless the user has an API key or a work account. For a user with only a personal Google account, do not install or smoke-test `gemini`, and leave it out of the block even if `gemini --version` works.
- `claude` as a target can use a lot of quota: every nested call loads the user's whole Claude Code configuration, so on a heavily configured machine even a one-line question is costly (real money with an API key). Say so before enabling it.
- Ollama is optional and only worth it for private material on a strong machine; do not push it (see the appendix in `docs/backends.md`).

## Step 4. Install what is missing (with consent)

For each backend the user wants that is not installed:

1. If the install command uses npm and `node -v` / `npm -v` failed, explain that Node.js is needed, give https://nodejs.org/en/download (LTS), and pause this backend until the user has installed it and opened a new terminal.
2. Show the official install command for the user's OS from `docs/backends.md` and say what it does.
3. Ask "Run this now? (yes/no)". Run it only after an explicit yes. If the user says no, skip that backend.
4. Re-run `--version`. If the command is still not found, the user probably needs to open a new terminal window; tell them so.

## Step 5. Login

Logins open a browser and often need interactive input, so do not run them yourself. For each installed backend that needs login, tell the user the exact login command from `docs/backends.md`, ask them to run it in a SEPARATE terminal window, finish the browser sign-in, and tell you when done. Wait for them.

## Step 6. Smoke test

For each backend, run the exact headless read-only command for the user's shell from `rules/ask-other-ai.md`, with the prompt `Reply with exactly: OK` (write it to the temp prompt file first, as the rules describe). Remember:

- Allow up to about a minute per call. The tests may run in parallel.
- Run these commands with the user's normal home folder and environment (do not change HOME, USERPROFILE or CODEX_HOME), because each CLI keeps its login there.
- If you run commands inside a sandbox (for example Codex's default workspace-write sandbox), the other CLI usually cannot read its own login folder and will look "not logged in" or "access denied". Do not report that as a login problem. Ask the user's approval to run the command outside your sandbox (escalated), explain why in one sentence, and retry once.
- A backend passes only if the clean answer is `OK` (for `agy` and `gemini`, the JSON `response` field).
- Do NOT smoke-test `claude` unless the user said yes to the cost.
- On failure, show the last few lines of the error, say whether it looks like "not logged in", "network blocked" or something else, and keep that backend out of the block. A corporate network may block some vendors; that is the user's network, so just report it.

Report a pass/fail table.

## Step 7. Write the rules block into your GLOBAL instruction file

Use the file for the agent you are:

| Agent | Global instruction file | Verified | Source |
|---|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` | yes | https://docs.claude.com/en/docs/claude-code/memory |
| Codex CLI | `~/.codex/AGENTS.md` (`CODEX_HOME` overrides the folder) | yes | https://developers.openai.com/codex/guides/agents-md |
| Gemini CLI | `~/.gemini/GEMINI.md` | yes | https://github.com/google-gemini/gemini-cli |
| Antigravity (`agy`) | `~/.gemini/GEMINI.md` (shared with Gemini CLI) | yes, from Google's migration page | https://antigravity.google/docs/cli/gcli-migration/ |
| GitHub Copilot CLI | `~/.copilot/copilot-instructions.md` | yes | https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions |
| Qwen Code | `~/.qwen/QWEN.md` | yes | https://qwenlm.github.io/qwen-code-docs/ |
| Any other agent | not confirmed: use the project-level instruction file (usually `AGENTS.md` in the project root) and tell the user this is project-only | no | |

"~" is the user's home folder (on Windows `$HOME`, for example `C:\Users\<name>`). Create the folder and file if they do not exist.

Build the block from `rules/ask-other-ai.md`, following the instructions at the top of that file: keep only the backends that PASSED, drop the one that is you, and keep only the user's shell form.

Then:

1. **Show the user the exact text** you are about to write and the file path, and ask for a yes. Do not write before the yes.
2. Wrap the block between these two marker lines:

```
<!-- ask-any-ai:start -->
...block...
<!-- ask-any-ai:end -->
```

3. If both markers already exist in the file, REPLACE everything between them (and the markers) with the new block. This is an update; never add a second copy. If only one marker exists, stop and ask the user. If neither exists, add a blank line and then the block at the end of the file (create the file if it is missing), end the file with a newline, and leave everything else untouched.
4. Read the file back and confirm the block appears exactly once.

Note for Antigravity and Gemini CLI: they share `~/.gemini/GEMINI.md`, so one block serves both. Tell the user that.

## Step 8. Finish

Tell the user, in their language:

- Which backends are active.
- Example phrases they can say to you from now on, for example "ask GPT what it thinks of this plan" or "have Gemini and Claude review this code and tell me where they disagree".
- That every call uses their own plan or quota, that nested Claude calls can be costly, and that they must not send passwords, keys or customer data.
- How to remove it: they can just ask you ("remove the ask-any-ai rules"). Or they can delete everything between `<!-- ask-any-ai:start -->` and `<!-- ask-any-ai:end -->` (including those two lines) in the file you edited.

## Removing it later

If the user asks you to remove ask-any-ai, show the file path and the lines you will delete, ask for a yes, then delete everything from `<!-- ask-any-ai:start -->` to `<!-- ask-any-ai:end -->` (both lines included). Read the file back to confirm both markers are gone. Do not touch anything else in the file.
