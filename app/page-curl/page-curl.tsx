"use client"

import { useTheme } from "next-themes"
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react"
import { flushSync } from "react-dom"

import styles from "./page-curl.module.css"

type Point = { x: number; y: number }

export function PageCurl({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme()
  const sheet = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const reveal = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; origin: Point; start: Point } | null>(null)
  const corner = useRef<Point>({ x: 0, y: 0 })
  const tip = useRef<Point>({ x: 0, y: 0 })
  const frame = useRef(0)

  useEffect(() => {
    const layer = overlay.current
    const preview = reveal.current
    function reset() {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      drag.current = null
      if (layer) layer.hidden = true
      preview?.replaceChildren()
      if (
        document.documentElement.dataset.themeViewTransition === "page-curl"
      ) {
        delete document.documentElement.dataset.themeViewTransition
      }
    }
    window.addEventListener("resize", reset)
    return () => {
      window.removeEventListener("resize", reset)
      reset()
    }
  }, [])

  function renderFold(point: Point) {
    const layer = overlay.current!
    const { x: width, y: height } = corner.current
    tip.current = point
    const dx = width - point.x
    const dy = height - point.y
    const length = Math.hypot(dx, dy) || 1
    const nx = dx / length
    const ny = dy / length
    const creaseX = (width + point.x) / 2
    const creaseY = (height + point.y) / 2
    const distance = ({ x, y }: Point) =>
      (x - creaseX) * nx + (y - creaseY) * ny

    // The crease bisects the segment from the original corner to the dragged tip.
    const rectangle = [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ]
    const exposed = rectangle.flatMap((point, index) => {
      const next = rectangle[(index + 1) % rectangle.length]
      const near = distance(point)
      const far = distance(next)
      const inside = near >= 0
      const vertices = inside ? [point] : []
      if (inside !== far >= 0) {
        const fraction = near / (near - far)
        vertices.push({
          x: point.x + (next.x - point.x) * fraction,
          y: point.y + (next.y - point.y) * fraction,
        })
      }
      return vertices
    })
    const folded = exposed.map((point) => {
      const offset = 2 * distance(point)
      return { x: point.x - offset * nx, y: point.y - offset * ny }
    })
    const polygon = (points: Point[]) =>
      points.length >= 3
        ? `polygon(${points.map(({ x, y }) => `${x}px ${y}px`).join(",")})`
        : "inset(50%)"

    layer.style.setProperty("--reveal", polygon(exposed))
    layer.style.setProperty("--fold", polygon(folded))
    layer.style.setProperty("--angle", `${Math.atan2(nx, -ny)}rad`)
    layer.style.setProperty("--crease", `${creaseX * nx + creaseY * ny}px`)
    layer.style.setProperty("--shade", `${Math.min(48, length / 4)}px`)
  }

  function begin(control: HTMLButtonElement) {
    const layer = overlay.current!
    if (!layer.hidden) return false

    const isDark = document.documentElement.classList.contains("dark")
    const theme = isDark ? "light" : "dark"
    const source = sheet.current!
    const copy = source.cloneNode(true) as HTMLDivElement
    copy.dataset.palette = theme
    reveal.current!.replaceChildren(copy)
    corner.current = { x: source.offsetWidth, y: source.offsetHeight }
    const peek = control.matches(":is(:hover, :focus-visible)") ? 40 : 22
    renderFold({ x: corner.current.x - peek, y: corner.current.y - peek })
    layer.hidden = false
    document.documentElement.dataset.themeViewTransition = "page-curl"
    return true
  }

  function finish(commit: boolean) {
    const from = tip.current
    const { x, y } = corner.current
    const to = commit ? { x: -x * 1.1, y: -y * 1.1 } : corner.current
    const start = performance.now()
    const theme = (reveal.current!.firstElementChild as HTMLElement).dataset
      .palette!

    function tick(now: number) {
      const time = Math.min(1, (now - start) / (commit ? 360 : 180))
      const ease = 1 - (1 - time) ** 3
      if (time < 1) {
        renderFold({
          x: from.x + (to.x - from.x) * ease,
          y: from.y + (to.y - from.y) * ease,
        })
        frame.current = requestAnimationFrame(tick)
        return
      }
      if (commit) flushSync(() => setTheme(theme))
      overlay.current!.hidden = true
      reveal.current!.replaceChildren()
      delete document.documentElement.dataset.themeViewTransition
      frame.current = 0
    }
    frame.current = requestAnimationFrame(tick)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current
    if (active?.id !== event.pointerId) return
    renderFold({
      x: Math.min(
        corner.current.x - 1,
        active.start.x + event.clientX - active.origin.x
      ),
      y: Math.min(
        corner.current.y - 1,
        active.start.y + event.clientY - active.origin.y
      ),
    })
  }

  return (
    <div className={styles.stage}>
      <div ref={sheet} className={styles.sheet}>
        {children}
      </div>
      <div
        ref={overlay}
        className={styles.overlay}
        aria-hidden="true"
        inert
        hidden
      >
        <div ref={reveal} className={styles.reveal} />
        <div className={styles.fold} />
      </div>
      <button
        type="button"
        className={styles.corner}
        aria-label="Turn page to switch theme"
        onPointerDown={(event) => {
          if (
            !event.isPrimary ||
            event.button !== 0 ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            return
          if (!begin(event.currentTarget)) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = {
            id: event.pointerId,
            origin: { x: event.clientX, y: event.clientY },
            start: tip.current,
          }
        }}
        onPointerMove={move}
        onPointerUp={(event) => {
          const active = drag.current
          if (active?.id !== event.pointerId) return
          move(event)
          drag.current = null
          const dx = active.origin.x - event.clientX
          const dy = active.origin.y - event.clientY
          const threshold = Math.min(corner.current.x, corner.current.y) * 0.25
          finish(
            Math.hypot(dx, dy) < 12 ||
              Math.hypot(Math.max(0, dx), Math.max(0, dy)) >= threshold
          )
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.id !== event.pointerId) return
          drag.current = null
          finish(false)
        }}
        onClick={(event) => {
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setTheme(
              document.documentElement.classList.contains("dark")
                ? "light"
                : "dark"
            )
          } else if (event.detail === 0 && begin(event.currentTarget)) {
            finish(true)
          }
        }}
      />
    </div>
  )
}
