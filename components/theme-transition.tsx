"use client"

import { ArrowUpRight, Check, Code, Copy, CopyX, File } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { GlassCodeBlock } from "@/components/glass-code-block"
import { GlassCommandBlock } from "@/components/glass-command-block"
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
import { ThemeToggle } from "@/components/theme-toggle"
import {
  themeVariants,
  type ThemeVariant,
  type ThemeVariantConfig,
} from "@/data/varitants"
import type { ThemeSources } from "@/lib/theme-sources"

const utilityButton =
  "w-8 border border-[#e4dfd8] bg-[#eeeae3] px-0! text-[#292722] hover:border-[#57534d] dark:border-[#282a34] dark:bg-[#282933] dark:text-[#e7e7ef] dark:hover:border-[#bfc3d1]"
const installGlassButton =
  "shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/button.json"
const cardClass =
  "max-56.25:min-h-56.25 grid h-full min-h-65.75 grid-rows-[auto_1fr_auto] rounded-[21px] px-5 py-4.75 [&>span[aria-hidden]]:shadow-[0_3px_10px_rgb(20_21_26/0.1)]!"
const cardTitleClass =
  "w-fit rounded-full border border-[#e4dfd8] bg-[#eeeae3] px-2.75 py-0.75 text-[11px]/[14px] font-semibold text-[#292722] dark:border-[#282a34] dark:bg-[#282933] dark:text-[#e7e7ef]"

function ThemeCodeFiles({
  variant,
  sources,
}: {
  variant: ThemeVariant
  sources: ThemeSources
}) {
  const { source, example } = sources.transitions[variant]
  const config = themeVariants[variant]
  const usesThree = "effect" in config || "refraction" in config
  const [view, setView] = useState<"code" | "usage">("code")

  return (
    <div className="grid min-h-0 min-w-0 grid-cols-1 gap-3 overflow-x-hidden overflow-y-auto">
      <GlassTabs
        aria-label="Code view"
        size="sm"
        className="w-fit"
        value={view}
        onValueChange={setView}
        options={[
          { value: "code", label: "Code" },
          { value: "usage", label: "Usage" },
        ]}
      />
      {view === "code" ? (
        <>
          <p className="text-left text-sm font-medium">Required dependencies</p>
          <GlassCommandBlock
            title="Install dependencies"
            command={installGlassButton}
            packages={
              usesThree
                ? { runtime: "three", types: "@types/three" }
                : undefined
            }
          />
          {usesThree && (
            <GlassCommandBlock
              title="Install dependencies"
              command={installGlassButton}
              packages={
                usesThree
                  ? { runtime: "three", types: "@types/three" }
                  : undefined
              }
            />
          )}
          <p className="text-left text-sm font-medium">Source code</p>
          <GlassCodeBlock key="code" {...source} />
        </>
      ) : (
        <>
          <p className="text-left text-sm">
            Set up shadcn/ui and{" "}
            <a
              className="underline underline-offset-2"
              href="https://ui.shadcn.com/docs/dark-mode/next"
            >
              dark mode for Next.js
            </a>
            . The Glass Button installer adds <code>@ui-sdk/core</code> and{" "}
            <code>@ui-sdk/react</code>.
            {"sweep" in config && (
              <>
                {" Also install the "}
                <a
                  className="underline underline-offset-2"
                  href="https://liquidglass.onemorethink.dev/docs/sweep"
                >
                  Liquid Glass Sweep component
                </a>
                .
              </>
            )}
          </p>
          <p className="text-left text-sm">
            In <code>tsconfig.json</code>, set{" "}
            <code>compilerOptions.target</code> to <code>ES2018</code> or later.
            TypeScript requires this target for the regular expression{" "}
            <code>s</code> flag used by Liquid Glass.
          </p>
          <GlassCodeBlock key="usage" {...example} />
        </>
      )}
    </div>
  )
}

export function ThemeCodeDialog({
  variant,
  label,
  sources,
}: {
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
        className={
          label
            ? "rounded-xl border border-[#d7d8de] bg-white text-[#17181b] dark:border-[#41424e] dark:bg-[#14151a] dark:text-[#f7f7fa]"
            : utilityButton
        }
        icon={<Code aria-hidden="true" />}
      >
        {label}
      </GlassDialogTrigger>
      <GlassDialogContent className="w-[min(52rem,calc(100%-2rem))]!">
        <GlassDialogTitle>{name}</GlassDialogTitle>
        <ThemeCodeFiles variant={variant} sources={sources} />
        <GlassDialogFooter>
          <GlassDialogClose>Close</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  )
}

function ThemeCard({
  variant,
  sources,
}: {
  variant: ThemeVariant
  sources: ThemeSources
}) {
  const config: ThemeVariantConfig = themeVariants[variant]
  const { name, note, author } = config
  const [copy, setCopy] = useState<"idle" | "done" | "error">("idle")
  const CopyIcon = copy === "done" ? Check : copy === "error" ? CopyX : Copy
  const copyLabel =
    copy === "error"
      ? `Retry copying code for ${name}`
      : `Copy code for ${name}`

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(
        sources.transitions[variant].source.code
      )
      setCopy("done")
      toast.success("Code copied to clipboard")
    } catch {
      setCopy("error")
      toast.error("Could not copy code")
    }
  }

  return (
    <li>
      <GlassCard live className={cardClass}>
        <div className="flex min-h-5.25 items-center text-[11px] font-[550] text-[#57534d] dark:text-[#bfc3d1]">
          <span>{note}</span>
        </div>
        <div className="grid min-h-36.5 place-items-center">
          <ThemeToggle variant={variant} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className={cardTitleClass}>{name}</h3>
            {author && (
              <p className="mt-1 text-xs wrap-anywhere text-muted-foreground">
                By{" "}
                {author.github ? (
                  <a
                    href={author.github}
                    className="rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {author.name}
                  </a>
                ) : (
                  author.name
                )}
              </p>
            )}
          </div>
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
    <ul
      className="grid grid-cols-3 gap-5 max-[760px]:grid-cols-2 max-[760px]:gap-3.5 max-[520px]:grid-cols-1"
      role="list"
    >
      <li>
        <Link
          href="/page-curl"
          aria-labelledby="page-curl-card-title"
          className="group block h-full rounded-[21px] focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <GlassCard className={cardClass}>
            <p className="flex min-h-5.25 items-center text-[11px] font-[550] text-[#57534d] dark:text-[#bfc3d1]">
              Drag the corner to turn the page
            </p>
            <div className="grid min-h-36.5 place-items-center">
              <File aria-hidden="true" size={52} strokeWidth={1.25} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <h3 id="page-curl-card-title" className={cardTitleClass}>
                Page Curl
              </h3>
              <span className="flex items-center gap-1 text-xs group-hover:underline">
                Open demo <ArrowUpRight aria-hidden="true" size={15} />
              </span>
            </div>
          </GlassCard>
        </Link>
      </li>
      {(Object.keys(themeVariants) as ThemeVariant[]).map((variant) => (
        <ThemeCard key={variant} variant={variant} sources={sources} />
      ))}
    </ul>
  )
}
