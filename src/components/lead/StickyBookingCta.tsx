"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMenuState } from "@/components/layout/MenuState";
import { shellUi } from "@/lib/nav";
import type { Locale } from "@/types/birthdays-v4";
import { useLeadForm } from "./LeadFormProvider";
import { useSelectedPackage } from "./SelectedPackage";

/** Mobile-only bottom bar. Appears after the first screen so it never competes with the hero CTAs. */
export function StickyBookingCta({ locale: propLocale }: { locale?: Locale } = {}) {
  const { open, isOpen } = useLeadForm();
  const { selected, room } = useSelectedPackage();
  const { menuOpen } = useMenuState();
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  const locale: Locale = propLocale ?? (pathname?.startsWith("/kk") ? "kk" : "ru");
  const ui = shellUi[locale];

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The cafe page is informational, and the QR consent flow must remain unobstructed on mobile.
  // Hidden while the menu is open: the menu carries its own booking button.
  const show = visible && !isOpen && !menuOpen && !pathname.startsWith("/menu") && !pathname.startsWith("/consent");
  return (
    <div
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 ease-out min-[1080px]:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
    >
      <button
        type="button"
        tabIndex={show ? 0 : -1}
        onClick={() => open({ package: selected ?? undefined, room: room || undefined, source: "sticky-bar", locale })}
        className="flex h-14 w-full items-center justify-center rounded-full bg-sun-400 font-display text-base font-extrabold text-grape-900 shadow-[0_5px_0_0_#b98600] transition-[transform,box-shadow] duration-150 active:translate-y-[3px] active:shadow-[0_2px_0_0_#b98600]"
      >
        {ui.bookCta}
      </button>
    </div>
  );
}
