"use client"

import { Copy, SquareTerminal } from "lucide-react"
import { useState } from "react"

import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass"
import { toast } from "@/components/liquid-glass/glass-toast"

const managers = {
  pnpm: { run: "pnpm dlx", add: "pnpm add" },
  npm: { run: "npx", add: "npm install" },
  yarn: { run: "yarn dlx", add: "yarn add" },
  bun: { run: "bunx", add: "bun add" },
}

type PackageManager = keyof typeof managers

const packageManagers = (Object.keys(managers) as PackageManager[]).map((value) => ({
  value,
  label: value,
}))

export function GlassCommandBlock({
  title,
  command,
  packages,
}: {
  title: string
  command: string
  packages?: { runtime: string; types: string }
}) {
  const [manager, setManager] = useState<PackageManager>("pnpm")
  const { run, add } = managers[manager]
  const commands = [`${run} ${command}`]
  if (packages) {
    commands.push(`${add} ${packages.runtime}`, `${add} -D ${packages.types}`)
  }
  const text = commands.join("\n")
  const copyLabel = packages ? "Copy commands" : "Copy command"

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success("Copied to clipboard")
    } catch {
      toast.error("Could not copy to clipboard")
    }
  }

  return (
    <GlassCard
      role="figure"
      aria-label={title}
      material="tinted"
      className="min-w-0 rounded-2xl [&>span[aria-hidden=true]]:shadow-none!"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-black/5 px-2 py-1.5 dark:border-white/10 sm:px-3">
        <SquareTerminal aria-hidden="true" className="size-4 shrink-0 text-neutral-600 dark:text-neutral-300" />
        <GlassTabs
          aria-label="Package manager"
          size="sm"
          value={manager}
          onValueChange={setManager}
          options={packageManagers}
          highlightClassName="bg-white ring-1 ring-inset ring-black/10 dark:bg-neutral-700 dark:ring-white/15"
          className="gap-0.5! bg-transparent! p-0! font-mono **:[[role=radio]]:px-1.5! sm:**:[[role=radio]]:px-2.5!"
        />
        <GlassButton
          type="button"
          aria-label={copyLabel}
          title={copyLabel}
          material="tinted"
          size="sm"
          className="ml-auto size-7! shrink-0 bg-transparent px-0! text-neutral-600 dark:text-neutral-300"
          icon={<Copy aria-hidden="true" className="size-3.5!" />}
          onClick={copyCommand}
        />
      </div>
      <pre className="min-w-0 px-3 py-4 text-left font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere sm:px-4 sm:text-sm">
        <code>{text}</code>
      </pre>
    </GlassCard>
  )
}
