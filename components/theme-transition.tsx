"use client"

import { Check, Code, Copy, CopyX } from "lucide-react"
import { useState } from "react"

import { GlassCodeBlock } from "@/components/glass-code-block"
import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass"
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "@/components/liquid-glass/glass-dialog"
import { toast } from "@/components/liquid-glass/glass-toast"
import { ThemeToggle, themeVariants, type ThemeVariant } from "@/components/theme-toggle"

type ThemeSources = { component: string; renderer: string; sweep: string }

const utilityButton = "w-8 border border-[#e4dfd8] bg-[#eeeae3] px-0! text-[#292722] hover:border-[#57534d] dark:border-[#282a34] dark:bg-[#282933] dark:text-[#e7e7ef] dark:hover:border-[#bfc3d1]"

function ThemeCodeFiles({ variant, sources }: { variant: ThemeVariant; sources: ThemeSources }) {
  const files = {
    component: { title: "components/theme-toggle.tsx", language: "TSX", code: sources.component },
    renderer: "sweep" in themeVariants[variant]
      ? { title: "lib/glass-theme-sweep.ts", language: "TS", code: sources.sweep }
      : { title: "lib/three-theme-motion.ts", language: "TS", code: sources.renderer },
    usage: {
      title: "app/page.tsx",
      language: "TSX",
      code: `"use client"

// Requires the Liquid Glass UI kit, next-themes, lucide-react, and three.
import { ThemeProvider } from "next-themes"
import { GlassSurfaceProvider } from "@/components/liquid-glass/glass-surface"
import { ThemeToggle } from "@/components/theme-toggle"

export default function Example() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <GlassSurfaceProvider surface="liquid">
        <main className="grid min-h-screen place-items-center [background:Canvas] text-[CanvasText]">
          <ThemeToggle variant="${variant}" />
        </main>
      </GlassSurfaceProvider>
    </ThemeProvider>
  )
}
`,
    },
  }
  const [file, setFile] = useState<keyof typeof files>("component")

  return (
    <div className="grid min-h-0 gap-3 overflow-y-auto">
      <GlassTabs
        aria-label="Code view"
        size="sm"
        className="w-fit"
        value={file}
        onValueChange={setFile}
        options={[
          { value: "component", label: "Switch" },
          { value: "renderer", label: "Renderer" },
          { value: "usage", label: "Usage" },
        ]}
      />
      <GlassCodeBlock key={file} {...files[file]} />
    </div>
  )
}

export function ThemeCodeDialog({ variant, label, sources }: {
  variant: ThemeVariant
  label?: string
  sources: ThemeSources
}) {
  const { name } = themeVariants[variant]
  const action = label ?? `View code for ${name}`

  return (
    <GlassDialog>
      <GlassDialogTrigger
        aria-label={action}
        title={action}
        size={label ? "lg" : "sm"}
        material="tinted"
        className={label
          ? "rounded-xl border border-[#d7d8de] bg-white text-[#17181b] dark:border-[#41424e] dark:bg-[#14151a] dark:text-[#f7f7fa]"
          : utilityButton}
        icon={<Code aria-hidden="true" />}
      >
        {label}
      </GlassDialogTrigger>
      <GlassDialogContent className="w-[min(52rem,calc(100%-2rem))]!">
        <GlassDialogTitle>{name}</GlassDialogTitle>
        <ThemeCodeFiles variant={variant} sources={sources} />
        <GlassDialogFooter><GlassDialogClose>Close</GlassDialogClose></GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  )
}

function ThemeCard({ variant, sources }: { variant: ThemeVariant; sources: ThemeSources }) {
  const { name, note } = themeVariants[variant]
  const [copy, setCopy] = useState<"idle" | "done" | "error">("idle")
  const CopyIcon = copy === "done" ? Check : copy === "error" ? CopyX : Copy
  const copyLabel =
    copy === "error" ? `Retry copying switch source for ${name}` : `Copy switch source for ${name}`

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(sources.component)
      setCopy("done")
      toast.success("Code copied to clipboard")
    } catch {
      setCopy("error")
      toast.error("Could not copy code")
    }
  }

  return (
    <li>
      <GlassCard className="grid h-full min-h-[263px] grid-rows-[auto_1fr_auto] rounded-[21px] px-5 py-[19px] max-[520px]:min-h-[225px] [&>span[aria-hidden]]:shadow-[0_3px_10px_rgb(20_21_26/0.1)]!">
        <div className="flex min-h-[21px] items-center text-[11px] font-[550] text-[#57534d] dark:text-[#bfc3d1]">
          <span>{note}</span>
        </div>
        <div className="grid min-h-[146px] place-items-center">
          <ThemeToggle variant={variant} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="w-fit rounded-full border border-[#e4dfd8] bg-[#eeeae3] px-[11px] py-[3px] text-[11px]/[14px] font-semibold text-[#292722] dark:border-[#282a34] dark:bg-[#282933] dark:text-[#e7e7ef]">
            {name}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            <GlassButton
              aria-label={copyLabel}
              title={copyLabel}
              size="sm"
              material="tinted"
              className={utilityButton}
              icon={<CopyIcon aria-hidden="true" />}
              onClick={copyCode}
            />
            <ThemeCodeDialog variant={variant} sources={sources} />
          </div>
        </div>
      </GlassCard>
    </li>
  )
}

export function ThemeGallery({ sources }: { sources: ThemeSources }) {
  return (
    <ul className="grid grid-cols-3 gap-5 max-[760px]:grid-cols-2 max-[760px]:gap-3.5 max-[520px]:grid-cols-1" role="list">
      {(Object.keys(themeVariants) as ThemeVariant[]).map((variant) => (
        <ThemeCard key={variant} variant={variant} sources={sources} />
      ))}
    </ul>
  )
}
