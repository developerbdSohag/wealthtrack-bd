"use client";

import { Languages } from "lucide-react";
import { useDictionary } from "@/lib/i18n/use-dictionary";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  const { language, toggleLanguage } = useDictionary();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggleLanguage}
      aria-label="Switch language between English and Bangla"
      className="h-9 gap-1.5 px-2.5 font-medium"
    >
      <Languages className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      <span>{language === "en" ? "বাং" : "EN"}</span>
    </Button>
  );
}
