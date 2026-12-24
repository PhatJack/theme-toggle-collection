"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import type { MouseEvent } from "react"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const frameCount = 60
const pointCount = 90
const wobble = 70
const accent = "#8f7cff"

function blob(x: number, y: number, reach: number, progress: number, seed: number) {
  const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
  const radius = eased * (reach + wobble * 2)
  const amplitude = wobble * Math.min(1, progress * 5)
  const points = Array.from({ length: pointCount }, (_, index) => {
    const angle = index / pointCount * Math.PI * 2
    const wave =
      Math.sin(angle * 3 + seed + progress * 7) * 0.55 +
      Math.sin(angle * 5 - progress * 11 + seed * 2) * 0.3 +
      Math.sin(angle * 11 + progress * 15) * 0.15
    const distance = Math.max(0, radius + wave * amplitude)
    return `${(x + Math.cos(angle) * distance).toFixed(1)}px ${(y + Math.sin(angle) * distance).toFixed(1)}px`
  })
  return `polygon(${points.join(",")})`
}

export async function playLiquidFlood(control: HTMLElement, change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition")) return
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const bounds = control.getBoundingClientRect()
  const x = bounds.left + bounds.width / 2
  const y = bounds.top + bounds.height / 2
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const seed = Math.random() * 6
  const frames = Array.from({ length: frameCount + 1 }, (_, index) => ({
    clipPath: blob(x, y, reach, index / frameCount, seed),
  }))

  // ponytail: Style only the root snapshots. Add group handling if the page uses named View Transitions.
  const style = document.createElement("style")
  style.textContent = `
    html[data-theme-view-transition="liquid-flood"]::view-transition-group(root),
    html[data-theme-view-transition="liquid-flood"]::view-transition-old(root),
    html[data-theme-view-transition="liquid-flood"]::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    html[data-theme-view-transition="liquid-flood"]::view-transition-new(root) { z-index: 1; }
  `
  root.dataset.themeViewTransition = "liquid-flood"
  document.head.append(style)

  let transition: ViewTransition | undefined
  try {
    transition = document.startViewTransition(change)
    await transition.ready
    root.animate(frames, {
      duration: quick ? 880 : 1100,
      fill: "both",
      pseudoElement: "::view-transition-new(root)",
    })
    await transition.finished
  } catch {
    if (transition) {
      transition.skipTransition()
      await transition.finished
    } else {
      change()
    }
  } finally {
    delete root.dataset.themeViewTransition
    style.remove()
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    void playLiquidFlood(event.currentTarget, () => flushSync(() => setTheme(nextTheme)), quick)
  }

  return (
    <GlassButton
      aria-label="Toggle theme"
      material="tinted"
      size="lg"
      className="w-12 px-0!"
      style={{
        border: `1px solid color-mix(in srgb, ${accent} 55%, Canvas)`,
        backgroundColor: `color-mix(in srgb, ${accent} 22%, Canvas)`,
        color: "CanvasText",
      }}
      icon={<><Moon className="dark:hidden" /><Sun className="hidden dark:block" /></>}
      onClick={handleClick}
    />
  )
}
