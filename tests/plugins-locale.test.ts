/**
 * Plugins package locale: resolve from container config.language
 */
import { ServiceContainer } from "@dreamer/service";
import { describe, expect, it } from "@dreamer/test";
import {
  $tr,
  applyPluginsLocaleFromContainer,
  getPluginsLocale,
  resolvePluginsLocale,
  setPluginsLocale,
} from "../src/i18n.ts";

describe("plugins locale from container config", () => {
  it("resolvePluginsLocale uses config language when supported", () => {
    expect(resolvePluginsLocale("zh-CN")).toBe("zh-CN");
    expect(resolvePluginsLocale("en-US")).toBe("en-US");
  });

  it("resolvePluginsLocale falls back to en-US for unsupported language", () => {
    expect(resolvePluginsLocale("ja-JP")).toBe("en-US");
    expect(resolvePluginsLocale("fr-FR")).toBe("en-US");
  });

  it("applyPluginsLocaleFromContainer reads config.language en-US", () => {
    const container = new ServiceContainer();
    container.registerSingleton("config", () => ({ language: "en-US" }));
    const locale = applyPluginsLocaleFromContainer(container);
    expect(locale).toBe("en-US");
    expect($tr("plugins.i18n.initialized", { locales: "zh-CN, en-US" })).toBe(
      "i18n plugin initialized, locales: zh-CN, en-US",
    );
  });

  it("applyPluginsLocaleFromContainer zh-CN yields Chinese logs", () => {
    const container = new ServiceContainer();
    container.registerSingleton("config", () => ({ language: "zh-CN" }));
    const locale = applyPluginsLocaleFromContainer(container);
    expect(locale).toBe("zh-CN");
    expect($tr("plugins.i18n.initialized", { locales: "zh-CN, en-US" })).toBe(
      "i18n 插件已初始化，支持语言: zh-CN, en-US",
    );
    expect($tr("plugins.analytics.initialized")).toBe(
      "Analytics 插件已初始化",
    );
  });

  it("getPluginsLocale follows applyPluginsLocaleFromContainer", () => {
    const container = new ServiceContainer();
    container.registerSingleton("config", () => ({ language: "en-US" }));
    applyPluginsLocaleFromContainer(container);
    expect(getPluginsLocale()).toBe("en-US");
    container.remove("config");
    container.registerSingleton("config", () => ({ language: "zh-CN" }));
    applyPluginsLocaleFromContainer(container);
    expect(getPluginsLocale()).toBe("zh-CN");
    setPluginsLocale("en-US");
  });

  it("missing config uses resolvePluginsLocale fallback", () => {
    const container = new ServiceContainer();
    const locale = applyPluginsLocaleFromContainer(container);
    expect(["en-US", "zh-CN"]).toContain(locale);
    setPluginsLocale("en-US");
  });
});
