import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import type { TranslationContent } from "../i18n";

interface NotFoundPageProps {
  t: TranslationContent;
}

export function NotFoundPage({ t }: NotFoundPageProps) {
  return (
    <div className="w-full px-4 md:px-6 lg:px-12 py-16 md:py-24 flex items-center justify-center min-w-0">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-10 text-center shadow-2xs space-y-4 min-w-0">
        <p className="font-mono text-sm font-semibold text-red-600 dark:text-red-400 tracking-wider">
          404
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
          {t.notFound.title}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
          {t.notFound.subtitle}
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.notFound.backHomeBtn}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
