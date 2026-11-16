// Server-side access to the visitor's language and theme (from cookies).
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, INTL_LOCALE, LOCALE_COOKIE, THEME_COOKIE, isLocale, isTheme, type Locale, type Theme } from "./config";
import { DICTIONARIES } from "./dictionaries";
import { createSchemas } from "@/lib/validation";

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** The chosen theme, or null to follow the operating system. */
export const getTheme = cache(async (): Promise<Theme | null> => {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : null;
});

/** Dictionary plus Intl locale tag for the current request. */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: DICTIONARIES[locale], intl: INTL_LOCALE[locale] };
}

/** Form schemas whose error messages are in the request's language, plus the dictionary. */
export async function getSchemas() {
  const { t } = await getI18n();
  return { t, ...createSchemas(t) };
}
