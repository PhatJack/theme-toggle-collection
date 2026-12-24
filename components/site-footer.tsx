"use client"

import Image from "next/image"
import Link from "next/link"
import { Bricolage_Grotesque } from "next/font/google"
import { useRef, useState } from "react"

import { GlassTabs } from "@/components/liquid-glass"
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog"

const wordmarkFont = Bricolage_Grotesque({ subsets: ["latin"], weight: "800", preload: false })

const repository = "https://github.com/PhatJack/theme-toggle-collection"
const request = new URLSearchParams({
  title: "Transition request: ",
  body: "Describe the effect you would like to see.\n\nWhat should move, and when should the theme switch?\n\nAttach an image or video if you have one.",
})
const groups = [
  {
    title: "Contribute",
    links: [
      { label: "Submit a Transition", href: `${repository}/fork` },
      { label: "Submit Guide", href: `${repository}/blob/master/CONTRIBUTING.md` },
      { label: "Request a Transition", href: `${repository}/issues/new?${request}` },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "GitHub", href: repository },
      { label: "X", href: "https://x.com/jackphat693" },
      { label: "Issues & Feedback", href: `${repository}/issues` },
    ],
  },
]
const legalTabs = [
  { value: "privacy", label: "Privacy Policy" },
  { value: "license", label: "MIT License" },
] as const
type LegalTab = (typeof legalTabs)[number]["value"]

export function SiteFooter({ license }: { license: string }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<LegalTab>("privacy")
  const opener = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)

  return (
    <footer className="relative isolate mt-12 overflow-clip text-sm text-[#272420] dark:text-[#eeecee]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[clamp(17rem,74vw,21rem)] mask-[linear-gradient(to_bottom,transparent,transparent_10%,black_55%,black_72%,transparent)] sm:h-[39%] lg:h-[76%]"
      >
        <Image
          src="/footer-landscape.webp"
          alt=""
          fill
          preload
          unoptimized
          className="object-cover object-[50%_58%] saturate-80 dark:brightness-55 dark:saturate-75"
        />
      </div>

      <div className="relative z-10 mx-auto grid w-[calc(100%-40px)] max-w-300 gap-10 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.35fr)] lg:gap-14">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-md text-base font-semibold tracking-tight">
            <Image src="/logo.webp" alt="" width={48} height={27} className="h-auto w-12 shrink-0" />
            Theme Flow
          </Link>
          <h2 className="mt-4 text-xl font-semibold tracking-tight">Switch themes, your way.</h2>
          <p className="mt-5 text-xs text-[#48443f] dark:text-[#cfccd2]">© 2026 Made w/ ❤️ from Jack Phat</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
          <div>
            <h2 className="font-semibold">Legal</h2>
            <ul className="mt-3 grid gap-1 text-[#48443f] dark:text-[#cfccd2]">
              {legalTabs.map(({ value, label }) => (
                <li key={value}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className="min-h-8 cursor-pointer text-left hover:underline"
                    onClick={(event) => {
                      opener.current = event.currentTarget
                      if (content.current) content.current.scrollTop = 0
                      setTab(value)
                      setOpen(true)
                    }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-semibold uppercase">{title}</h2>
              <ul className="mt-3 grid gap-1 text-[#48443f] dark:text-[#cfccd2]">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <Link target="_blank" href={href} className="inline-flex min-h-8 items-center hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <p
        aria-hidden="true"
        className={`${wordmarkFont.className} pointer-events-none relative z-10 mx-3 mt-[clamp(5rem,10vw,12rem)] overflow-hidden text-center text-[min(16vw,15rem)] leading-[1cap] tracking-[-0.065em] whitespace-nowrap text-[#faf8f3] select-none dark:text-[#eeecef]`}
      >
        Theme Flow
      </p>

      <GlassDialog open={open} onOpenChange={setOpen}>
        <GlassDialogContent
          className="w-[min(40rem,calc(100%-2rem))]!"
          finalFocus={() => opener.current}
        >
          <GlassDialogTitle>Legal</GlassDialogTitle>
          <GlassTabs
            aria-label="Legal documents"
            className="w-fit"
            size="sm"
            options={legalTabs}
            value={tab}
            onValueChange={setTab}
          />
          <div
            key={tab}
            ref={content}
            role="region"
            aria-label={tab === "privacy" ? "Privacy Policy" : "MIT License"}
            tabIndex={0}
            className="max-h-80 min-h-0 overflow-x-hidden overflow-y-auto rounded-md p-1"
          >
            {tab === "privacy" ? (
              <div className="grid gap-3 text-sm leading-relaxed">
                <p>Theme Flow stores your theme preference in your browser’s local storage so it can restore your choice on your next visit.</p>
                <p>When you select Copy code, Theme Flow writes the selected example to your clipboard.</p>
                <p>Links to GitHub and X take you to those services when you select them. Their privacy policies apply there.</p>
              </div>
            ) : (
              <pre className="font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">{license}</pre>
            )}
          </div>
          <GlassDialogFooter>
            <GlassDialogClose>Close</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </footer>
  )
}
