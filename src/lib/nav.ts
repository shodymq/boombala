import type { Locale } from "@/types/birthdays-v4";

/**
 * Site navigation, single source of truth for the header, the mobile menu and the footer.
 * Rule: a label always leads to the same place. Pages and home-page sections are kept apart.
 */
export interface NavLink {
  label: string;
  href: string;
  /** One line under the label in the mobile menu: says what is behind the link. */
  hint?: string;
}

export const homeLink: NavLink = { label: "Главная", href: "/", hint: "Что у нас есть и сколько это стоит" };

/** Full pages of the site. */
export const pageLinks: readonly NavLink[] = [
  { label: "Развлечения", href: "/attractions", hint: "Все аттракционы, возраст и рост" },
  { label: "Дни рождения", href: "/birthdays", hint: "Пакеты HAPPY, STAR, BOOM BALA и тематические комнаты" },
  { label: "Меню кафе", href: "/menu", hint: "Блюда и цены" },
  // Shown only when the news section is switched on (NEXT_PUBLIC_NEWS=1); otherwise the navigation is exactly as before.
  ...(process.env.NEXT_PUBLIC_NEWS === "1" ? [{ label: "Новости", href: "/news", hint: "Новости и акции" }] : []),
];

/** Sections of the home page. `primary` ones also sit in the tablet header; the rest only from 1280 px. */
export const infoLinks: readonly (NavLink & { primary: boolean })[] = [
  { label: "Цены на вход", href: "/#prices", primary: true },
  { label: "Контакты и адрес", href: "/#contacts", primary: true },
  { label: "Абонемент", href: "/#membership", primary: false },
  { label: "Вопросы", href: "/#faq", primary: false },
];

const kkHomeLink: NavLink = { label: "Басты бет", href: "/", hint: "Орталықта не бар және бағалары" };

const kkPageLinks: readonly NavLink[] = [
  { label: "Ойын-сауық", href: "/attractions", hint: "Барлық аттракциондар, жас және бой" },
  { label: "Туған күн", href: "/kk/birthdays", hint: "HAPPY, STAR, BOOM BALA пакеттері және тақырыптық бөлмелер" },
  { label: "Кафе мәзірі", href: "/menu", hint: "Тағамдар мен бағалар" },
  ...(process.env.NEXT_PUBLIC_NEWS === "1" ? [{ label: "Жаңалықтар", href: "/news", hint: "Жаңалықтар мен акциялар" }] : []),
];

const kkInfoLinks: readonly (NavLink & { primary: boolean })[] = [
  { label: "Кіру бағалары", href: "/#prices", primary: true },
  { label: "Байланыс және мекенжай", href: "/#contacts", primary: true },
  { label: "Абонемент", href: "/#membership", primary: false },
  { label: "Сұрақтар", href: "/#faq", primary: false },
];

export function navFor(locale: Locale) {
  return locale === "kk"
    ? { homeLink: kkHomeLink, pageLinks: kkPageLinks, infoLinks: kkInfoLinks }
    : { homeLink, pageLinks, infoLinks };
}

export const shellUi: Record<
  Locale,
  {
    homeAria: string;
    primaryNav: string;
    mobileNav: string;
    openMenu: string;
    closeMenu: string;
    sections: string;
    quick: string;
    bookCta: string;
    footerTagline: string;
    footerAddressLabel: string;
    footerPagesNav: string;
    footerPagesTitle: string;
    footerInfoNav: string;
    footerInfoTitle: string;
    footerSocialTitle: string;
    footerPrivacy: string;
  }
> = {
  ru: {
    homeAria: "Boom Bala — на главную",
    primaryNav: "Основная навигация",
    mobileNav: "Мобильная навигация",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
    sections: "Разделы",
    quick: "Быстро найти",
    bookCta: "Забронировать праздник",
    footerTagline: "Бум Бала (Boom Bala) — детский игровой и развлекательный центр в",
    footerAddressLabel: "Адрес:",
    footerPagesNav: "Страницы сайта",
    footerPagesTitle: "Страницы",
    footerInfoNav: "Информация на главной",
    footerInfoTitle: "Информация",
    footerSocialTitle: "Мы в соцсетях",
    footerPrivacy: "Политика конфиденциальности",
  },
  kk: {
    homeAria: "Boom Bala — басты бетке",
    primaryNav: "Негізгі навигация",
    mobileNav: "Мобильді навигация",
    openMenu: "Мәзірді ашу",
    closeMenu: "Мәзірді жабу",
    sections: "Бөлімдер",
    quick: "Жылдам табу",
    bookCta: "Мерекені брондау",
    footerTagline: "Бум Бала (Boom Bala) — балалар ойын және ойын-сауық орталығы,",
    footerAddressLabel: "Мекенжай:",
    footerPagesNav: "Сайт беттері",
    footerPagesTitle: "Беттер",
    footerInfoNav: "Басты беттегі ақпарат",
    footerInfoTitle: "Ақпарат",
    footerSocialTitle: "Әлеуметтік желілер",
    footerPrivacy: "Құпиялық саясаты",
  },
};

/** Is `href` (a page link) the page the visitor is on? */
export const isCurrentPage = (href: string, pathname: string): boolean =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
