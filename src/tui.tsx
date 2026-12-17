/** @jsxImportSource @opentui/solid */
import { Plugin } from "@opencode/plugin/tui"
import type { Context } from "@opencode/plugin/tui/context"
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"
import { formatDuration, hasPendingWork, sessionTiming } from "./metrics"

export function SessionTimingStatus(props: {
  context: Context
  sessionID?: string
  mode: "normal" | "shell"
  showDetails: boolean
}) {
  const [now, setNow] = createSignal(Date.now())
  const running = createMemo(() => {
    const sessionID = props.sessionID
    return sessionID ? props.context.data.session.status(sessionID) === "running" : false
  })
  const messages = createMemo(() => {
    const sessionID = props.sessionID
    return sessionID ? props.context.data.session.message.list(sessionID) : undefined
  })
  const pending = createMemo(() => {
    const list = messages()
    return list ? hasPendingWork(list) : false
  })

  // 只在模型或工具进行中时按秒刷新；空闲后自动停表，避免无意义重绘。
  createEffect(() => {
    if (!running() || !pending()) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    onCleanup(() => clearInterval(timer))
  })

  const label = createMemo(() => {
    if (!props.sessionID || props.mode !== "normal" || !props.showDetails) return undefined
    const timing = sessionTiming(messages() ?? [], now(), running())
    return `model: ${formatDuration(timing.modelMs)} · tools: ${formatDuration(timing.toolsMs)}`
  })

  return (
    <Show when={label()}>
      {(value) => (
        <text fg={props.context.theme.text.muted} wrapMode="none" flexShrink={0}>
          {value()}
        </text>
      )}
    </Show>
  )
}

export default Plugin.define({
  id: "opencode-session-timing",
  setup(context) {
    context.ui.slot({
      // 位于文件提示之后、内置页脚之前，也就是上下文用量和快捷键的左侧。
      after: "prompt.footer.file",
      render: (props) => (
        <SessionTimingStatus
          context={context}
          sessionID={props.sessionID}
          mode={props.mode}
          showDetails={props.showDetails}
        />
      ),
    })
  },
})
