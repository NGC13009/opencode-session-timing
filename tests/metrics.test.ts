import { describe, expect, test } from "bun:test"
import { formatDuration, hasPendingWork, sessionTiming } from "../src/metrics"

function assistant(
  time: { created: number; streamed?: number; completed?: number },
  content: Array<{ type: string; time?: { ran?: number; completed?: number } }> = [],
) {
  return { type: "assistant", time, content }
}

function tool(time: { ran?: number; completed?: number }) {
  return { type: "tool", time }
}

describe("formatDuration", () => {
  test("按小时、分钟、秒输出紧凑格式", () => {
    expect(formatDuration(0)).toBe("0s")
    expect(formatDuration(999)).toBe("0s")
    expect(formatDuration(1000)).toBe("1s")
    expect(formatDuration(59_000)).toBe("59s")
    expect(formatDuration(60_000)).toBe("1m0s")
    expect(formatDuration(65_000)).toBe("1m5s")
    expect(formatDuration(3_735_000)).toBe("1h2m15s")
    expect(formatDuration(7_938_000)).toBe("2h12m18s")
    expect(formatDuration(90_061_000)).toBe("25h1m1s")
  })

  test("非法或负数耗时按 0 处理", () => {
    expect(formatDuration(-5_000)).toBe("0s")
    expect(formatDuration(Number.NaN)).toBe("0s")
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("0s")
  })
})

describe("sessionTiming", () => {
  test("空消息列表返回 0", () => {
    expect(sessionTiming([], 10_000)).toEqual({ modelMs: 0, toolsMs: 0 })
  })

  test("模型耗时止于流结束，不包含之后的工具等待", () => {
    const result = sessionTiming(
      [
        assistant({ created: 1_000, streamed: 5_000, completed: 20_000 }, [
          tool({ ran: 4_500, completed: 19_000 }),
        ]),
      ],
      25_000,
    )
    expect(result).toEqual({ modelMs: 4_000, toolsMs: 14_500 })
  })

  test("模型流进行中按当前时间累计，会话空闲后不再外推", () => {
    const messages = [assistant({ created: 1_000 })]
    expect(sessionTiming(messages, 6_000, true)).toEqual({ modelMs: 5_000, toolsMs: 0 })
    expect(sessionTiming(messages, 6_000, false)).toEqual({ modelMs: 0, toolsMs: 0 })
  })

  test("流式返回的工具只在实际执行后计时，并并行累加", () => {
    const messages = [
      assistant({ created: 1_000, streamed: 3_000 }, [
        tool({ ran: 2_500 }),
        tool({}),
        tool({ ran: 2_800, completed: 2_900 }),
      ]),
    ]
    expect(sessionTiming(messages, 5_000, true)).toEqual({ modelMs: 2_000, toolsMs: 2_600 })
  })

  test("已结束消息里缺失完成时间的工具不再外推", () => {
    const messages = [
      assistant({ created: 1_000, streamed: 3_000, completed: 9_000 }, [
        tool({ ran: 3_000, completed: 4_000 }),
        tool({ ran: 5_000 }),
      ]),
    ]
    expect(sessionTiming(messages, 20_000, true)).toEqual({ modelMs: 2_000, toolsMs: 1_000 })
  })

  test("无流结束边界的失败步骤用完成时间计时", () => {
    const messages = [assistant({ created: 1_000, completed: 4_000 })]
    expect(sessionTiming(messages, 8_000, true)).toEqual({ modelMs: 3_000, toolsMs: 0 })
  })

  test("忽略非 assistant 消息并避免负时长", () => {
    const messages = [
      { type: "user", time: { created: 500, completed: 1_000 } },
      assistant({ created: 5_000, streamed: 4_000, completed: 9_000 }, [tool({ ran: 6_000, completed: 5_000 })]),
    ]
    expect(sessionTiming(messages, 10_000, true)).toEqual({ modelMs: 0, toolsMs: 0 })
  })
})

describe("hasPendingWork", () => {
  test("没有进行中的模型或工具时为 false", () => {
    expect(hasPendingWork([])).toBe(false)
    expect(
      hasPendingWork([
        assistant({ created: 1_000, streamed: 2_000, completed: 3_000 }, [tool({ ran: 2_000, completed: 3_000 })]),
      ]),
    ).toBe(false)
  })

  test("模型等待响应时为 true", () => {
    expect(hasPendingWork([assistant({ created: 1_000 })])).toBe(true)
  })

  test("流结束后工具仍在执行时为 true", () => {
    expect(
      hasPendingWork([assistant({ created: 1_000, streamed: 2_000 }, [tool({ ran: 2_100 })])]),
    ).toBe(true)
  })

  test("只有未开始执行的流式工具时为 false", () => {
    expect(hasPendingWork([assistant({ created: 1_000, streamed: 2_000 }, [tool({})])])).toBe(false)
  })

  test("消息已结束但工具缺少完成时间时为 false", () => {
    expect(
      hasPendingWork([assistant({ created: 1_000, streamed: 2_000, completed: 3_000 }, [tool({ ran: 2_100 })])]),
    ).toBe(false)
  })
})
