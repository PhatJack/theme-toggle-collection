import type { Metadata } from "next"
import Link from "next/link"

import { PageCurl } from "./page-curl"
import styles from "./page-curl.module.css"

export const metadata: Metadata = {
  title: "Page Curl | Theme Flow",
  description: "Drag the corner of the page to switch between light and dark.",
  alternates: { canonical: "/page-curl" },
  openGraph: { title: "Page Curl | Theme Flow", url: "/page-curl" },
}

export default function Page() {
  return (
    <main>
      <PageCurl>
        <header className={styles.header}>
          <Link href="/">← Theme Flow</Link>
        </header>
        <div className={styles.intro}>
          <h1>Page Curl</h1>
          <p>
            Drag or click the bottom-right corner to turn the page and switch
            themes.
          </p>
          <a href="https://byphongphan.com/">Inspired by Phong Phan</a>
        </div>
      </PageCurl>
    </main>
  )
}
