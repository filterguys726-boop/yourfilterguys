import { test } from "node:test";
import assert from "node:assert/strict";
import { certificateExtension } from "../lib/resale-certificate.ts";

test("recognizes supported file signatures independently of the filename", () => {
  assert.equal(certificateExtension(Buffer.from("%PDF-1.5")), "pdf");
  assert.equal(certificateExtension(Uint8Array.from([255,216,255,225])), "jpg");
  assert.equal(certificateExtension(Uint8Array.from([137,80,78,71,13,10,26,10])), "png");
  assert.equal(certificateExtension(Buffer.from("<svg></svg>")), null);
  assert.equal(certificateExtension(Buffer.from("not a pdf")), null);
  assert.equal(certificateExtension(Buffer.alloc(0)), null);
});
