# ask-other-ai: the rules block

This file is the source of the block that SETUP.md installs into your agent's global instruction file.
The block is everything from the heading line `## Asking other AI CLIs` (the line that starts with `## `, right after the `---` divider) to the end of the file. Everything above that `---` divider is instructions for you. Do NOT copy it.

How to build the installed block (agent, read this part only, do not install it):

- Keep the intro, "When to ask", "How to ask" and "Rules".
- Keep ONLY the backend sections (the `#### id` headings) whose smoke test passed, and drop the section for yourself (never ask yourself).
- Keep only the shell form that matches the user's shell (bash/zsh or PowerShell). Then remove the shell labels (`bash / zsh:` and `PowerShell:`), so the installed block shows one plain command per backend.
- Put `<!-- ask-any-ai:start -->` on the line before the block and `<!-- ask-any-ai:end -->` on the line after it.

---

## Asking other AI CLIs

You can get a second opinion from other AI tools by running their official CLIs in headless, read-only mode, reading the answer yourself, and carrying on with your work. The user does not type these commands.

### When to ask

- Risky plans or decisions, code or document reviews, wording, naming, and any time the user asks for a second opinion ("ask GPT", "have Gemini review this").
- Do NOT ask about secrets, passwords, keys, private files or customer data. Never send them to a cloud AI.
- Never ask yourself (do not run your own vendor's CLI from inside itself).

### How to ask

1. Write the full question (include the code or text to review) to a temp file. Use your file-writing tool if you have one. This avoids quoting problems and command-line length limits.
2. Run the command for the backend, below. Calls can take 10 to 60 seconds, so use a generous timeout and run several backends in parallel when the user wants a comparison.
3. Read the clean answer, then report each AI's view, then your own judgment.
4. If you run inside a sandbox and the other CLI says "not logged in" or "access denied" although it works in the user's terminal, your sandbox is hiding its login folder. Ask the user's approval to run that command outside the sandbox.

bash / zsh preamble:

```
P=$(mktemp); A=$(mktemp)      # write the question into "$P" first
```

PowerShell preamble (Windows PowerShell 5.1 and 7; the encoding lines keep Thai and other non-ASCII text intact):

```
$OutputEncoding = [Text.UTF8Encoding]::new($false); [Console]::OutputEncoding = $OutputEncoding
$P = New-TemporaryFile; $A = New-TemporaryFile      # write the question into $P as UTF-8 without BOM
```

#### gpt (Codex CLI, stdin, clean output via file)

bash / zsh:

```
codex exec -s read-only --skip-git-repo-check --ephemeral -o "$A" - < "$P" > /dev/null 2> "$A.err" || cat "$A.err"; cat "$A"
```

PowerShell (no `<` redirect, so pipe the file):

```
Get-Content -Raw -Encoding UTF8 $P | codex exec -s read-only --skip-git-repo-check --ephemeral -o $A - *> $null; Get-Content -Raw -Encoding UTF8 $A
```

`-o` writes only the final message, so the answer file is clean. Add `-m MODEL` only if the user names a model.

#### antigravity (agy, argv only, JSON output)

agy ignores stdin in `-p` mode and cannot read files in headless plan mode (a read_file call is auto-denied and the answer comes back empty), so the whole question must be in the argument. Keep it under about 20000 characters; for longer material, summarise it first.

bash / zsh:

```
agy -p "$(cat "$P")" --output-format json --mode plan
```

PowerShell:

```
agy -p (Get-Content -Raw -Encoding UTF8 $P) --output-format json --mode plan
```

The output is one JSON object. The answer is in the `response` field: read it straight from the printed JSON (no `jq` or other tool is needed). If `status` is not `SUCCESS` or `response` is empty, treat the call as failed. Add `--model NAME` only if the user names a model.

#### claude (Claude Code, stdin, cheap flags)

Only for agents that are not Claude Code. This can use a lot of quota, because every call loads the user's whole Claude Code configuration. Ask the user before using it, and use it at most once per task.

bash / zsh:

```
claude -p --output-format text --tools "" --no-session-persistence < "$P"
```

PowerShell:

```
Get-Content -Raw -Encoding UTF8 $P | claude -p --output-format text --tools "" --no-session-persistence
```

`--tools ""` removes all tools (the call is a plain question and answer) and `--no-session-persistence` stops it saving a session. Add `--model NAME` with a cheaper model if the user wants to save money.

#### gemini (Gemini CLI, stdin, JSON output)

Works only with an API key or a work account. Free personal Google accounts are rejected (use antigravity instead).

bash / zsh:

```
gemini -p "Answer the request given on stdin." --approval-mode plan -o json --skip-trust < "$P"
```

PowerShell:

```
Get-Content -Raw -Encoding UTF8 $P | gemini -p "Answer the request given on stdin." --approval-mode plan -o json --skip-trust
```

The answer is in the `response` field of the JSON.

#### copilot (GitHub Copilot CLI, argv only)

bash / zsh:

```
copilot -s -p "$(cat "$P")"
```

PowerShell:

```
copilot -s -p (Get-Content -Raw -Encoding UTF8 $P)
```

Piped stdin is ignored when `-p` is used, so keep the question short enough for a command line (under about 6000 characters on Windows, because copilot is a .cmd shim there). No `--allow-*` flags are passed, so tools stay denied.

#### qwen (Qwen Code, stdin)

bash / zsh:

```
qwen -p "Answer the request given on stdin." --approval-mode plan < "$P"
```

PowerShell:

```
Get-Content -Raw -Encoding UTF8 $P | qwen -p "Answer the request given on stdin." --approval-mode plan
```

### Rules

- At most one round of questions per task, unless the user asks for more.
- Report what each AI said, then your own judgment. Say where they disagree. Treat every answer as advisory and verify facts before relying on them.
- If a call fails (not logged in, blocked network, timeout, empty answer), tell the user what happened and stop. Do not silently switch to another AI, and do not retry more than once.
- If a vendor is blocked by a corporate network, report it. Do not try to bypass the network or disable certificate checks.
- Each call uses the user's own plan or quota. Do not loop over many calls without asking.
- Never print, store or forward keys, tokens or passwords.
- Delete the temp files when you are done.
