import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/sidebar";

export const metadata: Metadata = {
  title: "Метрика — трекер бизнес-метрик",
  description: "Единая панель ключевых метрик вашего бизнеса: финансы, продажи, операционка.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {/* Тонкая зернистость поверх всего — снимает «цифровую плоскость» */}
        <div className="grain-overlay" aria-hidden="true" />
        <Providers>
          <div className="min-h-[100dvh] lg:grid lg:grid-cols-[264px_1fr]">
            <Sidebar />
            <main className="min-h-[100dvh]">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
