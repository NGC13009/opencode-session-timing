/** @jsxImportSource @opentui/solid */
import { expect, test } from "bun:test"
import { RGBA } from "@opentui/core"
import { testRender } from "@opentui/solid"
import type { Context } from "@opencode/plugin/tui/context"
import { createSignal } from "solid-js"
import { SessionTimingStatus } from "../src/tui"

const MODEL_MS = 3_735_000 // 1h2m15s
const TOOLS_MS = 7_938_000 // 2h12m18s

function contextWith(messages: unknown[]): Context {
  const color = RGBA.fromInts(100, 100, 100)
  return {
    theme: { text: { muted: color, base: color } },
    data: {
      session: {
        status: () => "idle",
        message: { list: () => messages },
      },
    },
  } as unknown as Context
}

const messages = [
  {
    id: "msg_1",
    type: "assistant",
    time: { created: 1_000, streamed: 1_000 + MODEL_MS, completed: 1_000 + MODEL_MS + TOOLS_MS },
    content: [
      {
        type: "tool",
        id: "call_1",
        name: "shell",
        state: { status: "completed", input: {} },
        time: { created: 1_000, ran: 1_000 + MODEL_MS, completed: 1_000 + MODEL_MS + TOOLS_MS },
      },
    ],
  },
]

test("在提示符底栏显示模型和工具总耗时", async () => {
  const app = await testRender(
    () => (
      <box width="100%" flexDirection="row" justifyContent="space-between" gap={2}>
        <text>location</text>
        <SessionTimingStatus context={contextWith(messages)} sessionID="ses_1" mode="normal" showDetails={true} />
      </box>
    ),
    { width: 90, height: 1 },
  )
  try {
    await app.renderOnce()
    const frame = app.captureCharFrame()
    expect(frame).toContain("model: 1h2m15s · tools: 2h12m18s")
  } finally {
    app.renderer.destroy()
  }
})

test("shell 模式、隐藏详情或没有会话时不显示", async () => {
  const [sessionID, setSessionID] = createSignal<string | undefined>("ses_1")
  const [mode, setMode] = createSignal<"normal" | "shell">("normal")
  const [showDetails, setShowDetails] = createSignal(true)
  const app = await testRender(
    () => (
      <box width="100%" flexDirection="row">
        <SessionTimingStatus
          context={contextWith(messages)}
          sessionID={sessionID()}
          mode={mode()}
          showDetails={showDetails()}
        />
      </box>
    ),
    { width: 90, height: 1 },
  )
  try {
    await app.renderOnce()
    expect(app.captureCharFrame()).toContain("model: 1h2m15s")

    setShowDetails(false)
    await app.renderOnce()
    expect(app.captureCharFrame()).not.toContain("model:")

    setShowDetails(true)
    setMode("shell")
    await app.renderOnce()
    expect(app.captureCharFrame()).not.toContain("model:")

    setMode("normal")
    setSessionID(undefined)
    await app.renderOnce()
    expect(app.captureCharFrame()).not.toContain("model:")
  } finally {
    app.renderer.destroy()
  }
})
