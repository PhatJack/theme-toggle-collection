import { readFile } from "node:fs/promises"
import { join } from "node:path"

import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./global.css"
import Providers from "./providers"
import { SiteFooter } from "@/components/site-footer"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import { Analytics } from "@vercel/analytics/next"
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const title = "Theme Flow"
const description =
  "Explore interactive light and dark mode transitions built with Three.js, Liquid Glass UI, and the View Transition API. Preview each effect and copy its source code."
const socialImage = { url: "/meta-img.webp", alt: "Theme Flow preview" }

export const metadata: Metadata = {
  metadataBase: new URL("https://theme-toggle-collection.vercel.app"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: title,
    locale: "en_US",
    title,
    description,
    images: [{ ...socialImage, width: 1581, height: 830, type: "image/webp" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [socialImage],
  },
  icons: {
    icon: {
      url: "/favicons/favicon-96x96.png",
      type: "image/png",
      sizes: "96x96",
    },
    apple: {
      url: "/favicons/apple-touch-icon.png",
      type: "image/png",
      sizes: "180x180",
    },
  },
  manifest: "/favicons/site.webmanifest",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const license = await readFile(join(process.cwd(), "LICENSE"), "utf8")

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased motion-safe:scroll-smooth",
        fontMono.variable,
        inter.variable
      )}
    >
      <body className="bg-white bg-linear-to-br from-[#a75000]/10 via-[#a1388d]/8 to-[#4356ba]/12 text-[#292722] dark:bg-[#14151a] dark:bg-none dark:text-[#e7e7ef]">
        <ThemeProvider defaultTheme="light">
          <Providers>
            {children}
            <SiteFooter license={license} />
          </Providers>
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
