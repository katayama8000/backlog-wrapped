import assert from "node:assert/strict";
import { test } from "node:test";
import { seal, unseal } from "../src/worker/seal.ts";
import { normalizeSpace } from "../src/worker/space.ts";

test("normalizeSpace: Backlog のドメインだけを受け付ける", () => {
  assert.equal(normalizeSpace("foo.backlog.com"), "foo.backlog.com");
  assert.equal(normalizeSpace(" https://Foo.backlog.jp/projects/X?x=1 "), "foo.backlog.jp");
  for (const bad of ["evil.com", "foo.backlog.com.evil.com", "foo.backlog.com@evil.com", "evil.com/foo.backlog.com",
    "foo.backlog.com:8080", ".backlog.com", "-x.backlog.com", "a.b.backlog.com", "", undefined, 1]) {
    assert.equal(normalizeSpace(bad), null, String(bad));
  }
});

const SECRET = "x".repeat(32);

test("seal/unseal: 往復できる", async () => {
  const token = await seal(SECRET, "a", { space: "foo.backlog.com" }, 60);
  assert.deepEqual(await unseal(SECRET, "a", token), { space: "foo.backlog.com" });
});

test("seal/unseal: 別の用途・別の鍵・改ざん・期限切れは null", async () => {
  const token = await seal(SECRET, "a", { v: 1 }, 60);
  assert.equal(await unseal(SECRET, "b", token), null);
  assert.equal(await unseal("y".repeat(32), "a", token), null);
  const tampered = token.slice(0, -2) + (token.endsWith("A") ? "BB" : "AA");
  assert.equal(await unseal(SECRET, "a", tampered), null);
  assert.equal(await unseal(SECRET, "a", await seal(SECRET, "a", { v: 1 }, -1)), null);
  assert.equal(await unseal(SECRET, "a", "garbage"), null);
  assert.equal(await unseal(SECRET, "a", undefined), null);
});
