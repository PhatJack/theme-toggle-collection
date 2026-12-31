import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { codeToHtml } from "shiki"

import { themeVariants, type ThemeVariant } from "@/data/varitants"

async function highlight(code: string, title: string) {
  const highlightedHtml = await codeToHtml(code, {
    lang: "tsx",
    themes: { light: "light-plus", dark: "dark-plus" },
    defaultColor: false,
    structure: "inline",
  })

  return { code, title, language: "TSX", highlightedHtml: highlightedHtml.replaceAll("<br>", "\n") }
}

async function readTransition(variant: ThemeVariant) {
  const path = `data/resource/${variant}.tsx`
  const code = await readFile(join(process.cwd(), path), "utf8")
  const componentPath = `components/${variant}`
  const [source, example, renderer] = await Promise.all([
    highlight(code, `${componentPath}.tsx`),
    usage(variant, componentPath),
    variant === "venom"
      ? readFile(join(process.cwd(), "data/resource/venom-renderer.js"), "utf8")
        .then((code) => ({ code, title: "components/venom-renderer.js", language: "JavaScript" }))
      : null,
  ])
  return { source, example, renderer }
}

function usage(variant: ThemeVariant, componentPath: string) {
  const usesWebGL = variant === "venom" || !("viewTransition" in themeVariants[variant])
  const gpuHint = usesWebGL ? '\n        {/* Set gpu={false} to skip the WebGL animation. */}' : ""
  const position = variant === "liquid-drag" ? ' position="top"' : ""
  return highlight(`"use client"

import { ThemeProvider } from "next-themes"
import { ThemeToggle } from "@/${componentPath}"

export default function Page() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <main className="grid min-h-screen place-items-center bg-white text-neutral-900 dark:bg-neutral-900 dark:text-white">${gpuHint}
        <ThemeToggle${usesWebGL ? " gpu={true}" : ""}${position} />
      </main>
    </ThemeProvider>
  )
}
`, "app/page.tsx")
}

export async function getThemeSources() {
  const variants = Object.keys(themeVariants) as ThemeVariant[]
  const entries = await Promise.all(variants.map(async (variant) => [variant, await readTransition(variant)] as const))

  const transitions = Object.fromEntries(entries) as Record<ThemeVariant, Awaited<ReturnType<typeof readTransition>>>
  return { transitions }
}

export type ThemeSources = Awaited<ReturnType<typeof getThemeSources>>
