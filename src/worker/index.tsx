// Backlog Wrapped の Web 版。OAuth でログインし、ブラウザからの読み取り API を Backlog へ中継する。
// データもトークンもサーバーには保存しない (トークンは暗号化したクッキーにだけ入れる)。
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { NONCE, secureHeaders, type SecureHeadersVariables } from "hono/secure-headers";
import { staticJs, webJs } from "../generated/client.ts";
import { clampYear } from "../shared/aggregate.ts";
import { demoData } from "../shared/demo.ts";
import { AppPage } from "../views/AppPage.tsx";
import { Landing } from "../views/Landing.tsx";
import { seal, unseal } from "./seal.ts";
import { normalizeSpace } from "../shared/space.ts";

type Bindings = {
  /** backlog.com / backlog.jp で別々に登録したアプリ。片方だけでもよい */
  BACKLOG_COM_CLIENT_ID?: string;
  BACKLOG_COM_CLIENT_SECRET?: string;
  BACKLOG_JP_CLIENT_ID?: string;
  BACKLOG_JP_CLIENT_SECRET?: string;
  /** クッキー暗号化の鍵 (32 文字以上のランダム文字列)。無いと起動しない */
  SESSION_SECRET?: string;
  /** OAuth のリダイレクト URI に使う公開 URL (例: https://wrapped.example.com)。無ければリクエストの URL から作る */
  PUBLIC_ORIGIN?: string;
  /** ローカル確認用: 両方あれば localhost でだけ /dev-login で API キーを使ってログインできる */
  DEV_SPACE?: string;
  DEV_API_KEY?: string;
};
type Env = { Bindings: Bindings; Variables: SecureHeadersVariables & { secret: string } };
type Ctx = Context<Env>;

type Session = { space: string; accessToken?: string; apiKey?: string };
type OAuthState = { state: string; space: string };

// __Host- を付けると、Secure・Path=/・Domain なしでしか設定できなくなる
const SESSION = "__Host-bw_session";
const OAUTH = "__Host-bw_oauth";
const MAX_SESSION_TTL = 60 * 60; // Backlog のアクセストークンの有効期限 (1 時間)

const app = new Hono<Env>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: [NONCE],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      // API キー方式では、ブラウザから Backlog の API を直接呼ぶ (キーはこのサーバーに送らない)
      connectSrc: ["'self'", "https://*.backlog.com", "https://*.backlog.jp"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      objectSrc: ["'none'"],
    },
    referrerPolicy: "no-referrer",
  }),
);

// 鍵が無い・短い状態で動かすと、誰でもクッキーを偽造できてしまうので止める
app.use(async (c, next) => {
  const secret = c.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    console.error("SESSION_SECRET is missing or too short");
    return c.text("Server is not configured", 500);
  }
  c.set("secret", secret);
  await next();
});

const clientFor = (env: Bindings, space: string) =>
  space.endsWith(".backlog.jp")
    ? { id: env.BACKLOG_JP_CLIENT_ID, secret: env.BACKLOG_JP_CLIENT_SECRET }
    : { id: env.BACKLOG_COM_CLIENT_ID, secret: env.BACKLOG_COM_CLIENT_SECRET };

const redirectUri = (c: Ctx) => new URL("/callback", c.env.PUBLIC_ORIGIN ?? c.req.url).toString();
const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: true, sameSite: "Lax" as const, path: "/", maxAge });
const html = (el: unknown) => "<!DOCTYPE html>" + String(el);
const nonceOf = (c: Ctx) => c.get("secureHeadersNonce");

async function readSession(c: Ctx): Promise<Session | null> {
  const session = await unseal<Session>(c.get("secret"), SESSION, getCookie(c, SESSION));
  // 復号できても、中のスペースはもう一度確かめる (任意のホストへ中継しないため)
  return session && normalizeSpace(session.space) === session.space ? session : null;
}
async function startSession(c: Ctx, session: Session, ttl: number) {
  setCookie(c, SESSION, await seal(c.get("secret"), SESSION, session, ttl), cookieOpts(ttl));
}

app.get("/", (c) => c.html(html(<Landing error={c.req.query("error")} year={clampYear(undefined)} />)));

app.get("/demo", (c) =>
  c.html(html(<AppPage script={staticJs} data={demoData(clampYear(c.req.query("year")))} mode="demo" nonce={nonceOf(c)} />)),
);

app.get("/login", async (c) => {
  const space = normalizeSpace(c.req.query("space"));
  if (!space) return c.redirect("/?error=space");
  const client = clientFor(c.env, space);
  if (!client.id || !client.secret) return c.redirect("/?error=unsupported");

  const state = crypto.randomUUID();
  setCookie(c, OAUTH, await seal(c.get("secret"), OAUTH, { state, space } satisfies OAuthState, 600), cookieOpts(600));
  const url = new URL(`https://${space}/OAuth2AccessRequest.action`);
  url.search = new URLSearchParams({ response_type: "code", client_id: client.id, redirect_uri: redirectUri(c), state }).toString();
  return c.redirect(url.toString());
});

app.get("/callback", async (c) => {
  const pending = await unseal<OAuthState>(c.get("secret"), OAUTH, getCookie(c, OAUTH));
  deleteCookie(c, OAUTH, { path: "/", secure: true });
  if (c.req.query("error")) return c.redirect("/?error=denied");
  const code = c.req.query("code");
  const space = normalizeSpace(pending?.space);
  if (!pending || !space || !code || c.req.query("state") !== pending.state) return c.redirect("/?error=state");

  const client = clientFor(c.env, space);
  if (!client.id || !client.secret) return c.redirect("/?error=unsupported");
  const res = await fetch(`https://${space}/api/v2/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(c),
      client_id: client.id,
      client_secret: client.secret,
    }),
  });
  const text = await res.text();
  let token: { access_token?: unknown; expires_in?: unknown } | null = null;
  try {
    token = res.ok ? JSON.parse(text) : null;
  } catch {}
  if (!token || typeof token.access_token !== "string" || !token.access_token) {
    // 失敗時の本文は Backlog のエラーメッセージ (トークンは含まない) なので、原因の調査用に残す
    console.error("token exchange failed", { status: res.status, space, body: res.ok ? "(no access_token)" : text.slice(0, 500) });
    // API のエラー (JSON) ではなく HTML の 403 なら、スペースの IP アドレス制限で Cloudflare から届いていない
    const blocked = res.status === 403 && !(res.headers.get("content-type") ?? "").includes("json");
    return c.redirect(blocked ? "/?error=blocked" : "/?error=token");
  }
  const expiresIn = Number(token.expires_in);
  const ttl = Number.isFinite(expiresIn) && expiresIn > 60 ? Math.min(expiresIn, MAX_SESSION_TTL) : MAX_SESSION_TTL;
  await startSession(c, { space, accessToken: token.access_token }, ttl);
  return c.redirect("/app");
});

app.get("/dev-login", async (c) => {
  const { DEV_SPACE, DEV_API_KEY } = c.env;
  const host = new URL(c.req.url).hostname;
  const space = normalizeSpace(DEV_SPACE);
  // 本番に値が紛れ込んでも使えないよう、localhost からのアクセスに限る
  if (!space || !DEV_API_KEY || (host !== "localhost" && host !== "127.0.0.1")) return c.notFound();
  await startSession(c, { space, apiKey: DEV_API_KEY }, MAX_SESSION_TTL);
  return c.redirect("/app");
});

app.get("/logout", (c) => {
  deleteCookie(c, SESSION, { path: "/", secure: true });
  return c.redirect("/");
});

// API キー方式: スペースとキーはブラウザの中だけで扱う。IP アドレス制限のあるスペースでも、許可された回線からなら使える
app.get("/key", (c) => {
  c.header("Cache-Control", "no-store");
  return c.html(html(<AppPage script={webJs} mode="key" nonce={nonceOf(c)} />));
});

app.get("/app", async (c) => {
  const session = await readSession(c);
  if (!session) return c.redirect("/?error=expired");
  c.header("Cache-Control", "no-store");
  return c.html(html(<AppPage script={webJs} space={session.space} mode="web" nonce={nonceOf(c)} />));
});

// 集計に必要な読み取り API だけを中継する
const ALLOWED = /^users\/(myself|\d+\/(activities|stars\/count|icon))$/;
const ALLOWED_PARAMS = ["count", "maxId", "minId", "order", "since", "until"];
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

app.get("/api/*", async (c) => {
  const session = await readSession(c);
  if (!session) return c.json({ error: "unauthorized" }, 401);
  const path = c.req.path.slice("/api/".length);
  if (!ALLOWED.test(path)) return c.json({ error: "not allowed" }, 403);

  const url = new URL(`https://${session.space}/api/v2/${path}`);
  for (const key of ALLOWED_PARAMS) {
    const v = c.req.query(key);
    if (v !== undefined) url.searchParams.set(key, v);
  }
  const headers: Record<string, string> = {};
  if (session.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
  if (session.apiKey) url.searchParams.set("apiKey", session.apiKey);

  const upstream = await fetch(url, { headers, redirect: "manual" });
  if (upstream.status === 401) {
    deleteCookie(c, SESSION, { path: "/", secure: true });
    return c.json({ error: "unauthorized" }, 401);
  }
  if (upstream.status === 403 && !(upstream.headers.get("content-type") ?? "").includes("json")) {
    return c.json({ error: "blocked" }, 403); // IP アドレス制限など
  }
  // リダイレクトは追わずに失敗として返す (中継先は許可した API だけに限る)
  if (upstream.status >= 300 && upstream.status < 400) return c.json({ error: "unexpected redirect" }, 502);
  // 上流の Content-Type はそのまま返さない (HTML などとして解釈されないように)
  const upstreamType = (upstream.headers.get("content-type") ?? "").split(";")[0].trim();
  const type = path.endsWith("/icon") ? (IMAGE_TYPES.has(upstreamType) ? upstreamType : "application/octet-stream") : "application/json; charset=utf-8";
  const out = new Headers({ "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  for (const h of ["x-ratelimit-reset", "x-ratelimit-remaining"]) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
});

export default app;
