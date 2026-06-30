import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { homePageJsonSchema } from "../dist/content/home-schema.js";

test("accepts the checked-in homepage document", async () => {
  const raw = await readFile(new URL("../../../data/home.v1.json", import.meta.url), "utf8");
  const payload = JSON.parse(raw);

  assert.equal(homePageJsonSchema.safeParse(payload).success, true);
});

test("rejects malformed known homepage blocks that would crash renderers", () => {
  const base = {
    version: 2,
    meta: {
      titleAr: "Dar Car",
      descriptionAr: "",
    },
  };

  assert.equal(
    homePageJsonSchema.safeParse({
      ...base,
      blocks: [
        {
          type: "hero",
          id: "hero-main",
          eyebrowAr: "",
          headlineAr: "",
          subheadlineAr: "",
        },
      ],
    }).success,
    false,
  );

  assert.equal(
    homePageJsonSchema.safeParse({
      ...base,
      blocks: [
        {
          type: "stats",
          id: "stats-strip",
        },
      ],
    }).success,
    false,
  );
});
