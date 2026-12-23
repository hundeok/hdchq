"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "ko" | "en";
export type Theme = "dark" | "light";

interface SiteContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
}

const SiteContext = createContext<SiteContextValue>({
  lang: "ko",
  setLang: () => {},
  toggleLang: () => {},
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ko");
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const savedLang = window.localStorage.getItem("hdchq.lang");
    if (savedLang === "en" || savedLang === "ko") {
      setLangState(savedLang);
    } else if (!navigator.language.toLowerCase().startsWith("ko")) {
      setLangState("en");
    }

    const savedTheme = window.localStorage.getItem("hdchq.theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setThemeState(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("hdchq.lang", l);
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    window.localStorage.setItem("hdchq.theme", t);
    document.documentElement.setAttribute("data-theme", t);
  };

  const toggleLang = () => setLang(lang === "ko" ? "en" : "ko");
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return (
    <SiteContext.Provider
      value={{ lang, setLang, toggleLang, theme, setTheme, toggleTheme }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
