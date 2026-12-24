import Image from "next/image"
import Link from "next/link"

import { GitHubButton } from "@/components/github-button"

const repository = "PhatJack/theme-toggle-collection"

export async function SiteHeader() {
  const stars = await fetchStarCount()
  return (
    <header>
      <div className="mx-auto flex min-h-16.5 w-[calc(100%-48px)] max-w-6xl items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight whitespace-nowrap">
          <Image src="/logo.webp" alt="" width={57} height={32} className="h-auto w-14.25 shrink-0" />
          <span>
            Theme{" "}
            <span className="bg-linear-to-r from-[#a75000] via-[#a1388d] to-[#4356ba] bg-clip-text text-transparent dark:from-[#ffbd52] dark:via-[#f7a8de] dark:to-[#a4b7ff] forced-colors:bg-none forced-colors:text-current">
              Flow
            </span>
          </span>
        </Link>
        <GitHubButton href={`https://github.com/${repository}`} stars={stars} />
      </div>
    </header>
  )
}

async function fetchStarCount(): Promise<number | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) return null

    const { stargazers_count }: { stargazers_count?: unknown } = await response.json()
    return typeof stargazers_count === "number" ? stargazers_count : null
  } catch {
    return null
  }
}
