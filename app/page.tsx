import { ArrowDown, TriangleAlert } from "lucide-react"
import Image from "next/image"

import { GpuEffectsSwitch } from "@/components/gpu-effects-switch"
import { SiteHeader } from "@/components/site-header"
import { ThemeCodeDialog, ThemeGallery } from "@/components/theme-transition"
import { getThemeSources } from "@/lib/theme-sources"

const stickers = {
  "sun-face": "top-[7%] left-[9%] rotate-16 max-[760px]:top-[17px]",
  "night-face": "top-[11%] left-[7%] -rotate-16 max-[760px]:top-8",
  bolt: "top-[39%] left-[5%] -rotate-19 max-[760px]:hidden",
  rainbow: "bottom-[17%] left-[16%] rotate-14 max-[760px]:hidden",
  orbit: "top-[10%] right-[7%] rotate-17 max-[760px]:top-7",
  comet: "top-[42%] right-[6%] rotate-9 max-[760px]:hidden",
  sparkles:
    "right-[13%] bottom-[18%] -rotate-9 max-[760px]:right-[8%] max-[760px]:bottom-[4%]",
}

const darkButton =
  "inline-flex w-fit items-center gap-[9px] rounded-xl border border-[#d7d8de] bg-[#202124] text-[13px] font-[650] whitespace-nowrap text-white hover:bg-[#3d3e40] dark:border-[#41424e] dark:bg-[#ededf2] dark:text-[#18191e] dark:hover:bg-[#d1d1d6]"

function Sticker({
  name,
  className = "mx-[0.04em] inline-block size-[0.73em] align-[-0.025em]",
}: {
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
  const sources = await getThemeSources()

  return (
    <>
      <SiteHeader />

      <main>
        <section
          id="intro"
          aria-labelledby="landing-title"
          className="relative isolate min-h-[clamp(570px,100svh-66px,770px)] overflow-clip px-6 pt-[clamp(64px,6.2vw,113px)] pb-24 text-[#17181b] max-[760px]:min-h-0 max-[760px]:pt-20 max-[760px]:pb-18.5 dark:text-[#f7f7fa]"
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
          <div className="relative mx-auto max-w-195 text-center">
            <h1
              id="landing-title"
              className="text-[clamp(2.17rem,5.5vw,4.8rem)] leading-[1.12] font-[520] tracking-tight max-[760px]:text-[clamp(2rem,7.9vw,3.25rem)]"
            >
              <span className="block">Switch between</span>
              <span className="block">
                <span className="whitespace-nowrap">
                  light <Sticker name="sun" />
                </span>
                {" and "}
                <span className="whitespace-nowrap">
                  dark <Sticker name="moon" />
                </span>
              </span>
              <span className="block">your way.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-[42ch] text-[clamp(0.94rem,1.5vw,1.06rem)] leading-[1.65] text-pretty text-[#555963] dark:text-[#bbbcc8]">
              Switch the whole page between light and dark with seventeen effects.
              Copy the code to use in your project.
            </p>
            <div className="mt-8.25 flex flex-wrap items-center justify-center gap-3">
              <ThemeCodeDialog
                variant="prism-fold"
                label="View sample code"
                sources={sources}
              />
              <a
                className={`${darkButton} min-h-12 px-4.5`}
                href="#transitions"
              >
                Explore transitions <ArrowDown aria-hidden="true" size={16} />
              </a>
            </div>
            <p className="mx-auto mt-5 flex w-fit max-w-[42ch] items-start gap-2 rounded-xl bg-[#a75000]/8 px-3 py-2 text-left text-xs leading-relaxed text-[#743e13] dark:bg-[#ffbd52]/12 dark:text-[#ffd49a]">
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0"
              />
              <span>
                Some transitions use the GPU via WebGL. Turn off GPU effects
                below to skip them.
              </span>
            </p>
            <div className="mt-4 flex justify-center">
              <GpuEffectsSwitch />
            </div>
          </div>
        </section>

        <section
          id="transitions"
          aria-label="Theme transitions"
          className="mx-auto w-[calc(100%-72px)] max-w-300 scroll-mt-4 overflow-x-clip pt-2.5 pb-7 [overflow-clip-margin:20px] max-[760px]:w-[calc(100%-40px)]"
        >
          <ThemeGallery sources={sources} />
        </section>
      </main>
    </>
  )
}
