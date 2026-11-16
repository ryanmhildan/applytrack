"use client";

import { createContext, use } from "react";
import { DEFAULT_LOCALE, INTL_LOCALE, type Locale } from "./config";
import { DICTIONARIES } from "./dictionaries";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Set once in the root layout from the locale cookie. */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** Dictionary for Client Components (the dictionaries hold functions, so they can't be passed as props). */
export function useI18n() {
  const locale = use(LocaleContext);
  return { locale, t: DICTIONARIES[locale], intl: INTL_LOCALE[locale] };
}
