import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { TranslationContent } from "../i18n";
import { SOCIAL_LINKS } from "../i18n";
import { SocialIcon } from "../components/SocialIcons";

export function FaqPage({ t }: { t: TranslationContent }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-10 sm:pt-14 md:pt-16 pb-12 sm:pb-16 lg:pb-24 min-w-0">
      <div className="w-full max-w-[1000px] mx-auto space-y-10 sm:space-y-12 min-w-0">
        {/* Centered Header */}
        <header className="flex flex-col items-center text-center space-y-4 sm:space-y-5 min-w-0">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-semibold tracking-wider bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/80">
            {t.faq.badgeLabel}
          </span>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.1] text-balance break-words">
            {t.faq.pageTitle}
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[640px] mx-auto break-words">
            {t.faq.pageSubtitle}
          </p>
        </header>

        {/* Centered Accordion Stack (Left-aligned questions & answers inside) */}
        <div className="w-full space-y-3 sm:space-y-4 min-w-0">
          {t.faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const buttonId = `faq-btn-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-colors duration-200 min-w-0 ${
                  isOpen
                    ? "border-red-500 dark:border-red-500/80 bg-red-50/35 dark:bg-zinc-800/80 shadow-xs"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <h2 className="m-0">
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[48px] py-4 sm:py-5 md:py-6 px-4 sm:px-6 md:px-8 flex items-center justify-between gap-4 text-left rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <span
                      className={`text-base sm:text-[18px] md:text-[20px] font-semibold leading-snug break-words min-w-0 transition-colors duration-200 ${
                        isOpen
                          ? "text-red-600 dark:text-red-400"
                          : "text-zinc-950 dark:text-zinc-50"
                      }`}
                    >
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 transition-transform duration-200 ease-out ${
                        isOpen
                          ? "rotate-180 text-red-600 dark:text-red-400"
                          : "text-zinc-500 dark:text-zinc-400"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h2>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden min-w-0">
                    <div className="px-4 sm:px-6 md:px-8 pb-5 sm:pb-6 pt-0.5 text-left">
                      <p className="text-[15px] sm:text-base md:text-[18px] text-zinc-700 dark:text-zinc-300 leading-relaxed break-words">
                        {item.answer}
                      </p>
                      {item.hasFooterSocialLink && (
                        <a
                          href="#footer-connect"
                          tabIndex={isOpen ? undefined : -1}
                          className="mt-3 inline-flex items-center min-h-[48px] lg:min-h-[44px] text-sm sm:text-base font-medium text-red-600 dark:text-red-400 hover:underline underline-offset-4"
                        >
                          {t.faq.socialLinkLabel}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom "Still have questions?" Card */}
        <section
          aria-labelledby="faq-still-questions-title"
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 md:p-10 text-center space-y-5 shadow-2xs min-w-0"
        >
          <div className="space-y-2 max-w-xl mx-auto">
            <h2
              id="faq-still-questions-title"
              className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words"
            >
              {t.faq.stillQuestionsTitle}
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {t.faq.stillQuestionsBody}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 hover:border-red-500/70 dark:hover:border-red-400/70 hover:bg-white dark:hover:bg-zinc-800 text-sm font-medium text-zinc-900 dark:text-zinc-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                <SocialIcon id={social.id} className="w-4 h-4 shrink-0" />
                <span>{social.label}</span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
