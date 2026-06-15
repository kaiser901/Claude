import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/sidebar";

export const metadata: Metadata = {
  title: "Метрика — трекер бизнес-метрик",
  description: "Единая панель ключевых метрик вашего бизнеса: финансы, продажи, операционка.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Providers>
          <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
            <Sidebar />
            <main className="bg-grid min-h-screen">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
