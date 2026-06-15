import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-[100dvh] place-items-center px-6">
      <div className="text-center">
        <p className="num text-[64px] font-semibold leading-none tracking-tight text-ink">404</p>
        <h1 className="mt-3 text-lg font-semibold tracking-tight text-ink">Страница не найдена</h1>
        <p className="mt-1.5 text-[13.5px] text-ink-soft">
          Такой страницы нет. Вернитесь на дашборд и продолжите работу.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all duration-150 hover:bg-brand-700 active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          На дашборд
        </Link>
      </div>
    </div>
  );
}
