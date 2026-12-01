# Inactive library (claude-code-templates)

This folder holds the hooks, MCP servers, settings, loops, mods, plugins and sandbox
templates from https://github.com/davila7/claude-code-templates. They are stored
here but are NOT active: Claude Code does not load anything from this folder.

They are kept off because many of them need API keys or local programs, and
several of them conflict with one another (different models, permissions, hooks).

To turn one on, ask Claude, e.g. "enable the <name> hook / MCP from .claude/library".
It will merge that single item into `.claude/settings.json` or `.mcp.json`.

Active components (loaded automatically) live in:
- `.claude/agents/`   – subagents
- `.claude/commands/` – slash commands
- `.claude/skills/`   – skills

`.claude/install-report.json` lists everything installed, including the items
renamed to avoid name clashes (e.g. `security-engineer-<category>`).
