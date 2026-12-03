// クッキーに入れる値を AES-GCM で暗号化する。サーバーに状態を持たないためのもの
const enc = new TextEncoder();
const dec = new TextDecoder();

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

const keyCache = new Map<string, Promise<CryptoKey>>();
const keyFor = (secret: string) => {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle
      .digest("SHA-256", enc.encode(secret))
      .then((raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]));
    keyCache.set(secret, key);
  }
  return key;
};

/**
 * 値を暗号化する。ttlSec 秒で失効する。
 * purpose (クッキー名など) を認証データに入れるので、別の用途のクッキーとして使い回せない
 */
export async function seal(secret: string, purpose: string, value: object, ttlSec: number): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = enc.encode(JSON.stringify({ v: value, exp: Date.now() + ttlSec * 1000 }));
  const params = { name: "AES-GCM", iv, additionalData: enc.encode(purpose) };
  const ct = new Uint8Array(await crypto.subtle.encrypt(params, await keyFor(secret), body));
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return b64url(out);
}

/** 復号する。改ざん・失効していれば null */
export async function unseal<T>(secret: string, purpose: string, token: string | undefined): Promise<T | null> {
  if (!token) return null;
  try {
    const bytes = fromB64url(token);
    const params = { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: enc.encode(purpose) };
    const pt = await crypto.subtle.decrypt(params, await keyFor(secret), bytes.slice(12));
    const { v, exp } = JSON.parse(dec.decode(pt)) as { v: T; exp: number };
    return exp > Date.now() ? v : null;
  } catch {
    return null;
  }
}
