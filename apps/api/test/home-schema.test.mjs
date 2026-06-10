import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { homePageJsonSchema } from "../dist/content/home-schema.js";

const fixturePath = join(import.meta.dirname, "..", "..", "..", "data", "home.v1.json");

async function loadFixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

test("accepts the checked-in homepage document", async () => {
  const currentHome = await loadFixture();

  assert.equal(homePageJsonSchema.safeParse(currentHome).success, true);
});

test("rejects a hero block missing badges required by the renderer", async () => {
  const currentHome = await loadFixture();
  const brokenHome = {
    ...currentHome,
    blocks: currentHome.blocks.map((block) => {
      if (block.type !== "hero") return block;
      const { badgesAr, ...withoutBadges } = block;
      return withoutBadges;
    }),
  };

  assert.equal(homePageJsonSchema.safeParse(brokenHome).success, false);
});

test("rejects invalid feature accent values before they can crash rendering", async () => {
  const currentHome = await loadFixture();
  const brokenHome = {
    ...currentHome,
    blocks: currentHome.blocks.map((block) => {
      if (block.type !== "feature_spotlight") return block;
      return {
        ...block,
        items: block.items.map((item, index) => (index === 0 ? { ...item, accent: "bad" } : item)),
      };
    }),
  };

  assert.equal(homePageJsonSchema.safeParse(brokenHome).success, false);
});
