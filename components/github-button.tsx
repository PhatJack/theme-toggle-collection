"use client"

import { Star } from "lucide-react"

import { GlassButton } from "@/components/liquid-glass/glass-button"

export function GitHubButton({ href, stars }: { href: string; stars: number | null }) {
  const count = stars === null ? "—" : new Intl.NumberFormat("en-US").format(stars)
  const label = stars === null
    ? "View project on GitHub"
    : `View project on GitHub, ${count} ${stars === 1 ? "star" : "stars"}`

  return (
    <GlassButton
      asChild
      material="tinted"
      size="md"
      className="bg-[#202124] text-white dark:bg-[#ededf2] dark:text-[#18191e]"
      icon={<Star fill="currentColor" aria-hidden="true" />}
    >
      <a href={href} aria-label={label}>GitHub {count}</a>
    </GlassButton>
  )
}
