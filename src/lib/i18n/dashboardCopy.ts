import kmDashboardMessages from "../../../public/locales/km/dashboard.json";
import type { AppLocale } from "@/types/i18n";

/**
 * Dashboard copy is keyed by its English source text, so English needs no
 * second file and any string without a Khmer entry simply stays in English.
 *
 * Placeholders are positional: "Showing {0} of {1}".
 * Khmer lives in public/locales/km/dashboard.json, grouped by screen.
 */
export type DashboardMessageValues = readonly unknown[];

export type DashboardTranslate = <Text extends string | null | undefined>(
  text: Text,
  values?: DashboardMessageValues,
) => Text extends string ? string : Text;

const PLACEHOLDER = /\{(\d+)\}/g;

const khmerMessages = new Map<string, string>(
  Object.values(kmDashboardMessages).flatMap((section) =>
    Object.entries(section as Record<string, string>),
  ),
);

type MessagePattern = { match: RegExp; order: number[]; message: string };

let khmerPatterns: MessagePattern[] | null = null;
const resolvedText = new Map<string, string>();
const RESOLVED_TEXT_LIMIT = 2000;

/**
 * Messages built elsewhere (an error kept in state, "5m ago") arrive with their
 * values already filled in. These patterns recognise them, most specific first.
 */
function getKhmerPatterns(): MessagePattern[] {
  if (khmerPatterns) return khmerPatterns;

  khmerPatterns = [...khmerMessages]
    .filter(
      ([source]) =>
        source.includes("{0}") &&
        source.replace(PLACEHOLDER, "").replace(/[^A-Za-z]/g, "").length >= 3,
    )
    .sort(
      ([a], [b]) =>
        b.replace(PLACEHOLDER, "").length - a.replace(PLACEHOLDER, "").length,
    )
    .map(([source, message]) => {
      const order: number[] = [];
      const expression = source
        .split(/(\{\d+\})/)
        .map((part) => {
          const index = /^\{(\d+)\}$/.exec(part)?.[1];
          if (index === undefined) {
            return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          }
          order.push(Number(index));
          return "([\\s\\S]*?)";
        })
        .join("");
      return { match: new RegExp(`^${expression}$`), order, message };
    });

  return khmerPatterns;
}

function fill(message: string, values?: DashboardMessageValues) {
  if (!values?.length) return message;
  return message.replace(PLACEHOLDER, (placeholder, index: string) => {
    const value = values[Number(index)];
    return value === undefined || value === null ? "" : String(value);
  });
}

function toKhmerValue(value: unknown) {
  return typeof value === "string" ? (khmerMessages.get(value) ?? value) : value;
}

function resolveKhmerText(text: string): string {
  const cached = resolvedText.get(text);
  if (cached !== undefined) return cached;

  const core = text.trim();
  let result = text;

  if (core) {
    const exact = khmerMessages.get(core);
    if (exact !== undefined) {
      result = text.replace(core, () => exact);
    } else if (/[A-Za-z]/.test(core) && core.length <= 400) {
      for (const { match, order, message } of getKhmerPatterns()) {
        const found = match.exec(core);
        if (!found) continue;
        const values: unknown[] = [];
        order.forEach((index, position) => {
          values[index] = toKhmerValue(found[position + 1]);
        });
        result = text.replace(core, () => fill(message, values));
        break;
      }
    }
  }

  if (resolvedText.size >= RESOLVED_TEXT_LIMIT) resolvedText.clear();
  resolvedText.set(text, result);
  return result;
}

export function getDashboardCopy(
  locale: AppLocale,
  text: string,
  values?: DashboardMessageValues,
): string {
  if (locale !== "KH") return fill(text, values);
  if (!values?.length) return resolveKhmerText(text);

  const message = khmerMessages.get(text);
  return message === undefined
    ? fill(text, values)
    : fill(message, values.map(toKhmerValue));
}

export function createDashboardTranslate(locale: AppLocale): DashboardTranslate {
  const translate = (
    text: string | null | undefined,
    values?: DashboardMessageValues,
  ) => (text ? getDashboardCopy(locale, text, values) : text);

  return translate as DashboardTranslate;
}

/**
 * For event handlers and toasts, which run outside render. Reads the locale
 * LocaleProvider already writes to <html data-locale>; there is no second state.
 */
export function translateNow(
  text: string,
  values?: DashboardMessageValues,
): string {
  const locale: AppLocale =
    typeof document !== "undefined" &&
    document.documentElement.dataset.locale === "KH"
      ? "KH"
      : "EN";

  return getDashboardCopy(locale, text, values);
}
