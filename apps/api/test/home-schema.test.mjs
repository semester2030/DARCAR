import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { homePageJsonSchema } from "../dist/content/home-schema.js";
import { saveHomePageJson } from "../dist/content/save-home-page.js";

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

test("does not overwrite the home JSON file when validation fails", async () => {
  const currentHome = await loadFixture();
  const tmp = await mkdtemp(join(tmpdir(), "home-schema-"));
  const homePath = join(tmp, "home.v1.json");
  const originalBody = `${JSON.stringify(currentHome, null, 2)}\n`;
  await writeFile(homePath, originalBody, "utf8");

  const previousPath = process.env.HOME_PAGE_JSON_PATH;
  process.env.HOME_PAGE_JSON_PATH = homePath;
  try {
    const brokenHome = {
      ...currentHome,
      blocks: currentHome.blocks.map((block) =>
        block.type === "tech_showcase" ? { ...block, tagsAr: undefined } : block,
      ),
    };

    assert.throws(() => saveHomePageJson(brokenHome), /INVALID_HOME_PAYLOAD|Required/);
    assert.equal(await readFile(homePath, "utf8"), originalBody);
  } finally {
    if (previousPath === undefined) {
      delete process.env.HOME_PAGE_JSON_PATH;
    } else {
      process.env.HOME_PAGE_JSON_PATH = previousPath;
    }
    await rm(tmp, { recursive: true, force: true });
  }
});
