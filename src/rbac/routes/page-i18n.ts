/**
 * Client-safe page text for auto-mounted RBAC pages.
 *
 * These page modules are hydrated in the browser, so they cannot import
 * ../../i18n.ts ($tr): that module pulls @dreamer/runtime-adapter, which
 * imports node:* builtins and fails the browser bundle. This helper reads the
 * same src/locales/{zh-CN,en-US}.json packs and looks up the same keys.
 *
 * The locale itself is resolved on the server (container config.language via
 * the plugins locale) and delivered to the page through `load` data
 * (`data.locale`), which is serialized to the browser.
 */
import enUS from "../../locales/en-US.json" with { type: "json" };
import zhCN from "../../locales/zh-CN.json" with { type: "json" };

export type PageLocale = "zh-CN" | "en-US";

const PACKS: Record<PageLocale, unknown> = { "en-US": enUS, "zh-CN": zhCN };

/** Previous hard-coded page text was Chinese; used only when load data has no locale. */
const FALLBACK_LOCALE: PageLocale = "zh-CN";

export function isPageLocale(value: unknown): value is PageLocale {
  return value === "zh-CN" || value === "en-US";
}

/** Locale passed by `load` through page data. */
export function pageLocaleFrom(data: unknown): PageLocale {
  if (data && typeof data === "object") {
    const locale = (data as { locale?: unknown }).locale;
    if (isPageLocale(locale)) return locale;
  }
  return FALLBACK_LOCALE;
}

function lookup(pack: unknown, key: string): string | undefined {
  let cur: unknown = pack;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

/** Translate a plugins locale key for the given page locale. */
export function pageTr(
  locale: PageLocale,
  key: string,
  params?: Record<string, string | number>,
): string {
  let text = lookup(PACKS[locale], key) ?? lookup(PACKS["en-US"], key) ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

function detectServerLocale(): PageLocale {
  const g = globalThis as {
    Deno?: { env?: { get?: (k: string) => string | undefined } };
    process?: { env?: Record<string, string | undefined> };
  };
  let lang: string | undefined;
  try {
    lang = g.Deno?.env?.get?.("LANGUAGE") || g.Deno?.env?.get?.("LC_ALL") ||
      g.Deno?.env?.get?.("LANG") || g.process?.env?.LANGUAGE ||
      g.process?.env?.LC_ALL || g.process?.env?.LANG;
  } catch {
    lang = undefined;
  }
  if (!lang) return "en-US";
  const first = lang.split(/[:\s]/)[0]?.trim().toLowerCase() ?? "";
  if (first.startsWith("zh")) return "zh-CN";
  return "en-US";
}

/**
 * Locale for route `metadata` functions. dweb resolves metadata on the server
 * and passes the load context, which carries the container. Mirrors
 * resolvePluginsLocale: config.language zh-CN/en-US as-is, other values en-US,
 * missing value from system language then en-US.
 */
export function metadataLocale(ctx: unknown): PageLocale {
  let language: string | undefined;
  try {
    const container = (ctx as {
      container?: {
        has?: (k: string) => boolean;
        get?: <T>(k: string) => T;
      };
    } | undefined)?.container;
    if (container?.has?.("config")) {
      language = container.get<{ language?: string }>?.("config")?.language;
    }
  } catch {
    language = undefined;
  }
  if (language) return isPageLocale(language) ? language : "en-US";
  return detectServerLocale();
}
