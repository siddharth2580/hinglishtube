import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import type { TranslationContent } from "../i18n";
import { NOTES_EXTENSION_URL, SOCIAL_LINKS, WEBSITE_URL } from "../i18n";
import { SocialIcon } from "../components/SocialIcons";

export function AboutPage({ t }: { t: TranslationContent }) {
  const a = t.about;
  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-10 pb-12 md:pb-16 lg:pb-24 space-y-8 md:space-y-10 min-w-0">
      <header className="max-w-[70ch] space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6 md:pb-8 min-w-0">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
          {a.pageTitle}
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
          {a.pageSubtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-8 md:space-y-10 max-w-[70ch] min-w-0">
          <section className="space-y-3 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.whatTitle}
            </h2>
            <p className="text-[15px] sm:text-base text-zinc-700 dark:text-zinc-300 leading-[1.75] break-words">
              {a.whatBody}
            </p>
          </section>

          <section className="space-y-3 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.whyTitle}
            </h2>
            <p className="text-[15px] sm:text-base text-zinc-700 dark:text-zinc-300 leading-[1.75] break-words">
              {a.whyBody}
            </p>
          </section>

          <section className="space-y-4 md:space-y-5 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.howTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
              {a.howSteps.map((step) => (
                <div
                  key={step.title}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-2 min-w-0"
                >
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                    {step.title}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4 md:space-y-5 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.modesTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-2 min-w-0">
                <h3 className="text-base font-semibold text-red-600 dark:text-red-400 break-words">
                  {a.modesShortTitle}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                  {a.modesShortBody}
                </p>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-2 min-w-0">
                <h3 className="text-base font-semibold text-red-600 dark:text-red-400 break-words">
                  {a.modesLongTitle}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                  {a.modesLongBody}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.notesExtTitle}
            </h2>
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-3 min-w-0">
              <p className="text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed break-words">
                {a.notesExtBody}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                {a.notesExtNote}
              </p>
              <div className="pt-1">
                <a
                  href={NOTES_EXTENSION_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors"
                >
                  <span>{a.notesExtCta}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>

          <section className="space-y-3 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.featuresTitle}
            </h2>
            <ul className="space-y-2.5 text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {a.featuresList.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 w-1.5 h-1.5 rounded-full bg-red-600 dark:bg-red-400 shrink-0"
                  />
                  <span className="min-w-0 break-words">{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.tipsTitle}
            </h2>
            <ul className="space-y-2.5 text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {a.tipsList.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-3 min-w-0">
                  <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-1 shrink-0">
                    {String(idx + 1).padStart(2, "0")}.
                  </span>
                  <span className="min-w-0 break-words">{tip}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 pt-6 md:pt-8 border-t border-zinc-200/80 dark:border-zinc-800 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
              {a.limitsTitle}
            </h2>
            <ul className="space-y-2.5 text-[15px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {a.limitsList.map((lim, idx) => (
                <li key={idx} className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 shrink-0"
                  />
                  <span className="min-w-0 break-words">{lim}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Creator & Connect Sidebar */}
        <aside className="lg:col-span-4 space-y-5 md:space-y-6 min-w-0">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              {a.creatorTitle}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {a.creatorBody}
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              {a.connectTitle}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
              {a.connectBody}
            </p>
            <div className="space-y-2.5 pt-1">
              <a
                href={WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-200 transition-colors min-w-0"
              >
                <span className="inline-flex items-center gap-2.5 font-medium shrink-0">
                  <SocialIcon id="website" className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                  <span>{t.footer.websiteLink}</span>
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                  siddharthproduction.vercel.app
                </span>
              </a>
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-sm text-zinc-800 dark:text-zinc-200 transition-colors min-w-0"
                >
                  <span className="inline-flex items-center gap-2.5 font-medium shrink-0">
                    <SocialIcon id={social.id} className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                    <span>{social.label}</span>
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                    {social.handle}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function LegalDocumentPage({
  pageTitle,
  lastUpdated,
  tocTitle,
  sections,
}: {
  pageTitle: string;
  lastUpdated: string;
  tocTitle: string;
  sections: Array<{ id: string; title: string; paragraphs: string[] }>;
}) {
  const [tocOpen, setTocOpen] = useState(false);

  return (
    <div className="w-full px-4 md:px-6 lg:px-12 pt-8 md:pt-10 pb-12 md:pb-16 lg:pb-24 space-y-8 md:space-y-10 min-w-0">
      <header className="max-w-[70ch] space-y-2 border-b border-zinc-200 dark:border-zinc-800 pb-6 min-w-0">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words">
          {pageTitle}
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{lastUpdated}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 min-w-0">
          {/* Collapsible trigger on mobile & tablet (<1024px) */}
          <button
            type="button"
            aria-expanded={tocOpen}
            aria-controls="legal-toc-list"
            onClick={() => setTocOpen((prev) => !prev)}
            className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left lg:hidden cursor-pointer"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              {tocTitle}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${
                tocOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {/* Static heading on desktop (>=1024px) */}
          <h2 className="hidden lg:block text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
            {tocTitle}
          </h2>

          <nav
            id="legal-toc-list"
            aria-label={tocTitle}
            className={`${tocOpen ? "block mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800" : "hidden"} lg:block lg:mt-3 lg:pt-0 lg:border-t-0`}
          >
            <ul className="space-y-0.5 lg:space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    onClick={() => setTocOpen(false)}
                    className="flex items-center min-h-[44px] lg:min-h-0 hover:text-red-600 dark:hover:text-red-400 transition-colors py-1 lg:py-0.5 break-words"
                  >
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="lg:col-span-8 max-w-[70ch] space-y-8 min-w-0">
          {sections.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="scroll-mt-24 pb-8 border-b border-zinc-200/70 dark:border-zinc-800 last:border-b-0 last:pb-0 space-y-3 min-w-0"
            >
              <h2 className="text-lg sm:text-xl font-semibold text-zinc-950 dark:text-zinc-50 break-words">
                {sec.title}
              </h2>
              {sec.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[15px] sm:text-base text-zinc-700 dark:text-zinc-300 leading-[1.75] break-words"
                >
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TermsPage({ t }: { t: TranslationContent }) {
  return (
    <LegalDocumentPage
      pageTitle={t.terms.pageTitle}
      lastUpdated={t.terms.lastUpdated}
      tocTitle={t.terms.tocTitle}
      sections={t.terms.sections}
    />
  );
}

export function PrivacyPage({ t }: { t: TranslationContent }) {
  return (
    <LegalDocumentPage
      pageTitle={t.privacy.pageTitle}
      lastUpdated={t.privacy.lastUpdated}
      tocTitle={t.privacy.tocTitle}
      sections={t.privacy.sections}
    />
  );
}
