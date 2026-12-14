/**
 * @module @dreamer/plugins/i18n.ts
 *
 * Plugins package i18n: user-facing messages for plugin logs and API text.
 * Locale priority aligns with dweb applyConfiguredLanguage:
 * container config.language (if zh-CN / en-US) > system LANGUAGE/LC_ALL/LANG > en-US.
 * Unsupported config.language falls back to en-US. Only zh-CN and en-US are shipped.
 */

import {
  createI18n,
  type I18n,
  type TranslationData,
  type TranslationParams,
} from "@dreamer/i18n";
import { getEnv } from "@dreamer/runtime-adapter";
import type { ServiceContainer } from "@dreamer/service";
import enUS from "./locales/en-US.json" with { type: "json" };
import zhCN from "./locales/zh-CN.json" with { type: "json" };

export type Locale = "en-US" | "zh-CN";
export const DEFAULT_LOCALE: Locale = "en-US";

const PLUGINS_LOCALES: Locale[] = ["en-US", "zh-CN"];
const LOCALE_DATA: Record<string, TranslationData> = {
  "en-US": enUS as TranslationData,
  "zh-CN": zhCN as TranslationData,
};

let pluginsI18n: I18n | null = null;

/**
 * Detect locale from environment (LANGUAGE, LC_ALL, LANG).
 * Returns en-US when unset or unsupported (plugins only ship zh-CN / en-US).
 */
export function detectLocale(): Locale {
  const langEnv = getEnv("LANGUAGE") || getEnv("LC_ALL") || getEnv("LANG");
  if (!langEnv) return DEFAULT_LOCALE;
  const first = langEnv.split(/[:\s]/)[0]?.trim();
  if (!first) return DEFAULT_LOCALE;
  const match = first.match(/^([a-z]{2})[-_]([A-Z]{2})/i);
  if (match) {
    const normalized = `${match[1].toLowerCase()}-${
      match[2].toUpperCase()
    }` as Locale;
    if (PLUGINS_LOCALES.includes(normalized)) return normalized;
  }
  const primary = first.substring(0, 2).toLowerCase();
  if (primary === "zh") return "zh-CN";
  if (primary === "en") return "en-US";
  return DEFAULT_LOCALE;
}

/**
 * Resolve plugins locale from an optional config.language value.
 * Supported zh-CN / en-US are used as-is; unsupported values fall back to en-US;
 * missing value uses system detection then en-US.
 */
export function resolvePluginsLocale(
  language?: string | null,
): Locale {
  if (language) {
    return PLUGINS_LOCALES.includes(language as Locale)
      ? (language as Locale)
      : DEFAULT_LOCALE;
  }
  return detectLocale();
}

function initPluginsI18n(): void {
  if (pluginsI18n) return;
  const i18n = createI18n({
    defaultLocale: DEFAULT_LOCALE,
    fallbackBehavior: "default",
    locales: [...PLUGINS_LOCALES],
    translations: LOCALE_DATA as Record<string, TranslationData>,
  });
  i18n.setLocale(detectLocale());
  pluginsI18n = i18n;
}

initPluginsI18n();

/**
 * Set plugins package locale (affects $tr for subsequent calls).
 */
export function setPluginsLocale(lang: Locale): void {
  initPluginsI18n();
  if (pluginsI18n) pluginsI18n.setLocale(lang);
}

/**
 * Read language from container config and apply it to the plugins i18n instance.
 * Safe when config is missing. Call from each plugin onInit before logging with $tr.
 */
/**
 * Current plugins package locale after apply/set.
 */
export function getPluginsLocale(): Locale {
  initPluginsI18n();
  const cur = pluginsI18n?.getLocale();
  return cur === "zh-CN" || cur === "en-US" ? cur : DEFAULT_LOCALE;
}

export function applyPluginsLocaleFromContainer(
  container: ServiceContainer,
): Locale {
  let language: string | undefined | null;
  try {
    if (container.has("config")) {
      const config = container.get<{ language?: string }>("config");
      language = config?.language;
    }
  } catch {
    language = undefined;
  }
  const locale = resolvePluginsLocale(language);
  setPluginsLocale(locale);
  return locale;
}

/**
 * Translate a key. Keys are under "plugins.*" (e.g. plugins.social.shareLinkFailed).
 */
export function $tr(
  key: string,
  params?: TranslationParams,
  lang?: Locale,
): string {
  if (!pluginsI18n) initPluginsI18n();
  if (!pluginsI18n) return key;
  if (lang !== undefined) {
    const prev = pluginsI18n.getLocale();
    pluginsI18n.setLocale(lang);
    try {
      return pluginsI18n.t(key, params);
    } finally {
      pluginsI18n.setLocale(prev);
    }
  }
  return pluginsI18n.t(key, params);
}
