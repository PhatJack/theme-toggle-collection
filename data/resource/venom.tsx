"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass"
import { playVenomEffect } from "./venom-renderer"

const accent = "#67668f"

export async function playVenom(control: HTMLElement, toDark: boolean, change: () => void, quick = false, gpu = true) {
  const root = document.documentElement
  if (document.querySelector("[data-theme-view-transition], [data-sweep-band], canvas[data-theme-motion]")) return
  if (!gpu || document.hidden || !root.clientWidth || !innerHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const events = new AbortController()
  const interrupt = () => events.abort()
  const finished = new Promise<void>((resolve) => events.signal.addEventListener("abort", () => resolve(), { once: true }))
  let changed = false
  const flip = () => {
    if (changed) return
    changed = true
    change()
  }

  root.dataset.themeViewTransition = "venom"
  for (const event of ["scroll", "resize", "pagehide"]) {
    window.addEventListener(event, interrupt, { signal: events.signal })
  }
  document.addEventListener("visibilitychange", interrupt, { signal: events.signal })
  // ponytail: Bound capture and playback together. Split deadlines if capture needs its own UI.
  const timeout = window.setTimeout(interrupt, 8000)
  try {
    await Promise.race([
      playVenomEffect(control, toDark, flip, quick ? 2 : 1, events.signal),
      finished,
    ]).catch(() => {})
  } finally {
    interrupt()
    clearTimeout(timeout)
    delete root.dataset.themeViewTransition
    flip()
  }
}

export function ThemeToggle({ quick = false, gpu = true }: { quick?: boolean; gpu?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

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
      onClick={(event) => {
        const toDark = resolvedTheme !== "dark"
        void playVenom(event.currentTarget, toDark, () => flushSync(() => setTheme(toDark ? "dark" : "light")), quick, gpu)
      }}
    />
  )
}
