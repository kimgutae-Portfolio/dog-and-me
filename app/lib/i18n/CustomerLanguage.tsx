"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { customerPath, type CustomerLocale } from "./locale";

type Catalog = Readonly<Record<string, string>>;

const CustomerLanguage = createContext<CustomerLocale>("ja");

export function EnglishCustomerView({ children }: { children: ReactNode }) {
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = "en";
    return () => { document.documentElement.lang = previous; };
  }, []);
  return <CustomerLanguage.Provider value="en"><div lang="en">{children}</div></CustomerLanguage.Provider>;
}

export function useCustomerLanguage(catalog: Catalog) {
  const locale = useContext(CustomerLanguage);
  return useMemo(() => ({
    locale,
    path: (href: string) => customerPath(locale, href),
    t: (source: string, ...values: unknown[]) => {
      const key = source.trim().replace(/\s+/g, " ");
      const translation = locale === "en" && Object.hasOwn(catalog, key) ? catalog[key] : undefined;
      const copy = translation === undefined ? source : source.slice(0, source.length - source.trimStart().length)
        + translation + source.slice(source.trimEnd().length);
      let index = 0;
      return copy.replace(/\{\}/g, () => String(values[index++]));
    },
  }), [catalog, locale]);
}
