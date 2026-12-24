import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"

import "./tailwind.css"
import Providers from "./providers"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "Afterlight — Theme transitions",
  description: "Try nine full-page theme transitions built with Three.js and Liquid Glass UI.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn("antialiased font-sans motion-safe:scroll-smooth", fontMono.variable, inter.variable)}
    >
      <body className="bg-white text-[#292722] dark:bg-[#14151a] dark:text-[#e7e7ef]">
        <ThemeProvider defaultTheme="light">
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}
