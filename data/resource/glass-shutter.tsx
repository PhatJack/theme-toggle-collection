"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#9d86ff"

export async function playGlassShutter(change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band]")) return
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const duration = quick ? 920 : 1250
  const shutter = document.createElement("div")
  shutter.dataset.glassShutter = ""
  shutter.setAttribute("aria-hidden", "true")
  shutter.append(document.createElement("div"), document.createElement("div"))

  const style = document.createElement("style")
  style.textContent = `
    [data-glass-shutter] { position: fixed; inset: 0; pointer-events: none; }
    [data-glass-shutter] > div {
      position: absolute;
      inset-block: 0;
      width: calc(50% + 1px);
      background: linear-gradient(90deg, #292555 0%, #6559a6 65%, #a899e8 94%, #f6f1ff 99%, #fff 100%);
    }
    [data-glass-shutter] > :first-child { left: 0; view-transition-name: shutter-left; }
    [data-glass-shutter] > :last-child {
      right: 0;
      view-transition-name: shutter-right;
      background: linear-gradient(270deg, #292555 0%, #6559a6 65%, #a899e8 94%, #f6f1ff 99%, #fff 100%);
    }
    ::view-transition-group(root),
    ::view-transition-group(shutter-left),
    ::view-transition-group(shutter-right),
    ::view-transition-new(root) { animation: none; }
    ::view-transition-old(root) {
      z-index: 1;
      mix-blend-mode: normal;
      animation: shutter-swap ${duration}ms step-end both;
    }
    ::view-transition-new(root) { mix-blend-mode: normal; }
    ::view-transition-group(shutter-left),
    ::view-transition-group(shutter-right) { z-index: 2; }
    ::view-transition-new(shutter-left),
    ::view-transition-new(shutter-right) {
      --shutter-edge: -101%;
      mix-blend-mode: normal;
      animation: shutter-pass ${duration}ms both;
    }
    ::view-transition-new(shutter-right) { --shutter-edge: 101%; }
    @keyframes shutter-swap { 0% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes shutter-pass {
      0% { transform: translateX(var(--shutter-edge)); opacity: .78; animation-timing-function: cubic-bezier(.55,.04,.34,1); }
      46% { transform: translateX(0); opacity: 1; filter: brightness(1); }
      50% { transform: translateX(0); filter: brightness(1.45); }
      54% { transform: translateX(0); opacity: 1; filter: brightness(1); animation-timing-function: cubic-bezier(.4,0,.25,1); }
      100% { transform: translateX(var(--shutter-edge)); opacity: .78; }
    }
  `

  root.dataset.themeViewTransition = "glass-shutter"
  document.head.append(style)
  try {
    let transition: ViewTransition
    try {
      transition = document.startViewTransition(() => {
        change()
        document.body.append(shutter)
      })
    } catch {
      change()
      return
    }
    await Promise.allSettled([transition.ready, transition.finished])
  } finally {
    shutter.remove()
    style.remove()
    delete root.dataset.themeViewTransition
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = () => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    void playGlassShutter(() => flushSync(() => setTheme(nextTheme)), quick)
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
