"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#ff9d3c"

export async function playBlackHole(change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition")) return
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const duration = quick ? 880 : 1100
  const hole = document.createElement("div")
  hole.setAttribute("aria-hidden", "true")
  hole.dataset.blackHoleCore = ""

  // ponytail: Spin and shrink the browser snapshot. Use a pixel renderer only if the effect needs lensing.
  const style = document.createElement("style")
  style.textContent = `
    html[data-theme-view-transition="black-hole"] [data-black-hole-core] {
      position: fixed;
      top: 50%;
      left: 50%;
      translate: -50% -50%;
      width: clamp(84px, 18vmin, 160px);
      aspect-ratio: 1;
      border-radius: 50%;
      background: radial-gradient(circle, #000 40%, #411749 45%, #ff9d3c 50%, #ffdba0 52%, #8f7cff 57%, transparent 69%);
      view-transition-name: theme-black-hole-core;
      pointer-events: none;
    }
    html[data-theme-view-transition="black-hole"]::view-transition-group(root),
    html[data-theme-view-transition="black-hole"]::view-transition-group(theme-black-hole-core),
    html[data-theme-view-transition="black-hole"]::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    html[data-theme-view-transition="black-hole"]::view-transition-old(root) {
      z-index: 1;
      mix-blend-mode: normal;
      transform-origin: center;
      animation: theme-black-hole-pull ${duration}ms cubic-bezier(.45, 0, .7, 1) both;
    }
    html[data-theme-view-transition="black-hole"]::view-transition-group(theme-black-hole-core) {
      z-index: 2;
    }
    html[data-theme-view-transition="black-hole"]::view-transition-new(theme-black-hole-core) {
      mix-blend-mode: normal;
      animation: theme-black-hole-ring ${duration}ms ease-in-out both;
    }
    @keyframes theme-black-hole-pull {
      0% { transform: rotate(0deg) scale(1); filter: brightness(1); }
      35% { transform: rotate(24deg) scale(.83); filter: brightness(.84); }
      72% { transform: rotate(155deg) scale(.29); filter: brightness(.53); }
      100% { transform: rotate(275deg) scale(0); filter: brightness(.25); }
    }
    @keyframes theme-black-hole-ring {
      0%, 100% { transform: scale(0); }
      36% { transform: scale(1.15); }
      88% { transform: scale(.82); }
    }
  `

  root.dataset.themeViewTransition = "black-hole"
  document.head.append(style)
  try {
    let transition: ViewTransition
    try {
      transition = document.startViewTransition(() => {
        change()
        document.body.append(hole)
      })
    } catch {
      change()
      return
    }
    await Promise.allSettled([transition.ready, transition.finished])
  } finally {
    hole.remove()
    style.remove()
    delete root.dataset.themeViewTransition
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = () => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    void playBlackHole(() => flushSync(() => setTheme(nextTheme)), quick)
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
