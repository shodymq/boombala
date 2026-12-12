import assert from "node:assert/strict";
import test from "node:test";
import { sameOriginHost } from "../src/core/origin.ts";

test("same host passes", () => assert.equal(sameOriginHost("https://admin.example.kz", "admin.example.kz"), true));
test("other host, missing, null and malformed origins are refused without throwing", () => {
  for (const origin of ["https://evil.example", null, "null", "", "::::", "https://"]) {
    assert.equal(sameOriginHost(origin, "admin.example.kz"), false, String(origin));
  }
  assert.equal(sameOriginHost("https://admin.example.kz", null), false);
});
