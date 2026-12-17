export interface TimingToolPart {
  readonly type: string
  readonly time?: {
    readonly created?: number
    readonly ran?: number
    readonly completed?: number
  }
}

export interface TimingMessage {
  readonly type: string
  readonly time?: {
    readonly created?: number
    readonly streamed?: number
    readonly completed?: number
  }
  readonly content?: ReadonlyArray<TimingToolPart>
}

export interface SessionTiming {
  readonly modelMs: number
  readonly toolsMs: number
}

function timestamp(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}

/**
 * 当前会话的模型与工具耗时。
 *
 * - 模型耗时：每个 assistant 步骤从请求发出到模型响应流结束（`streamed`）；
 *   没有 `streamed` 的失败步骤退回 `completed`，进行中的步骤在 `live` 时累计到 `now`。
 * - 工具耗时：每个工具调用从实际开始执行（`ran`）到结束（`completed`）之和；
 *   进行中的工具在 `live` 时累计到 `now`，尚未开始执行的流式工具不计时。
 */
export function sessionTiming(messages: ReadonlyArray<TimingMessage>, now: number, live = true): SessionTiming {
  let modelMs = 0
  let toolsMs = 0

  for (const message of messages) {
    if (message.type !== "assistant" || !message.time) continue
    const created = timestamp(message.time.created)
    if (created === undefined) continue
    const streamed = timestamp(message.time.streamed)
    const completed = timestamp(message.time.completed)

    if (streamed !== undefined) {
      modelMs += Math.max(0, streamed - created)
    } else if (completed !== undefined) {
      modelMs += Math.max(0, completed - created)
    } else if (live) {
      modelMs += Math.max(0, now - created)
    }

    for (const part of message.content ?? []) {
      if (part.type !== "tool" || !part.time) continue
      const ran = timestamp(part.time.ran)
      if (ran === undefined) continue
      const toolCompleted = timestamp(part.time.completed)
      if (toolCompleted !== undefined) {
        toolsMs += Math.max(0, toolCompleted - ran)
      } else if (completed === undefined && live) {
        toolsMs += Math.max(0, now - ran)
      }
    }
  }

  return { modelMs, toolsMs }
}

/** 是否存在需要按秒刷新的进行中步骤或工具。 */
export function hasPendingWork(messages: ReadonlyArray<TimingMessage>) {
  for (const message of messages) {
    if (message.type !== "assistant" || !message.time) continue
    const created = timestamp(message.time.created)
    if (created === undefined) continue
    const streamed = timestamp(message.time.streamed)
    const completed = timestamp(message.time.completed)
    if (streamed === undefined && completed === undefined) return true

    for (const part of message.content ?? []) {
      if (part.type !== "tool" || !part.time) continue
      if (
        timestamp(part.time.ran) !== undefined &&
        timestamp(part.time.completed) === undefined &&
        completed === undefined
      )
        return true
    }
  }
  return false
}

/** 将毫秒格式化为 `1h2m15s` / `2m5s` / `5s`。 */
export function formatDuration(ms: number) {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0
  const seconds = total % 60
  const minutes = Math.floor(total / 60) % 60
  const hours = Math.floor(total / 3600)
  if (hours > 0) return `${hours}h${minutes}m${seconds}s`
  if (minutes > 0) return `${minutes}m${seconds}s`
  return `${seconds}s`
}
