/**
 * 入力されたスペースを "foo.backlog.com" の形にする。Backlog のドメイン以外は null。
 * "https://foo.backlog.com/projects/X" のような URL も受け付ける。
 * このドメインにだけトークンや client secret を送るので、ゆるめるときは注意する。
 */
export function normalizeSpace(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const host = input.trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0];
  return /^[a-z0-9][a-z0-9-]{0,63}\.backlog\.(com|jp)$/.test(host) ? host : null;
}
