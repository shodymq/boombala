import Image from "next/image";
import Link from "next/link";
import { InstagramLogo } from "@phosphor-icons/react/dist/ssr";
import { siteConfig } from "@/services/config";
import { navFor, shellUi } from "@/lib/nav";
import type { Locale } from "@/types";
import { Container } from "@/components/ui/Container";

export function Footer({ locale = "ru" }: { locale?: Locale }) {
  const { homeLink, infoLinks, legalLinks, pageLinks } = navFor(locale);
  const ui = shellUi[locale];
  const privacyLink = legalLinks.find((l) => l.href === "/privacy");
  return (
    <footer className="bg-grape-900 text-grape-100">
      <Container className="grid gap-10 py-12 md:grid-cols-[1.2fr_2fr] md:py-16">
        <div>
          <Image
            src="/brand/logo.webp"
            alt="Boom Bala"
            width={2000}
            height={667}
            sizes="180px"
            className="-ml-2 h-auto w-[168px] select-none"
          />
          <p className="mt-5 max-w-[34ch] text-base leading-relaxed text-grape-200">
            {locale === "kk" ? "Boom Bala — Алматыдағы балаларға арналған ойын-сауық орталығы." : `Бум Бала (Boom Bala) — детский игровой и развлекательный центр в ${siteConfig.city}.`}
          </p>
          <address className="mt-4 text-base not-italic leading-relaxed text-grape-200">
            {locale === "kk" ? `${siteConfig.location.city} қ., ${siteConfig.location.street}, ${siteConfig.location.mall}, 3-қабат.` : `Адрес: ${siteConfig.location.street}`}
            {locale === "kk" ? null : <><br />{siteConfig.location.mall}, {siteConfig.location.floor}</>}
          </address>
        </div>

        <div className="grid grid-cols-2 gap-8 min-[1200px]:grid-cols-4">
          <nav aria-label={ui.footerPages}>
            <p className="mb-3 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-sun-400">{ui.footerPages}</p>
            <ul className="grid gap-1">
              {[homeLink, ...pageLinks].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center py-1 text-base transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={ui.footerInfo}>
            <p className="mb-3 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-sun-400">{ui.footerInfo}</p>
            <ul className="grid gap-1">
              {infoLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center py-1 text-base transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={ui.footerDocs}>
            <p className="mb-3 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-sun-400">{ui.footerDocs}</p>
            <ul className="grid gap-1">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center py-1 text-base transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 min-[1200px]:col-span-1">
            <p className="mb-3 font-display text-sm font-extrabold uppercase tracking-[0.14em] text-sun-400">{ui.footerSocial}</p>
            <a
              href={siteConfig.contacts.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 py-1 text-base transition-colors hover:text-white"
            >
              <InstagramLogo size={22} weight="bold" aria-hidden="true" />
              {siteConfig.contacts.instagramHandle}
            </a>
          </div>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-24 pt-5 text-sm text-grape-200 min-[1080px]:pb-5">
          <span>© 2026 Boom Bala, {siteConfig.city}</span>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline decoration-grape-200/50 underline-offset-4 transition-colors hover:text-white">
            {privacyLink?.label ?? "Политика конфиденциальности"}
          </Link>
        </Container>
      </div>
    </footer>
  );
}
