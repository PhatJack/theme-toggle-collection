"use client"

import { Copy } from "lucide-react"
import { Fragment, useEffect, useState, type CSSProperties } from "react"
import type { BundledLanguage, ThemedToken } from "shiki/bundle/web"

import { GlassActionButton } from "@/components/liquid-glass"
import { toast } from "@/components/liquid-glass/glass-toast"
import { cn } from "@/lib/utils"

export type GlassCodeBlockProps = {
  code: string
  title?: string
  language?: string
  className?: string
}

export function GlassCodeBlock({ code, title, language, className }: GlassCodeBlockProps) {
  const lang = language?.trim().toLowerCase()
  const [highlighted, setHighlighted] = useState<{
    code: string
    language: string
    lines: ThemedToken[][]
  }>()

  useEffect(() => {
    if (!lang) return

    let active = true
    void import("shiki/bundle/web")
      .then(async ({ bundledLanguages, codeToTokens }) => {
        if (!active || !Object.hasOwn(bundledLanguages, lang)) return

        const { tokens } = await codeToTokens(code, {
          lang: lang as BundledLanguage,
          themes: { light: "light-plus", dark: "dark-plus" },
          defaultColor: false,
        })
        if (active) setHighlighted({ code, language: lang, lines: tokens })
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [code, lang])

  const lines = highlighted?.code === code && highlighted.language === lang ? highlighted.lines : null

  return (
    <figure className={cn("min-w-0 rounded-xl border border-border bg-card text-card-foreground", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-t-xl border-b border-border bg-muted/40 px-4 py-2">
        <span className="min-w-0 wrap-anywhere text-sm font-medium">
          {title ?? language ?? "Code"}
          {title && language && <span className="ml-2 text-xs text-muted-foreground">{language}</span>}
        </span>
        <GlassActionButton
          size="md"
          material="tinted"
          className="ml-auto bg-primary text-primary-foreground"
          icon={<Copy aria-hidden="true" />}
          pendingLabel="Copying"
          successLabel="Copied"
          errorLabel="Copy failed. Retry"
          resetAfter={1800}
          resetKey={code}
          onAction={async () => {
            await navigator.clipboard.writeText(code)
            toast.success("Code copied to clipboard")
          }}
          onActionError={() => toast.error("Could not copy code")}
        >
          Copy code
        </GlassActionButton>
      </figcaption>
      <div
        role="region"
        aria-label={title ? `${title} code` : "Code sample"}
        tabIndex={0}
        className="max-h-96 overflow-auto rounded-b-xl p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <pre className="font-mono text-sm leading-relaxed">
          <code className="[&>span]:text-(--shiki-light) dark:[&>span]:text-(--shiki-dark)">
            {lines ? lines.map((tokens, index) => (
              <Fragment key={index}>
                {index > 0 && "\n"}
                {tokens.map((token) => (
                  <span key={token.offset} style={token.htmlStyle as CSSProperties}>
                    {token.content}
                  </span>
                ))}
              </Fragment>
            )) : code}
          </code>
        </pre>
      </div>
    </figure>
  )
}
