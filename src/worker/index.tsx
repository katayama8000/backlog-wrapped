// Backlog Wrapped の Web 版。ページを返すだけで、Backlog のデータには触れない。
// 集計はブラウザが API キーで Backlog の API を直接呼んで行う (キーはこのサーバーに送らない)。
import { Hono } from "hono";
import { NONCE, secureHeaders, type SecureHeadersVariables } from "hono/secure-headers";
import { staticJs, webJs } from "../generated/client.ts";
import { clampYear } from "../shared/aggregate.ts";
import { demoData } from "../shared/demo.ts";
import { AppPage } from "../views/AppPage.tsx";
import { Landing } from "../views/Landing.tsx";

const app = new Hono<{ Variables: SecureHeadersVariables }>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: [NONCE],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      // ブラウザから Backlog の API を直接呼ぶ
      connectSrc: ["'self'", "https://*.backlog.com", "https://*.backlog.jp"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      objectSrc: ["'none'"],
      formAction: ["'self'"],
    },
    referrerPolicy: "no-referrer",
  }),
);

const html = (el: unknown) => "<!DOCTYPE html>" + String(el);

app.get("/", (c) => c.html(html(<Landing year={clampYear(undefined)} />)));

app.get("/demo", (c) =>
  c.html(html(<AppPage script={staticJs} data={demoData(clampYear(c.req.query("year")))} mode="demo" nonce={c.get("secureHeadersNonce")} />)),
);

app.get("/key", (c) => {
  c.header("Cache-Control", "no-store");
  return c.html(html(<AppPage script={webJs} mode="key" nonce={c.get("secureHeadersNonce")} />));
});

export default app;
