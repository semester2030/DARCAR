import assert from "node:assert/strict";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../dist/config/env.js";
import { homePageJsonSchema } from "../dist/content/home-schema.js";
import { defaultMediaUploadDir } from "../dist/lib/upload-dir.js";

const here = dirname(fileURLToPath(import.meta.url));

function withEnv(patch, fn) {
  const previous = new Map();
  for (const key of Object.keys(patch)) {
    previous.set(key, process.env[key]);
    if (patch[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = patch[key];
    }
  }
  try {
    return fn();
  } finally {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function validHomeDocument() {
  return {
    version: 2,
    meta: {
      titleAr: "دار كار",
      descriptionAr: "وصف",
    },
    blocks: [
      {
        type: "hero",
        id: "hero-main",
        eyebrowAr: "أهلا",
        headlineAr: "عنوان",
        subheadlineAr: "وصف",
        primaryCta: { labelAr: "ابدأ", href: "#start" },
        secondaryCta: { labelAr: "المزيد", href: "#more" },
        badgesAr: ["آمن"],
      },
      {
        type: "feature_spotlight",
        id: "spotlight",
        sectionTitleAr: "المزايا",
        sectionSubtitleAr: "تفاصيل",
        items: [
          {
            id: "feature-1",
            iconKey: "map",
            titleAr: "الخريطة",
            accent: "primary",
            whatItIsAr: "ما هي",
            roleAr: "الدور",
          },
        ],
      },
    ],
  };
}

test("blank optional environment variables are treated as unset", () => {
  const env = withEnv(
    {
      ADMIN_API_KEY: "",
      RESEND_API_KEY: "",
      RESEND_FROM: "",
      CONTACT_NOTIFY_TO: "",
      MEDIA_UPLOAD_DIR: "",
    },
    () => loadEnv(),
  );

  assert.equal(env.ADMIN_API_KEY, undefined);
  assert.equal(env.RESEND_API_KEY, undefined);
  assert.equal(env.RESEND_FROM, undefined);
  assert.equal(env.CONTACT_NOTIFY_TO, undefined);
  assert.equal(env.MEDIA_UPLOAD_DIR, undefined);
});

test("default media uploads resolve to the repository data directory", () => {
  const expected = resolve(here, "..", "..", "..", "data", "uploads");
  assert.equal(resolve(defaultMediaUploadDir()), expected);
});

test("homepage schema accepts the renderer contract", () => {
  const parsed = homePageJsonSchema.safeParse(validHomeDocument());
  assert.equal(parsed.success, true);
});

test("homepage schema rejects versions the web does not render", () => {
  const doc = validHomeDocument();
  doc.version = 3;

  const parsed = homePageJsonSchema.safeParse(doc);
  assert.equal(parsed.success, false);
});

test("homepage schema rejects blocks missing renderer-required fields", () => {
  const doc = validHomeDocument();
  delete doc.blocks[0].badgesAr;

  const parsed = homePageJsonSchema.safeParse(doc);
  assert.equal(parsed.success, false);
});

test("homepage schema rejects invalid enum values used for rendering styles", () => {
  const doc = validHomeDocument();
  doc.blocks[1].items[0].accent = "unknown";

  const parsed = homePageJsonSchema.safeParse(doc);
  assert.equal(parsed.success, false);
});
