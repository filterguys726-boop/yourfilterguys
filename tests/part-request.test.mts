import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePartRequest } from "../lib/part-request.ts";

const base = { contact: "shop+qa@example.com", vin: "", part: "DD15 water pump" };
test("email or phone alone is sufficient", () => {
  assert.deepEqual(parsePartRequest(base), { ...base, vin: null, contactKind: "email" });
  assert.deepEqual(parsePartRequest({ ...base, contact: "(213) 555-0100", vin: "1m8gdm9axkp042788" }),
    { contact: "+12135550100", contactKind: "phone", vin: "1M8GDM9AXKP042788", part: base.part });
});
test("rejects incomplete or invalid values", () => {
  for (const fields of [{ contact: "bad@" }, { contact: "12345" }, { contact: "a@example.com\nBcc:x@y.test" },
    { vin: "ABC" }, { part: "" }, { part: "x".repeat(1001) }, { contact: [] }]) {
    assert.equal(parsePartRequest({ ...base, ...fields }), null);
  }
});
