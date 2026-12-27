"use client";

import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { AppLocale } from "@/types/i18n";
import { cn } from "@/lib/utils";

const LANGUAGES: ReadonlyArray<{
  code: AppLocale;
  label: string;
  name: string;
  lang: string;
}> = [
  { code: "EN", label: "EN", name: "English", lang: "en" },
  { code: "KH", label: "ខ្មែរ", name: "ភាសាខ្មែរ", lang: "km" },
];

/**
 * EN / ខ្មែរ switch. It reads and writes the shared LocaleProvider, so it stays
 * in step with Settings, the account menu and the public navbar.
 */
export function LanguageToggle({
  id,
  compact = false,
  className,
}: {
  /** Unique per place on the page: the sliding highlight is matched by it. */
  id: string;
  compact?: boolean;
  className?: string;
}) {
  const { locale, toggleLocale, t } = useDashboardI18n();

  if (compact) {
    const active = LANGUAGES.find((language) => language.code === locale);

    return (
      <button
        type="button"
        onClick={toggleLocale}
        aria-label={t("Switch language")}
        title={t("Switch language")}
        lang={active?.lang}
        className={cn(
          "inline-flex h-[34px] w-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-xs font-semibold text-soft transition-colors hover:bg-(--app-surface-strong)",
          className,
        )}
      >
        {t(active?.label)}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("Language")}
      className={cn(
        "grid grid-cols-2 gap-1 rounded-full bg-(--pill-tray-bg) p-[3px]",
        className,
      )}
    >
      {LANGUAGES.map((language) => {
        const isActive = language.code === locale;

        return (
          <button
            key={language.code}
            type="button"
            lang={language.lang}
            aria-label={language.name}
            aria-pressed={isActive}
            onClick={isActive ? undefined : toggleLocale}
            className={cn(
              "relative isolate inline-flex h-7 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent px-3 text-[12.5px] leading-none transition-colors",
              isActive
                ? "font-semibold text-content"
                : "font-medium text-muted hover:text-content",
            )}
          >
            {isActive ? (
              <ActivePill
                layoutId={`language-${id}`}
                className="a8s-toggle-thumb bg-(--app-surface-solid) dark:bg-(--app-border-strong)"
              />
            ) : null}
            {t(language.label)}
          </button>
        );
      })}
    </div>
  );
}
