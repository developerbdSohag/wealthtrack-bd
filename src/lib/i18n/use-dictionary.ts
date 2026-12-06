"use client";

import { DICTIONARY, type Dictionary } from "@/lib/i18n/dictionary";
import { useUiStore } from "@/store/ui-store";
import type { SupportedLanguage } from "@/types/finance";

export function useDictionary(): {
  t: Dictionary;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
} {
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const toggleLanguage = useUiStore((s) => s.toggleLanguage);

  return {
    t: DICTIONARY[language],
    language,
    setLanguage,
    toggleLanguage,
  };
}
