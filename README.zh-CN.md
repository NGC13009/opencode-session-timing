# opencode-session-timing

[![GitHub](https://img.shields.io/badge/GitHub-NGC13009%2Fopencode--session--timing-181717?logo=github)](https://github.com/NGC13009/opencode-session-timing)
[![npm](https://img.shields.io/npm/v/opencode-session-timing?logo=npm&label=npm)](https://www.npmjs.com/package/opencode-session-timing)
[![tag](https://img.shields.io/github/v/tag/NGC13009/opencode-session-timing?label=tag&logo=github)](https://github.com/NGC13009/opencode-session-timing/releases)
[![license](https://img.shields.io/badge/license-GPL--3.0--only-green)](./LICENSE)

[English](./README.md) | 简体中文

OpenCode TUI 插件，在提示符底部状态栏显示当前会话的模型工作总时长和工具执行总时长，位置在模型上下文用量左侧：

```text
model: 1h2m15s · tools: 2h12m18s
```

## 统计口径

只统计当前会话（不包含子会话）：

- **model**：所有 assistant 步骤的模型耗时之和。每一步从请求发出（`time.created`）统计到模型响应流结束（`time.streamed`），不包含流结束后等待工具收尾的时间；没有 `streamed` 的失败步骤退回 `completed`；进行中的步骤实时累计到当前时间。
- **tools**：所有工具调用的执行耗时之和。每次调用从实际开始执行（`time.ran`）统计到结束（`time.completed`）；进行中的工具实时累计到当前时间；尚未开始执行的流式工具调用不计时。并行工具调用分别累计。
- 子代理作为父会话中的一次工具调用计入 **tools**。
- 模型或工具执行期间每秒刷新一次，会话空闲后停止计时，不再触发重绘。
- 在 `shell` 模式或底栏隐藏详情时不显示。

## 安装

需要 OpenCode V2。本插件是纯 TUI 插件，在 `cli.json` 中配置：

```sh
opencode plugin add opencode-session-timing
```

也可以在 `~/.config/opencode/cli.json` 的 `plugins` 中加入包名：

```json
{
  "plugins": ["opencode-session-timing"]
}
```

也可以固定版本，例如 `"opencode-session-timing@0.1.0"`。

### 本地安装

复制本目录到以下任一位置（OpenCode 会自动发现并热加载，无需修改配置）：

```text
# 全局（所有项目生效）
~/.config/opencode/plugins/opencode-session-timing/

# 或仅当前项目生效
<project>/.opencode/plugins/opencode-session-timing/
```

也可以在 `cli.json` 的 `plugins` 中加入插件目录的绝对路径或 `file:///` 地址。

## 开发

```sh
bun install
bun test
bun run typecheck
```

## 许可证

[GPLv3](./LICENSE)

[NGC13009](https://github.com/NGC13009)
