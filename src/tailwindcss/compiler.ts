/**
 * @module @dreamer/plugins/tailwindcss/compiler
 *
 * TailwindCSS v4 编译器
 *
 * 负责编译 TailwindCSS 样式，使用 PostCSS + @tailwindcss/postcss
 */

import postcss from "postcss";
import tailwindPlugin from "@tailwindcss/postcss";
import { basename, cwd, exists, readTextFile } from "@dreamer/runtime-adapter";
import { $tr } from "../i18n.ts";
import {
  type PluginLogSink,
  resolvePluginLogger,
} from "../internal/plugin-logger.ts";
import type { ServiceContainer } from "@dreamer/service";

/**
 * TailwindCSS 编译选项
 */
export interface TailwindCompileOptions {
  /** CSS 入口文件路径 */
  cssEntry: string;
  /** 内容扫描路径（可选，TailwindCSS v4 可在 CSS 中使用 @source 指令） */
  content?: string[];
  /** 配置文件路径（可选） */
  config?: string;
  /** 是否为开发模式 */
  dev?: boolean;
  /** 是否启用 JIT 模式 */
  jit?: boolean;
  /** 暗色模式配置 */
  darkMode?: boolean | "class" | "media";
  /** 自定义主题配置 */
  theme?: Record<string, unknown>;
}

/**
 * CSS 编译结果
 */
export interface CSSCompileResult {
  /** 编译后的 CSS 内容 */
  css: string;
  /** 是否需要重新编译（用于开发模式热重载） */
  needsRebuild?: boolean;
  /** 生成的文件名（不含路径，如 tailwind.abc123.css） */
  filename?: string;
  /** 内容 hash（用于缓存失效） */
  hash?: string;
}

/**
 * TailwindCSS 编译器类
 *
 * 负责将 TailwindCSS 源文件编译为最终的 CSS 输出
 */
export class TailwindCompiler {
  /** 编译配置选项 */
  private options: TailwindCompileOptions;
  /** 编译结果缓存 */
  private cachedResult: CSSCompileResult | null = null;
  /** 日志输出：默认 @dreamer/logger 默认实例，插件 onInit 后换成容器内 logger */
  private log: PluginLogSink = resolvePluginLogger();

  /** 由插件设置日志输出（容器内 logger） */
  setLogger(container: ServiceContainer): void {
    this.log = resolvePluginLogger(container);
  }

  /**
   * 创建 TailwindCSS 编译器实例
   *
   * @param options - 编译配置选项
   */
  constructor(options: TailwindCompileOptions) {
    this.options = options;
  }

  /**
   * 编译 TailwindCSS
   *
   * @returns 编译后的 CSS 结果
   */
  async compile(): Promise<CSSCompileResult> {
    const { cssEntry } = this.options;

    // 检查入口文件是否存在
    if (!(await exists(cssEntry))) {
      this.log.warn(
        $tr("plugins.tailwindcss.entryMissing", { path: cssEntry }),
      );
      return { css: "" };
    }

    // 如果有缓存且非开发模式，直接返回缓存
    if (this.cachedResult && !this.options.dev) {
      return this.cachedResult;
    }

    return await this.compileTailwindCSS();
  }

  /**
   * 获取最后一次编译的结果
   * 用于构建系统获取 hash 文件名
   *
   * @returns 最后一次编译结果，如果没有编译过则返回 null
   */
  getLastResult(): CSSCompileResult | null {
    return this.cachedResult;
  }

  /**
   * 编译 TailwindCSS 样式
   *
   * @returns 编译结果
   */
  private async compileTailwindCSS(): Promise<CSSCompileResult> {
    const { cssEntry } = this.options;
    const dev = this.options.dev ?? false;

    try {
      // 读取入口文件
      const cssContent = await readTextFile(cssEntry);

      // 使用 PostCSS + TailwindCSS 编译
      const css = await this.processWithPostCSS(cssContent, cssEntry);

      // 生成内容 hash（用于缓存失效）
      const hash = await this.generateHash(css);

      // 生成带 hash 的文件名（基于入口文件名）
      // 例如：src/assets/tailwind.css -> tailwind.a1b2c3.css
      // 例如：src/assets/main.css -> main.a1b2c3.css
      const entryBasename = basename(cssEntry, ".css");
      const filename = `${entryBasename}.${hash}.css`;

      const result: CSSCompileResult = {
        css,
        needsRebuild: dev, // 开发模式需要热重载
        hash,
        filename,
      };

      // 缓存结果（非开发模式）
      if (!dev) {
        this.cachedResult = result;
      }

      return result;
    } catch (error) {
      this.log.error(
        $tr("plugins.tailwindcss.compileFailed", { error: String(error) }),
        undefined,
        error,
      );
      // 返回空字符串，避免阻塞渲染
      return { css: "" };
    }
  }

  /**
   * 生成内容 hash
   *
   * @param content - 内容字符串
   * @returns 8 位 hash 字符串
   */
  private async generateHash(content: string): Promise<string> {
    // 使用 Web Crypto API 生成 SHA-256 hash
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
    // 返回前 8 位
    return hashHex.substring(0, 8);
  }

  /**
   * 使用 PostCSS 处理 CSS
   *
   * @param css - CSS 内容
   * @param from - 源文件路径
   * @returns 处理后的 CSS 内容
   */
  private async processWithPostCSS(css: string, from: string): Promise<string> {
    try {
      // 获取工作目录用于解析相对路径
      const workDir = cwd();

      // 创建 PostCSS 处理器（使用静态导入的 postcss 与 @tailwindcss/postcss）
      const processor = postcss([
        tailwindPlugin({
          // TailwindCSS v4 配置（可选）
          base: workDir,
        }),
      ]);

      // 处理 CSS
      const result = await processor.process(css, {
        from,
        to: from.replace(/\.css$/, ".out.css"),
      });

      return result.css;
    } catch (error) {
      this.log.error(
        $tr("plugins.tailwindcss.postcssFailed", { error: String(error) }),
        undefined,
        error,
      );
      throw error;
    }
  }

  /**
   * 清除编译缓存
   */
  clearCache(): void {
    this.cachedResult = null;
  }
}
