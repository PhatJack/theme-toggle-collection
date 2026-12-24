import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ArrowDown, Star } from "lucide-react"
import Image from "next/image"

import { ThemeCodeDialog, ThemeGallery } from "@/components/theme-transition"

const stickers = {
  "sun-face": "top-[7%] left-[9%] rotate-16 max-[760px]:top-[17px]",
  "night-face": "top-[11%] left-[7%] -rotate-16 max-[760px]:top-8",
  bolt: "top-[39%] left-[5%] -rotate-19 max-[760px]:hidden",
  rainbow: "bottom-[17%] left-[16%] rotate-14 max-[760px]:hidden",
  orbit: "top-[10%] right-[7%] rotate-17 max-[760px]:top-7",
  comet: "top-[42%] right-[6%] rotate-9 max-[760px]:hidden",
  sparkles: "right-[13%] bottom-[18%] -rotate-9 max-[760px]:right-[8%] max-[760px]:bottom-[4%]",
}

const darkButton = "inline-flex w-fit items-center gap-[9px] rounded-xl border border-[#d7d8de] bg-[#202124] text-[13px] font-[650] whitespace-nowrap text-white hover:bg-[#3d3e40] dark:border-[#41424e] dark:bg-[#ededf2] dark:text-[#18191e] dark:hover:bg-[#d1d1d6]"
const githubButton = `${darkButton} min-h-[38px] px-3`

function Sticker({ name, className = "mx-[0.04em] inline-block size-[0.73em] align-[-0.025em]" }: {
  name: string
  className?: string
}) {
  return (
    <Image
      src={`/afterlight-stickers/${name}.png`}
      alt=""
      width={72}
      height={72}
      unoptimized
      className={className}
    />
  )
}

export default async function Page() {
  const [component, renderer, sweep] = await Promise.all([
    readFile(join(process.cwd(), "components/theme-toggle.tsx"), "utf8"),
    readFile(join(process.cwd(), "lib/three-theme-motion.ts"), "utf8"),
    readFile(join(process.cwd(), "lib/glass-theme-sweep.ts"), "utf8"),
  ])
  const sources = { component, renderer, sweep }

  return (
    <>
      <GitHubHeader />

      <main>
        <section
          id="gioi-thieu"
          aria-labelledby="landing-title"
          className="relative isolate min-h-[clamp(570px,100svh-66px,770px)] overflow-clip px-6 pt-[clamp(64px,6.2vw,113px)] pb-24 text-[#17181b] max-[760px]:min-h-0 max-[760px]:pt-20 max-[760px]:pb-[74px] dark:text-[#f7f7fa]"
        >
          <div
            className="pointer-events-none absolute inset-0 mx-auto max-w-[1660px]"
            aria-hidden="true"
          >
            {Object.entries(stickers).map(([name, placement]) => (
              <Sticker
                key={name}
                name={name}
                className={`absolute h-auto w-[clamp(48px,5vw,76px)] filter-[drop-shadow(2px_0_0_#fff)_drop-shadow(-2px_0_0_#fff)_drop-shadow(0_2px_0_#fff)_drop-shadow(0_-2px_0_#fff)_drop-shadow(0_2px_1px_rgb(30_33_45/23%))] max-[760px]:w-10 ${placement}`}
              />
            ))}
          </div>
          <div className="relative mx-auto max-w-[780px] text-center">
            <h1 id="landing-title" className="text-[clamp(2.17rem,5.5vw,4.8rem)] leading-[1.12] font-[520] tracking-tight max-[760px]:text-[clamp(2rem,7.9vw,3.25rem)]">
              <span className="block">Switch between</span>
              <span className="block">
                <span className="whitespace-nowrap">light <Sticker name="sun" /></span>
                {" and "}
                <span className="whitespace-nowrap">dark <Sticker name="moon" /></span>
              </span>
              <span className="block">your way.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-[42ch] text-[clamp(0.94rem,1.5vw,1.06rem)] leading-[1.65] text-pretty text-[#555963] dark:text-[#bbbcc8]">
              Switch the whole page between light and dark with nine effects built with Three.js and Liquid Glass. Copy the code to use in your project.
            </p>
            <div className="mt-[33px] flex flex-wrap items-center justify-center gap-3">
              <ThemeCodeDialog variant="prism-fold" label="View sample code" sources={sources} />
              <a className={`${darkButton} min-h-12 px-[18px]`} href="#bo-suu-tap">
                Explore transitions <ArrowDown aria-hidden="true" size={16} />
              </a>
            </div>
          </div>
        </section>

        <section
          id="bo-suu-tap"
          aria-labelledby="theme-gallery-title"
          className="mx-auto w-[calc(100%-72px)] max-w-[1200px] scroll-mt-4 overflow-x-clip pt-2.5 pb-7 [overflow-clip-margin:20px] max-[760px]:w-[calc(100%-40px)]"
        >
          <h2 id="theme-gallery-title" className="pt-4 pb-5 text-2xl font-semibold tracking-tight sm:text-3xl">
            Theme transition collection
          </h2>
          <ThemeGallery sources={sources} />
        </section>
      </main>
    </>
  )
}

async function GitHubHeader() {
  const { GITHUB_REPOSITORY, VERCEL_GIT_REPO_OWNER, VERCEL_GIT_REPO_SLUG } = process.env
  const repository = GITHUB_REPOSITORY ?? `${VERCEL_GIT_REPO_OWNER ?? ""}/${VERCEL_GIT_REPO_SLUG ?? ""}`
  const configured = /^[\w-]+\/(?!\.{1,2}$)[\w.-]+$/.test(repository)
  const stars = configured ? await fetchStarCount(repository) : null
  const count = stars === null ? "—" : new Intl.NumberFormat("en-US").format(stars)
  const label = (
    <>
      GitHub <Star size={14} fill="currentColor" aria-hidden="true" />
      <span aria-hidden="true">{count}</span>
    </>
  )

  return (
    <header>
      <div className="mx-auto flex min-h-[66px] w-[calc(100%-48px)] max-w-[1152px] items-center justify-end">
        {configured ? (
          <a
            className={githubButton}
            href={`https://github.com/${repository}`}
            aria-label={stars === null ? "View project on GitHub" : `View project on GitHub, ${count} ${stars === 1 ? "star" : "stars"}`}
          >
            {label}
          </a>
        ) : (
          <button className={`${githubButton} pointer-events-none opacity-60`} type="button" disabled aria-label="GitHub repository not configured">
            {label}
          </button>
        )}
      </div>
    </header>
  )
}

async function fetchStarCount(repository: string): Promise<number | null> {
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
