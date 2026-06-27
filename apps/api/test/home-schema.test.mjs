import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { homePageJsonSchema } from "../dist/content/home-schema.js";

const fixture = JSON.parse(readFileSync(new URL("../../../data/home.v1.json", import.meta.url), "utf8"));

test("accepts the checked-in homepage document", () => {
  const result = homePageJsonSchema.safeParse(fixture);

  assert.equal(result.success, true);
});

test("rejects known blocks missing fields required by the renderer", () => {
  const result = homePageJsonSchema.safeParse({
    version: 2,
    meta: { titleAr: "دار كار", descriptionAr: "" },
    blocks: [{ type: "hero", id: "bad-hero" }],
  });

  assert.equal(result.success, false);
  assert.match(result.error.issues.map((issue) => issue.path.join(".")).join("\n"), /blocks\.0\.primaryCta/);
});

test("rejects unrenderable homepage block types", () => {
  const result = homePageJsonSchema.safeParse({
    version: 2,
    meta: { titleAr: "دار كار", descriptionAr: "" },
    blocks: [{ type: "unknown", id: "invisible-section" }],
  });

  assert.equal(result.success, false);
});
