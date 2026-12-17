# opencode-session-timing

[![GitHub](https://img.shields.io/badge/GitHub-NGC13009%2Fopencode--session--timing-181717?logo=github)](https://github.com/NGC13009/opencode-session-timing)
[![npm](https://img.shields.io/npm/v/opencode-session-timing?logo=npm&label=npm)](https://www.npmjs.com/package/opencode-session-timing)
[![tag](https://img.shields.io/github/v/tag/NGC13009/opencode-session-timing?label=tag&logo=github)](https://github.com/NGC13009/opencode-session-timing/releases)
[![license](https://img.shields.io/badge/license-GPL--3.0--only-green)](./LICENSE)

English | [简体中文](./README.zh-CN.md)

OpenCode TUI plugin that shows the total model and tool execution time for the current session in the prompt footer, to the left of the model context usage:

```text
model: 1h2m15s · tools: 2h12m18s
```

## Metrics

Only the current session is counted (subsessions are excluded):

- **model**: sum of model time across all assistant steps. Each step is measured from when the request is sent (`time.created`) to when the model response stream ends (`time.streamed`), excluding the wait for tools to finish after the stream ends. Failed steps without `streamed` fall back to `completed`, and in-progress steps accumulate live up to the current time.
- **tools**: sum of execution time across all tool calls. Each call is measured from when it actually starts running (`time.ran`) to when it finishes (`time.completed`). In-progress tools accumulate live up to the current time; streamed tool calls that have not started running are not counted. Parallel tool calls are summed independently.
- A subagent is counted as one tool call in the parent session and included in **tools**.
- While the model or a tool is running, the display refreshes once per second; once the session is idle, the timer stops and no further redraws are triggered.
- Hidden in `shell` mode or when the footer details are hidden.

## Installation

Requires OpenCode V2. This is a TUI-only plugin and is configured in `cli.json`.

```sh
opencode plugin add opencode-session-timing
```

Or add the package to `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["opencode-session-timing"]
}
```

You can also pin a version, for example `"opencode-session-timing@0.1.0"`.

### Local copy

Copy this directory into either location below. OpenCode discovers and hot-reloads it automatically without any config change:

```text
# Global (all projects)
~/.config/opencode/plugins/opencode-session-timing/

# Or current project only
<project>/.opencode/plugins/opencode-session-timing/
```

Alternatively, add the plugin directory's absolute path or `file:///` URL to `plugins` in `cli.json`.

## Development

```sh
bun install
bun test
bun run typecheck
```

## License

[GPLv3](./LICENSE)

[NGC13009](https://github.com/NGC13009)
