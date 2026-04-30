import type { Metadata, Viewport } from "next"
import { JetBrains_Mono } from "next/font/google"
import "./globals.css"

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-jetbrains-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "СЕТЕВОЙ АНАЛИЗАТОР // ДОСТУП",
  description: "Программа-болванка для сцены сериала. Не реальный инструмент.",
}

export const viewport: Viewport = {
  themeColor: "#05090d",
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru" className={`${jetbrainsMono.variable} bg-[#05090d]`}>
      <body className="font-mono antialiased bg-[#05090d] text-[#d7e7ec] overflow-hidden">
        {children}
      </body>
    </html>
  )
}
