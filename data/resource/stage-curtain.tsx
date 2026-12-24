"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { flushSync } from "react-dom"

import { GlassButton } from "@/components/liquid-glass/glass-button"

const accent = "#d46785"

export async function playStageCurtain(change: () => void, quick = false) {
  const root = document.documentElement
  if (root.hasAttribute("data-theme-view-transition") || document.querySelector("[data-sweep-band]")) return
  if (typeof Element.prototype.animate !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change()
    return
  }

  const duration = quick ? 1400 : 2200
  const stage = document.createElement("div")
  stage.dataset.stageCurtain = ""
  stage.dataset.glassSkip = ""
  stage.setAttribute("aria-hidden", "true")
  stage.append(document.createElement("div"), document.createElement("div"), document.createElement("div"))

  // ponytail: Keep the curved hem static and below the viewport until the panel lifts. Animate folds separately only if they need to ripple.
  const style = document.createElement("style")
  style.textContent = `
    [data-stage-curtain] {
      position: fixed;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      isolation: isolate;
      z-index: 2147483647;
    }
    [data-stage-curtain] > div { position: absolute; top: 0; }
    [data-stage-curtain] > :nth-child(-n+2) {
      width: calc(50% + 1px);
      height: 160%;
      background:
        linear-gradient(180deg, #19030be0, transparent 30%, #1e020b60 70%, #16020bd9),
        linear-gradient(var(--fold-angle), transparent 85%, #24040fd9 99%),
        repeating-linear-gradient(var(--fold-angle), #350717 0%, #741a33 2%, #9a2945 4%, #65132d 6%, #350717 9%);
      will-change: transform;
      animation: stage-curtain-pass ${duration}ms both;
    }
    [data-stage-curtain] > :first-child {
      left: 0;
      --fold-angle: 90deg;
      --pull: -1;
      clip-path: inset(0 round 0 0 95% 0 / 0 0 36% 0);
      transform-origin: top left;
    }
    [data-stage-curtain] > :nth-child(2) {
      right: 0;
      --fold-angle: 270deg;
      --pull: 1;
      clip-path: inset(0 round 0 0 0 95% / 0 0 0 36%);
      transform-origin: top right;
    }
    [data-stage-curtain] > :last-child {
      inset-inline: 0;
      bottom: 0;
      background:
        radial-gradient(ellipse 27% 70% at 50% 64%, #ffd7a35c, transparent 98%),
        conic-gradient(from 166deg at 50% -8%, transparent, #ffe1ac18 6deg, #ffe1ac30 14deg, #ffe1ac18 22deg, transparent 28deg);
      mix-blend-mode: screen;
      animation: stage-spotlight-sweep ${duration}ms linear both;
    }
    @keyframes stage-curtain-pass {
      0%, 100% {
        transform: translate(calc(var(--pull) * 18%), -68%) skewX(calc(var(--pull) * 10deg)) scale(.55, .62);
      }
      0% { animation-timing-function: cubic-bezier(.4,0,.22,1); }
      34%, 68% { transform: translate(0, 0) skewX(0) scale(1); }
      68% { animation-timing-function: cubic-bezier(.42,0,.3,1); }
    }
    @keyframes stage-spotlight-sweep {
      0%, 34% { transform: translateX(-62%) skewX(12deg); opacity: 0; }
      42% { opacity: 1; }
      60% { opacity: 1; }
      68%, 100% { transform: translateX(62%) skewX(-12deg); opacity: 0; }
    }
  `

  root.dataset.themeViewTransition = "stage-curtain"
  document.head.append(style)
  document.body.append(stage)
  try {
    const swap = stage.animate([], duration / 2)
      .finished.then(change, change)
    await Promise.allSettled([swap, ...stage.getAnimations({ subtree: true }).map(({ finished }) => finished)])
  } finally {
    stage.remove()
    style.remove()
    delete root.dataset.themeViewTransition
  }
}

export function ThemeToggle({ quick = false }: { quick?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()

  const handleClick = () => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark"
    void playStageCurtain(() => flushSync(() => setTheme(nextTheme)), quick)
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
