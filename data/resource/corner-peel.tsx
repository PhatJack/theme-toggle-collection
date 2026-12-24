"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass"

const accent = "#dd92cb"

export async function playCornerPeel(change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band]")) return
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const duration = quick ? 900 : 1200
  const rim = document.createElement("div")
  rim.dataset.cornerPeelRim = ""
  rim.setAttribute("aria-hidden", "true")

  // ponytail: Shade the curved rim in CSS. A 3D renderer is only needed to texture a folded sheet.
  const style = document.createElement("style")
  style.textContent = `
    [data-corner-peel-rim] {
      position: fixed;
      inset: 0;
      pointer-events: none;
      view-transition-name: corner-peel-rim;
      background: linear-gradient(132deg, #d6c4ff, #fff4db 42%, #ffd4ef 68%, #b4adf6);
    }
    ::view-transition-group(root),
    ::view-transition-group(corner-peel-rim),
    ::view-transition-old(root) { animation: none; }
    ::view-transition-old(root) { mix-blend-mode: normal; }
    ::view-transition-group(corner-peel-rim) { z-index: 2; }
    ::view-transition-new(root),
    ::view-transition-new(corner-peel-rim) {
      animation: corner-peel-travel ${duration}ms cubic-bezier(.55,.04,.28,1) both;
      mix-blend-mode: normal;
      mask-position: top left;
      mask-repeat: no-repeat;
    }
    ::view-transition-new(root) {
      mask-image: radial-gradient(ellipse 100% 100% at top left, #000 89%, transparent 90%);
    }
    ::view-transition-new(corner-peel-rim) {
      mask-image: radial-gradient(ellipse 100% 100% at top left,
        transparent 82%, #0005 86%, #000 89%, #0009 90%, transparent 94%);
    }
    @keyframes corner-peel-travel {
      from { mask-size: 0% 0%; }
      to { mask-size: 170% 170%; }
    }
  `

  root.dataset.themeViewTransition = "corner-peel"
  document.head.append(style)
  try {
    let transition: ViewTransition
    try {
      transition = document.startViewTransition(() => {
        change()
        document.body.append(rim)
      })
    } catch {
      change()
      return
    }
    await Promise.allSettled([transition.ready, transition.finished])
  } finally {
    rim.remove()
    style.remove()
    delete root.dataset.themeViewTransition
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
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
      onClick={() => {
        const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
        void playCornerPeel(() => flushSync(() => setTheme(nextTheme)), quick)
      }}
    />
  )
}
