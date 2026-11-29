"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { navLabels, rtlLanguages } from "@/lib/i18n";
import { NextIntlClientProvider } from "next-intl";
import { usePlatform } from "./use-platform";
const Context = createContext<ReturnType<typeof usePlatform> | null>(null);
export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const platform = usePlatform();
  const [locale, setLocale] = useState("en");
  useEffect(() => {
    const syncLanguage = () => {
      const language = localStorage.getItem("worksays-language") ?? "en";
      setLocale(language);
      document.documentElement.lang = language;
      document.documentElement.dir = rtlLanguages.includes(language)
        ? "rtl"
        : "ltr";
    };
    syncLanguage();
    document.documentElement.dataset.theme =
      localStorage.getItem("worksays-theme") ?? "light";
    window.addEventListener("worksays-language", syncLanguage);
    return () => window.removeEventListener("worksays-language", syncLanguage);
  }, []);
  const labels = navLabels[locale] ?? navLabels.en;
  return (
    <Context.Provider value={platform}>
      <NextIntlClientProvider
        locale={locale}
        timeZone="Asia/Kolkata"
        messages={{
          navigation: Object.fromEntries(
            labels.map((label, index) => [String(index), label]),
          ),
        }}
      >
        {children}
      </NextIntlClientProvider>
    </Context.Provider>
  );
}
export function useWorkSays() {
  const value = useContext(Context);
  if (!value) throw new Error("PlatformProvider missing");
  return value;
}
