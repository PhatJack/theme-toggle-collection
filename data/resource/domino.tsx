"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#e17a5c"
const defaultSelector = "main :is(h1, h2, p, article, button), [data-domino]"

// Pass a selector for the blocks whose snapshots should tip over.
export async function playDomino(change: () => void, quick = false, selector = defaultSelector) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band]")) return
  if (typeof document.startViewTransition !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const viewport = window.visualViewport
  const left = viewport?.offsetLeft ?? 0
  const top = viewport?.offsetTop ?? 0
  const right = left + (viewport?.width ?? root.clientWidth)
  const bottom = top + (viewport?.height ?? root.clientHeight)

  // ponytail: Skip slivers at the viewport edge and cap each switch at twelve snapshots.
  const targets = Array.from(document.querySelectorAll<HTMLElement>(selector))
    .filter((element) => !element.parentElement?.closest(selector))
    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
    .filter(({ rect }) => {
      const visibleWidth = Math.min(rect.right, right) - Math.max(rect.left, left)
      const visibleHeight = Math.min(rect.bottom, bottom) - Math.max(rect.top, top)
      return rect.width > 0 && rect.height > 0 &&
        visibleWidth >= Math.min(rect.width / 2, 32) && visibleHeight >= Math.min(rect.height / 2, 64)
    })
    .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
    .slice(0, 12)

  if (!targets.length) {
    change()
    return
  }

  const down = quick ? 240 : 320
  const up = quick ? 315 : 420
  const stagger = quick ? 65 : 95
  const blocks = targets.map(({ element }, index) => ({
    element,
    name: `theme-domino-${index}`,
    delay: index * stagger,
    originalName: element.style.getPropertyValue("view-transition-name"),
    originalPriority: element.style.getPropertyPriority("view-transition-name"),
  }))

  const scope = 'html[data-theme-view-transition="domino"]'
  const style = document.createElement("style")
  style.textContent = `
    ${scope}::view-transition-group(root),
    ${scope}::view-transition-new(root) { animation: none; }
    ${scope}::view-transition-new(root) { mix-blend-mode: normal; }
    ${scope}::view-transition-old(root) { display: none; }
    ${blocks.map(({ name, delay }) => `
      ${scope}::view-transition-group(${name}) { animation: none; z-index: 2; }
      ${scope}::view-transition-old(${name}),
      ${scope}::view-transition-new(${name}) {
        transform-origin: center bottom;
        mix-blend-mode: normal;
      }
      ${scope}::view-transition-old(${name}) {
        animation: theme-domino-down ${down}ms ease-in ${delay}ms both;
      }
      ${scope}::view-transition-new(${name}) {
        animation: theme-domino-up ${up}ms ease-out ${delay + down}ms both;
      }
    `).join("")}
    @keyframes theme-domino-down {
      from { transform: perspective(900px) rotateX(0deg); opacity: 1; }
      99% { opacity: 1; }
      to { transform: perspective(900px) rotateX(-90deg); opacity: 0; }
    }
    @keyframes theme-domino-up {
      from { transform: perspective(900px) rotateX(-90deg); }
      70% { transform: perspective(900px) rotateX(12deg); }
      to { transform: perspective(900px) rotateX(0deg); }
    }
  `

  root.dataset.themeViewTransition = "domino"
  document.head.append(style)
  for (const { element, name } of blocks) element.style.setProperty("view-transition-name", name, "important")

  const listeners = new AbortController()
  try {
    let transition: ViewTransition
    try {
      transition = document.startViewTransition(change)
    } catch {
      change()
      return
    }

    // The snapshots are pinned to the old viewport. Reveal the live page as soon as it moves.
    const revealPage = () => transition.skipTransition()
    const options = { passive: true, signal: listeners.signal }
    window.addEventListener("scroll", revealPage, { ...options, capture: true })
    window.addEventListener("resize", revealPage, options)
    viewport?.addEventListener("scroll", revealPage, options)
    viewport?.addEventListener("resize", revealPage, options)

    await Promise.allSettled([transition.ready, transition.finished])
  } finally {
    listeners.abort()
    for (const { element, originalName, originalPriority } of blocks) {
      element.style.setProperty("view-transition-name", originalName, originalPriority)
    }
    style.remove()
    delete root.dataset.themeViewTransition
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = () => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    void playDomino(() => flushSync(() => setTheme(nextTheme)), quick)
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
