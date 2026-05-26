"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

const LanguageContext = createContext({
  language: "ENG",
  setLanguage: () => {},
  toggleLanguage: () => {}
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState("ENG");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("preferred_language");
      if (stored === "ENG" || stored === "ESP") {
        setLanguageState(stored);
      }
    }
  }, []);

  const setLanguage = (lang) => {
    if (lang === "ENG" || lang === "ESP") {
      setLanguageState(lang);
      if (typeof window !== "undefined") {
        localStorage.setItem("preferred_language", lang);
      }
    }
  };

  const toggleLanguage = () => {
    const next = language === "ENG" ? "ESP" : "ENG";
    setLanguage(next);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
