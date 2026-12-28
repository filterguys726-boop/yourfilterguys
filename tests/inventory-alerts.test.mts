import { test } from "node:test";
import assert from "node:assert/strict";
import { stockLevel, inventoryEmail } from "../lib/inventory-alerts.ts";
test("classifies zero, backorder negative, threshold and above threshold",()=>{
  assert.equal(stockLevel(0,3),"sold_out"); assert.equal(stockLevel(-2,3),"sold_out");
  assert.equal(stockLevel(1,3),"low"); assert.equal(stockLevel(3,3),"low");
  assert.equal(stockLevel(4,3),"ok"); assert.equal(stockLevel(5,5),"low");
});
test("uses both public part and variant SKU; safely escapes product text",()=>{
  const part={productName:"Filter <script>",productSku:"A4700903151",variantName:"Standalone",variantSku:"TF-XG10575-1",stockQuantity:0};
  const mail=inventoryEmail("sold_out",[part]);
  assert.match(mail.text,/A4700903151/); assert.match(mail.text,/TF-XG10575-1/);
  assert.match(mail.html,/&lt;script&gt;/); assert.doesNotMatch(mail.html,/<script>/);
  assert.match(mail.text,/https:\/\/yourfilterguys.com\/admin\/inventory/);
  assert.match(inventoryEmail("digest",[part,part]).subject,/2 variants/);
});
