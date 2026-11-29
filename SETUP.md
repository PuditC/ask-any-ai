# SETUP.md (instructions for the AI agent)

You are an AI coding agent (Claude Code, Codex, Antigravity, Copilot CLI, Qwen Code or similar). The user asked you to read this file and set up "ask-any-ai". Goal: after setup, you can ask OTHER vendors' AI CLIs for a second opinion by running them in headless, read-only mode, read the answer yourself, and keep working.

**Talk to the user in the language they write to you in** (the user is probably writing Thai or English). Keep each message short and plain: the user may be a beginner who has never used a terminal. Explain what a step does before you do it.

If you were given this file as a URL, you do not have the repo on disk. Read the other two files from `https://raw.githubusercontent.com/PuditC/ask-any-ai/main/<path>`, that is `rules/ask-other-ai.md` and `docs/backends.md`. The user does not need to download anything.

**The user may have never used a terminal.** Run every command yourself. Never ask the user to open a terminal or type a command. The one exception is the new-window login flow in Step 5, where you open the window for them. Before each step, say in one plain sentence what you are about to do. The user's only jobs are to answer your questions, approve your prompts, and sign in on the browser pages that open.

Hard rules for the whole setup:

- Never skip a consent step. Install software, edit a file, or run a login only after an explicit yes.
- Never print, store or forward secrets (keys, tokens, passwords, contents of auth files).
- Do not use `sudo`, do not change PATH or system settings, and do not install anything globally unless the user said yes to that exact command.
- If something fails, say what failed in one or two sentences and ask what to do. Do not try to bypass a network block or disable certificate checks.
- Use the files in this repo as the source of truth: `docs/backends.md` (install, login, flags, status) and `rules/ask-other-ai.md` (the exact commands and the block to install).

## Step 1. Identify yourself and the machine

Work out which agent you are, the operating system, and which shell YOUR command tool actually runs (bash/zsh or PowerShell). On Windows this can be either: Claude Code uses Git Bash when Git for Windows is installed and PowerShell otherwise, so check (for example run `echo $PSVersionTable` or `echo $BASH_VERSION`). Use that shell's form everywhere below, including in the block you install. Tell the user in one line. You will not ask yourself later, so remember which backend is you.

## Step 2. See what is already installed

For every CLI listed in `docs/backends.md`, run its `--version` (for example `codex --version`, `agy --version`, `claude --version`, `gemini --version`, `copilot --version`, `qwen --version`) and also `node -v`. A "command not found" usually means not installed, but a shell can have a shorter PATH than the user's normal environment. Before treating a CLI as missing, refresh the PATH (see "PATH refresh" under Step 4) and try once more. Do not ask the user to run anything. Report a short list: installed / not installed.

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

For each backend the user wants that is not installed, prefer the installers that need no Node.js:

- `claude`, Windows (PowerShell):

  ```
  irm https://claude.ai/install.ps1 | iex
  ```

  or `winget install Anthropic.ClaudeCode`. macOS/Linux:

  ```
  curl -fsSL https://claude.ai/install.sh | bash
  ```

- `gpt` (Codex), Windows: `winget install --id OpenAI.Codex -e --accept-source-agreements --accept-package-agreements`. macOS: `brew install --cask codex` if Homebrew exists, otherwise `npm install -g @openai/codex` (needs Node.js).
- `antigravity`, Windows (PowerShell):

  ```
  irm https://antigravity.google/cli/install.ps1 | iex
  ```

  macOS/Linux:

  ```
  curl -fsSL https://antigravity.google/cli/install.sh | bash
  ```

For `copilot` and `qwen`, use the npm commands in `docs/backends.md`. They need Node.js.

1. Show the exact install command for the user's OS and say in one sentence what it does.
2. Ask "Run this now? (yes/no)". Run it only after an explicit yes to that exact command. If the user says no, skip that backend.
3. If the command uses npm and Node.js is missing: on Windows, offer `winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements` as a separate yes/no, and warn the user first that a Windows permission window may pop up and they should click Yes. On a Mac with no Node.js and no Homebrew, the one manual step is that the user downloads and double-clicks the Node.js LTS `.pkg` from https://nodejs.org/en/download, then tells you when done.
4. Re-run `--version`.

**PATH refresh.** Commands installed while you are running are often not on the PATH of the already-running app or shell. If `--version` says not found after an install, first refresh the PATH yourself and retry:

- PowerShell: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
- winget portable apps live in `$env:LOCALAPPDATA\Microsoft\WinGet\Links`; add that folder to `$env:Path` if needed.
- bash on Windows (Git Bash): do not put the refresh inside bash double quotes (bash eats `$env`). Write the refresh line plus the command into a temp `.ps1` file and run `powershell -NoProfile -ExecutionPolicy Bypass -File <that file>`, or call the program by its full path.
- Your shell state may not carry over between commands, so put the refresh in the SAME command line as the CLI call (for example `<refresh>; codex --version`), in Step 4, 5 and 6. This only changes the PATH of that one command, which is fine; never edit the user's permanent PATH.

Only if it is still not found after the retry, tell the user to quit and reopen the app, open the same folder, and paste the same sentence again. The setup starts over, sees what is already installed, and skips it.

Any installer (winget or the PowerShell install scripts) may pop up a Windows permission window. Warn the user before running it, and tell them to click Yes.

## Step 5. Login

You run the logins. The user only signs in on the browser page that opens. Say that in one sentence first, then do the flow for each installed backend that is not logged in:

- **`gpt` (Codex):** run `codex login` as a background or long-running command, because it keeps running until the user finishes signing in. It prints "Starting local login server on http://localhost:1455", opens the browser itself, and prints a fallback URL. Tell the user to sign in on the browser page that opened (show the fallback URL if no page opened). When they say they are done, check with `codex login status`. Alternative if the browser flow does not work: `codex login --device-auth` prints a link (https://auth.openai.com/codex/device) and a one-time code that expires in 15 minutes; show both to the user.
- **`antigravity` (`agy`):** it has no login command; the first sign-in happens inside interactive `agy`. Run the smoke test (Step 6) first. If it fails, returns an empty `response`, or mentions not being logged in (its log says "You are not logged into Antigravity."), open a NEW visible terminal window running `agy` for the user:
  - Windows: `Start-Process powershell -ArgumentList '-NoExit','-Command','agy'`
  - macOS: `osascript -e 'tell application "Terminal" to do script "agy"'`

  Then tell the user: "A black window opened. Press Enter to accept the defaults, sign in with Google in the browser, then close that window and tell me." After they confirm, rerun the smoke test.
- **`claude`:** `claude auth login` (flags: `--console`, `--email`, `--sso`) opens the browser; run it as a long-running command and have the user sign in.
- **`copilot`:** open a new window as above, running `copilot`; tell the user to type `/login` there and follow the browser page.
- **`qwen`:** open a new window as above, running `qwen`, and have the user follow its sign-in.

Never read, print or copy any auth file. Wait for the user to say they are done before moving on.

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

Build the block from `rules/ask-other-ai.md`. The WHOLE file is the block source; there is no header to skip. Edit your copy like this:

- Keep the intro, "When to ask", "How to ask" and "Rules".
- Keep ONLY the backend sections (the `#### id` headings) whose smoke test passed. Drop the section that is you.
- Keep only the form for the shell your command tool runs (see Step 1): the matching preamble ("bash / zsh preamble" or "PowerShell preamble") and, under each backend, the matching command. Delete the other form and the label lines (`bash / zsh:`, `PowerShell:`, and the preamble label line), so each backend shows one plain command.
- Keep the file's existing line endings. If the file is a symlink, edit it normally (that edits the file it points to) and tell the user.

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
- Example phrases they can say to you from now on, for example "ask GPT what it thinks of this plan" or "have GPT and Gemini review this code and tell me where they disagree" (only name backends that are active, never yourself).
- That every call uses their own plan or quota, that nested Claude calls can be costly, and that they must not send passwords, keys or customer data.
- That they must now **quit and reopen the Claude app (or the terminal)** so the newly installed commands are found, then say "ask GPT ..." in a new session.
- How to remove it: they can just ask you ("remove the ask-any-ai rules"). Or they can delete everything between `<!-- ask-any-ai:start -->` and `<!-- ask-any-ai:end -->` (including those two lines) in the file you edited.

## Removing it later

If the user asks you to remove ask-any-ai, show the file path and the lines you will delete, ask for a yes, then delete everything from `<!-- ask-any-ai:start -->` to `<!-- ask-any-ai:end -->` (both lines included). Read the file back to confirm both markers are gone. Do not touch anything else in the file.
