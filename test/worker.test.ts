import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSpace } from "../src/shared/space.ts";

test("normalizeSpace: Backlog のドメインだけを受け付ける", () => {
  assert.equal(normalizeSpace("foo.backlog.com"), "foo.backlog.com");
  assert.equal(normalizeSpace(" https://Foo.backlog.jp/projects/X?x=1 "), "foo.backlog.jp");
  for (const bad of ["evil.com", "foo.backlog.com.evil.com", "foo.backlog.com@evil.com", "evil.com/foo.backlog.com",
    "foo.backlog.com:8080", ".backlog.com", "-x.backlog.com", "a.b.backlog.com", "", undefined, 1]) {
    assert.equal(normalizeSpace(bad), null, String(bad));
  }
});
