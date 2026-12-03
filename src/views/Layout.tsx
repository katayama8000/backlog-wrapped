import type { Child } from "hono/jsx";
import { styles } from "./styles.ts";

export const Layout = ({ title, children }: { title: string; children: Child }) => (
  <html lang="ja">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="referrer" content="no-referrer" />
      <title>{title}</title>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
    </head>
    <body>{children}</body>
  </html>
);

export const Brand = ({ year }: { year?: number | string }) => (
  <div class="brand">
    <span class="mark">B</span>Backlog Wrapped {year !== undefined && <small id="yearLabel">{year}</small>}
  </div>
);

/** <script> にそのまま入れる文字列。</script> で閉じられないようにする */
export const inlineJson = (v: unknown) => JSON.stringify(v ?? null).replace(/</g, "\\u003c");
