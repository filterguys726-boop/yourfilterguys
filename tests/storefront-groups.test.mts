import assert from "node:assert/strict";
import test from "node:test";
import { getStorefrontGroup, storefrontGroups } from "../lib/storefront-groups.ts";

test("recognizes examples without changing the underlying product categories", () => {
  const examples = [
    ["DD15 Oil Filter A4711800209", "filters"],
    ["Detroit Oil & Fuel Filter Kit", "maintenance-kits"],
    ["DD15 Fuel/Water Separator", undefined],
    ["Cummins DEF Doser 2888173", "def-aftertreatment"],
    ["Cummins Outlet NOx Sensor", "sensors-electronics"],
    ["Cummins Belt Tensioner", "engine-parts"],
    ["Freightliner Cab Shock", "truck-chassis"],
    ["Freightliner Coolant Reservoir Tank", "truck-chassis"]
  ] as const;
  for (const [name, group] of examples) assert.equal(getStorefrontGroup({name, shortDescription:""}), group, name);
  assert.equal(storefrontGroups.length, 6);
});
