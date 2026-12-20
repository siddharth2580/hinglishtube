import { Link } from "react-router-dom";
import type { TranslationContent } from "../i18n";
import { NOTES_EXTENSION_URL, SOCIAL_LINKS, WEBSITE_URL } from "../i18n";
import { SocialIcon } from "./SocialIcons";

interface FooterProps {
  t: TranslationContent;
  onBrandClick?: () => void;
}

export function Footer({ t, onBrandClick }: FooterProps) {
  const brandName = "Siddharth Productions";
  const brandParts = t.footer.brandDescription.split(brandName);

  return (
    <footer className="safe-footer border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <div className="w-full px-4 md:px-6 lg:px-12 pt-10 lg:pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-12">
          {/* Brand Block */}
          <div className="md:col-span-5 space-y-2.5">
            <Link
              to="/"
              onClick={onBrandClick}
              className="inline-flex items-center min-h-[44px] lg:min-h-0 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              HinglishTube
            </Link>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md break-words">
              {brandParts.length === 2 ? (
                <>
                  {brandParts[0]}
                  <a
                    href={WEBSITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[44px] -my-2.5 lg:min-h-0 lg:my-0 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 hover:underline underline-offset-4 transition-colors"
                  >
                    {brandName}
                  </a>
                  {brandParts[1]}
                </>
              ) : (
                t.footer.brandDescription
              )}
            </p>
          </div>

          {/* Link Columns: 2 cols (Product, Legal) + Connect below on mobile; 3 cols on tablet/desktop */}
          <div className="md:col-span-7 grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-8">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                {t.footer.productCol}
              </h3>
              <ul className="mt-3 space-y-0.5 md:space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link
                    to="/"
                    onClick={onBrandClick}
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.nav.summarize}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/saved"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.nav.savedNotes}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.nav.about}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.nav.faq}
                  </Link>
                </li>
                <li>
                  <a
                    href={NOTES_EXTENSION_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.footer.notesExtensionLink}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                {t.footer.legalCol}
              </h3>
              <ul className="mt-3 space-y-0.5 md:space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                  <Link
                    to="/terms"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.footer.termsLink}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className="inline-flex items-center min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    {t.footer.privacyLink}
                  </Link>
                </li>
              </ul>
            </div>

            <div id="footer-connect" className="col-span-2 md:col-span-1 scroll-mt-24">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                {t.footer.connectCol}
              </h3>
              <ul className="mt-3 grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-0.5 md:gap-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                <li>
                  <a
                    href={WEBSITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                  >
                    <SocialIcon id="website" className="w-4 h-4 shrink-0" />
                    <span>{t.footer.websiteLink}</span>
                  </a>
                </li>
                {SOCIAL_LINKS.map((social) => (
                  <li key={social.id}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2.5 min-h-[44px] lg:min-h-0 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                    >
                      <SocialIcon id={social.id} className="w-4 h-4 shrink-0" />
                      <span>{social.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 lg:mt-10 pt-6 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-zinc-500 dark:text-zinc-400">
            <p className="break-words">{t.footer.copyright}</p>
            <p className="break-words">{t.footer.feedbackNote}</p>
          </div>
          <p className="mt-6 text-center font-medium text-lg lg:text-2xl tracking-[0.15em] text-zinc-600 dark:text-zinc-400 select-none">
            {t.footer.studioCredit}
          </p>
        </div>
      </div>
    </footer>
  );
}
